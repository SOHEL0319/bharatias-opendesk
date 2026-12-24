import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const TEMP_OUT = path.join(ROOT, 'node_modules', '.cache', 'stage1-baseline-tests.mjs');

async function loadTestBundle() {
  await fs.mkdir(path.dirname(TEMP_OUT), { recursive: true });
  const entryCode = `
    export {
      PASS_THRESHOLD_PERCENT,
      evaluateDayQuiz,
      normalizeScoreOutOf30,
      resolveQuizPassOutcome,
      buildNextDayProgressAfterQuiz,
      buildNextMasterProgressAfterQuiz,
    } from './src/utils/unlockGate.ts';
    export {
      DAILY_STUDY_HOUR_OPTIONS,
      estimateLevel730Completion,
      resolveScopedPaceKey,
    } from './src/utils/paceEstimator.ts';
    export { getLevelExamSpec, MASTER_LEVEL_SPECS, RANK_TIERS } from './src/data/rankSystem.ts';
    export { DAY_CURRICULUM, getDayCurriculum } from './src/data/curriculum730.ts';
    export { buildAssessmentQuestions } from './src/data/quizzes/questionSelector.ts';
    export { GEMINI_UNIFIED_MODELS } from './src/config/aiConfig.ts';
    export { GEMINI_TEXT_MODELS } from './src/services/geminiFreeTier.ts';
    export { GEMINI_FREE_VISION_MODELS } from './src/services/mainsExaminerAgent.ts';
    export {
      MISTAKE_VAULT_STORAGE_KEY,
      getScopedMistakeVaultKey,
      setActiveMistakeVaultUid,
      getMistakeVaultEntries,
      recordIncorrectMcq,
      dedupeAndMergeMistakeEntries,
      migrateLegacyMistakeVaultIfNeeded,
      markMistakeMastered,
    } from './src/services/mistakeVaultService.ts';
  `;

  await esbuild.build({
    stdin: {
      contents: entryCode,
      resolveDir: ROOT,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: TEMP_OUT,
    logLevel: 'silent',
    plugins: [
      {
        name: 'stub-firebase-for-node-unit-tests',
        setup(build) {
          build.onResolve({ filter: /^\.\.\/lib\/firebase$/ }, () => ({
            path: 'firebase-stub',
            namespace: 'firebase-stub',
          }));
          build.onLoad({ filter: /.*/, namespace: 'firebase-stub' }, () => ({
            contents: 'export const auth = { currentUser: null };',
            loader: 'js',
          }));
        },
      },
    ],
  });

  return import(`${pathToFileURL(TEMP_OUT).href}?t=${Date.now()}`);
}

async function runTests() {
  let passedTests = 0;
  const test = (name, fn) => {
    fn();
    passedTests += 1;
    console.log(`PASS: ${name}`);
  };

  try {
    const mod = await loadTestBundle();

    // 1. Pass threshold rounding leak tests (64.9% fails, 65.0% passes)
    test('evaluateDayQuiz rejects 64.9% even when rounded scorePercent is 65', () => {
      const res = mod.evaluateDayQuiz(2, 162.25, 250, 2);
      assert.equal(res.scorePercent, 65);
      assert.equal(Number(res.exactPercent.toFixed(2)), 64.9);
      assert.equal(res.passed, false);
      assert.equal(res.nextUnlockedDay, 2);
    });

    test('evaluateDayQuiz passes exact 65.0% and unlocks next day', () => {
      const res = mod.evaluateDayQuiz(2, 162.5, 250, 2);
      assert.equal(res.scorePercent, 65);
      assert.equal(res.exactPercent, 65);
      assert.equal(res.passed, true);
      assert.equal(res.nextUnlockedDay, 3);
    });

    test('buildNextDayProgressAfterQuiz rejects 64.9% even with rounded scorePercent=65', () => {
      const out = mod.buildNextDayProgressAfterQuiz({
        day: 10,
        scorePercent: 65,
        exactPercent: 64.9,
        passed: false,
        nextUnlockedDay: 10,
        unlockedUpToDay: 10,
        unlockedMasterLevel: 0,
      });
      assert.equal(out.effectivePassed, false);
      assert.equal(out.updatedRecord.completed, false);
      assert.equal(out.nextUnlockedUpToDay, 10);
    });

    test('buildNextDayProgressAfterQuiz passes 65.0% and unlocks day+1', () => {
      const out = mod.buildNextDayProgressAfterQuiz({
        day: 10,
        scorePercent: 65,
        exactPercent: 65.0,
        passed: true,
        nextUnlockedDay: 11,
        unlockedUpToDay: 10,
        unlockedMasterLevel: 0,
      });
      assert.equal(out.effectivePassed, true);
      assert.equal(out.updatedRecord.completed, true);
      assert.equal(out.nextUnlockedUpToDay, 11);
    });

    test('buildNextMasterProgressAfterQuiz rejects 64.9% and passes 65.0%', () => {
      const failOut = mod.buildNextMasterProgressAfterQuiz({
        masterLevel: 1,
        scorePercent: 65,
        exactPercent: 64.9,
        passed: false,
        unlockedMasterLevel: 1,
      });
      assert.equal(failOut.effectivePassed, false);
      assert.equal(failOut.updatedRecord.completed, false);
      assert.equal(failOut.nextUnlockedMasterLevel, 1);

      const passOut = mod.buildNextMasterProgressAfterQuiz({
        masterLevel: 1,
        scorePercent: 65,
        exactPercent: 65.0,
        passed: true,
        unlockedMasterLevel: 1,
      });
      assert.equal(passOut.effectivePassed, true);
      assert.equal(passOut.updatedRecord.completed, true);
      assert.equal(passOut.nextUnlockedMasterLevel, 2);
    });

    test('proctoring termination always forces fail regardless of exactPercent', () => {
      assert.equal(
        mod.resolveQuizPassOutcome({
          passed: true,
          exactPercent: 95,
          terminatedByMalpractice: true,
        }),
        false,
      );
    });

    // 2. Milestone exam thresholds & graduation mocks (10th 50Q, 50th 100Q, Graduation 250Q)
    test('10-level 50Q and 50-level 100Q recap specs match cadence', () => {
      const recap10 = mod.getLevelExamSpec(10);
      assert.equal(recap10.kind, 'RECAP_10_50Q');
      assert.equal(recap10.questionCount, 50);
      assert.equal(recap10.scopeStartLevel, 1);
      assert.equal(recap10.scopeEndLevel, 10);
      assert.equal(recap10.passThresholdPercent, 65);

      const recap50 = mod.getLevelExamSpec(50);
      assert.equal(recap50.kind, 'RECAP_50_100Q');
      assert.equal(recap50.questionCount, 100);
      assert.equal(recap50.scopeStartLevel, 1);
      assert.equal(recap50.scopeEndLevel, 50);
      assert.equal(recap50.passThresholdPercent, 65);
    });

    test('250Q graduation mocks are configured at 180, 420, 570, and 730', () => {
      const expectedRanges = [
        [180, 1, 180],
        [420, 181, 420],
        [570, 421, 570],
        [730, 571, 730],
      ];
      for (const [lvl, startLvl, endLvl] of expectedRanges) {
        const spec = mod.getLevelExamSpec(lvl);
        assert.equal(spec.kind, 'TIER_PRELIMS_250Q');
        assert.equal(spec.questionCount, 250);
        assert.equal(spec.negativeMarking, true);
        assert.equal(spec.passThresholdPercent, 65);
        assert.equal(spec.scopeStartLevel, startLvl);
        assert.equal(spec.scopeEndLevel, endLvl);
      }
    });

    test('buildAssessmentQuestions produces exact 30, 50, 100, and 250 MCQ counts', () => {
      const d1 = mod.getDayCurriculum(1);
      assert.equal(mod.buildAssessmentQuestions(mod.getLevelExamSpec(1), d1.quizQuestions).length, 30);

      const d10 = mod.getDayCurriculum(10);
      assert.equal(mod.buildAssessmentQuestions(mod.getLevelExamSpec(10), d10.quizQuestions).length, 50);

      const d50 = mod.getDayCurriculum(50);
      assert.equal(mod.buildAssessmentQuestions(mod.getLevelExamSpec(50), d50.quizQuestions).length, 100);

      const d180 = mod.getDayCurriculum(180);
      assert.equal(mod.buildAssessmentQuestions(mod.getLevelExamSpec(180), d180.quizQuestions).length, 250);

      assert.equal(mod.buildAssessmentQuestions(mod.getLevelExamSpec(730, 1), []).length, 100);
    });

    // 3. Dynamic dailyStudyHours timeline estimation & UID scoping
    test('paceEstimator dynamically responds to dailyStudyHours (no hardcoded 2-year constant)', () => {
      const now = Date.UTC(2026, 0, 1);
      const est2h = mod.estimateLevel730Completion({
        unlockedUpToDay: 1,
        dailyStudyHours: 2,
        startedAt: now,
        now,
      });
      const est3h = mod.estimateLevel730Completion({
        unlockedUpToDay: 1,
        dailyStudyHours: 3,
        startedAt: now,
        now,
      });
      const est45h = mod.estimateLevel730Completion({
        unlockedUpToDay: 1,
        dailyStudyHours: 4.5,
        startedAt: now,
        now,
      });
      const est6h = mod.estimateLevel730Completion({
        unlockedUpToDay: 1,
        dailyStudyHours: 6,
        startedAt: now,
        now,
      });
      assert.equal(est2h.estimatedDaysRemaining, 1090);
      assert.equal(est3h.estimatedDaysRemaining, 730);
      assert.equal(est45h.estimatedDaysRemaining, 487);
      assert.equal(est6h.estimatedDaysRemaining, 365);
      assert.equal(
        mod.resolveScopedPaceKey('bharatias_daily_study_hours_v1', 'user-abc'),
        'bharatias_daily_study_hours_v1_user-abc',
      );
    });

    // 4. Zero scoreOutOf30 > 30 Firestore payload violations
    test('normalizeScoreOutOf30 keeps milestone scores within 0..30', () => {
      assert.equal(mod.normalizeScoreOutOf30(48, 50) <= 30, true);
      assert.equal(mod.normalizeScoreOutOf30(95, 100) <= 30, true);
      assert.equal(mod.normalizeScoreOutOf30(220, 250) <= 30, true);
      assert.equal(mod.normalizeScoreOutOf30(250, 250), 30);
      assert.equal(mod.normalizeScoreOutOf30(29, 30), 29);
      assert.equal(mod.normalizeScoreOutOf30(0, 250), 0);
    });

    const quizGateSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'QuizGateSection.tsx'), 'utf8');
    const rulesSrc = await fs.readFile(path.join(ROOT, 'firestore.rules'), 'utf8');
    const marksModalSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'StudentMarksCardModal.tsx'), 'utf8');
    const marksGenSrc = await fs.readFile(path.join(ROOT, 'src', 'utils', 'marksCardGenerator.ts'), 'utf8');

    test('QuizGateSection, firestore.rules & MarksCard contain zero Stage 1 regressions', () => {
      assert.equal(/scoreOutOf30:\s*correctCount/.test(quizGateSrc), false);
      assert.equal(/normalizeScoreOutOf30\(/.test(quizGateSrc), true);
      assert.equal(/'correctCount'/.test(rulesSrc) && /'totalQuestions'/.test(rulesSrc), true);
      assert.equal(/FOUNDER_SIGNATURE_PATH|founder-signature/.test(marksModalSrc), false);
      assert.equal(/FOUNDER_SIGNATURE_PATH|founder-signature/.test(marksGenSrc), false);
    });

    // 5. Stage 2 AI proxy, unified model list, Firebase Hosting A/V & persistence verification
    test('Unified Gemini model list is identical across aiConfig, geminiFreeTier & mainsExaminerAgent', () => {
      assert.deepEqual(mod.GEMINI_TEXT_MODELS, mod.GEMINI_UNIFIED_MODELS);
      assert.deepEqual(mod.GEMINI_FREE_VISION_MODELS, mod.GEMINI_UNIFIED_MODELS);
      assert.equal(mod.GEMINI_UNIFIED_MODELS.length >= 2, true);
    });

    const apiGeminiSrc = await fs.readFile(path.join(ROOT, 'api', 'gemini.ts'), 'utf8');
    await esbuild.transform(apiGeminiSrc, { loader: 'ts', target: 'node20' });
    test('Serverless api/gemini.ts uses server env vars, verifies Firebase ID token & enforces rate limits', () => {
      assert.equal(/VITE_GEMINI/.test(apiGeminiSrc), false);
      assert.equal(/process\.env\.GEMINI_API_KEYS/.test(apiGeminiSrc), true);
      assert.equal(/securetoken@system\.gserviceaccount\.com/.test(apiGeminiSrc), true);
      assert.equal(/NO_SERVER_KEY/.test(apiGeminiSrc), true);
      assert.equal(/Retry-After/.test(apiGeminiSrc), true);
    });

    const firebaseJsonSrc = await fs.readFile(path.join(ROOT, 'firebase.json'), 'utf8');
    const vercelJsonSrc = await fs.readFile(path.join(ROOT, 'vercel.json'), 'utf8');
    test('firebase.json enables camera=(self) & microphone=(self) and vercel.json preserves /api/', () => {
      assert.equal(/camera=\(self\)/.test(firebaseJsonSrc), true);
      assert.equal(/microphone=\(self\)/.test(firebaseJsonSrc), true);
      assert.equal(/\/\(\(\?!api\/\|__\/\)\.\*\)/.test(vercelJsonSrc), true);
    });

    const socraticSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'SocraticDoubtTutor.tsx'), 'utf8');
    const dailyMainsSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'DailyMainsExamDesk.tsx'), 'utf8');
    test('Socratic Doubt Tutor persistence, Mains cloud sync & firestore.rules mains_submissions are wired', () => {
      assert.equal(/bharatias_socratic_thread_v1_/.test(socraticSrc), true);
      assert.equal(/validMainsSubmission/.test(rulesSrc), true);
      assert.equal(/'mains_submissions'/.test(rulesSrc), true);
      assert.equal(/syncMainsSubmissionToCloud/.test(dailyMainsSrc), true);
      assert.equal(/loadMainsSubmissionsFromCloud/.test(dailyMainsSrc), true);
    });

    // 6. Stage 3 Mistake Vault UID-scoping, cloud sync, backup inclusion, interview report scoping & Research Hub hygiene
    test('Mistake Vault isolates storage by UID and migrates legacy unscoped entries cleanly', () => {
      const store = new Map();
      const prevStorage = globalThis.localStorage;
      globalThis.localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
      };
      try {
        assert.equal(mod.getScopedMistakeVaultKey('uid-alpha'), 'bharatias_mistake_vault_v1_uid-alpha');
        assert.equal(mod.getScopedMistakeVaultKey(null), 'bharatias_mistake_vault_v1_local');

        // Simulate pre-Stage-3 unscoped entries
        store.set(
          mod.MISTAKE_VAULT_STORAGE_KEY,
          JSON.stringify([
            {
              id: 'legacy-1',
              source: 'prelims',
              levelNumber: 2,
              gsPaper: 'GS-II Polity',
              topic: 'Preamble',
              questionStem: 'Legacy missed question stem',
              options: ['A', 'B'],
              correctIndex: 0,
              selectedIndex: 1,
              explanation: 'Legacy explanation',
              missedCount: 1,
              mastered: false,
              lastMissedAt: '2026-04-01T00:00:00.000Z',
              reviewIntervalDays: 0,
              nextReviewAt: '2026-04-01T00:00:00.000Z',
            },
          ]),
        );

        mod.setActiveMistakeVaultUid('uid-alpha');
        assert.equal(store.has(mod.MISTAKE_VAULT_STORAGE_KEY), false);
        assert.equal(mod.getMistakeVaultEntries('uid-alpha').length, 1);
        assert.equal(mod.getMistakeVaultEntries('uid-beta').length, 0);

        mod.recordIncorrectMcq(
          {
            levelNumber: 5,
            gsPaper: 'GS-III Economy',
            topic: 'RBI MPC',
            questionStem: 'Beta-only question stem',
            options: ['Opt 1', 'Opt 2'],
            correctIndex: 1,
            selectedIndex: 0,
            explanation: 'Beta explanation',
          },
          'uid-beta',
        );
        assert.equal(mod.getMistakeVaultEntries('uid-alpha').length, 1);
        assert.equal(mod.getMistakeVaultEntries('uid-beta').length, 1);
        assert.equal(mod.getMistakeVaultEntries('uid-beta')[0].questionStem, 'Beta-only question stem');
      } finally {
        globalThis.localStorage = prevStorage;
      }
    });

    const firebaseSrc = await fs.readFile(path.join(ROOT, 'src', 'lib', 'firebase.ts'), 'utf8');
    const localHookSrc = await fs.readFile(path.join(ROOT, 'src', 'hooks', 'useLocalStorageState.ts'), 'utf8');
    const interviewSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'InterviewBoardSimulator.tsx'), 'utf8');
    const researchHubSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'ResearchPapersHub.tsx'), 'utf8');

    test('firestore.rules, firebase.ts & .bharatias backup support mistake_vault cloud sync and restore', () => {
      assert.equal(/validMistakeVaultEntry/.test(rulesSrc), true);
      assert.equal(/'mistake_vault'/.test(rulesSrc), true);
      assert.equal(/syncMistakeVaultEntryToCloud/.test(firebaseSrc), true);
      assert.equal(/loadMistakeVaultFromCloud/.test(firebaseSrc), true);
      assert.equal(/mistakeVault:\s*getMistakeVaultEntries\(/.test(localHookSrc), true);
      assert.equal(/isMistakeVaultEntry/.test(localHookSrc), true);
      assert.equal(/replaceMistakeVaultEntries/.test(localHookSrc), true);
    });

    test('Interview reports are UID-scoped and ResearchPapersHub labels curated vs live feeds cleanly', () => {
      assert.equal(/getScopedInterviewReportsKey/.test(interviewSrc), true);
      assert.equal(/localStorage\.setItem\('bharatias_interview_reports_v1'/.test(interviewSrc), false);
      assert.equal(/Static Curated Reference/.test(researchHubSrc), true);
      assert.equal(/POLICY_HUB_PROVENANCE/.test(researchHubSrc), true);
      assert.equal(/generatedResearchPapers\.json/.test(researchHubSrc), true);
      assert.equal(/Live-Fetched Cache: 0 Papers/.test(researchHubSrc), true);
    });

    // 7. Stage 4 Ticket UI, offline flush, Google-only auth, directory pagination & digital-only signature
    const ticketServiceSrc = await fs.readFile(path.join(ROOT, 'src', 'services', 'ticketService.ts'), 'utf8');
    const mailboxModalSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'StudentMailboxModal.tsx'), 'utf8');
    const presenceServiceSrc = await fs.readFile(path.join(ROOT, 'src', 'services', 'podcastAndPresenceService.ts'), 'utf8');
    const adminModalSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'AdminControlModal.tsx'), 'utf8');
    const certGenSrc = await fs.readFile(path.join(ROOT, 'src', 'utils', 'certificateGenerator.ts'), 'utf8');
    const certModalSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'CertificateModal.tsx'), 'utf8');

    test('ticketService removes signInAnonymously and StudentMailboxModal wires My Tickets + offline flush', () => {
      assert.equal(/signInAnonymously/.test(ticketServiceSrc), false);
      assert.equal(/ensureStudentTicketAuth/.test(ticketServiceSrc), false);
      assert.equal(/flushQueuedLocalTickets/.test(ticketServiceSrc), true);
      assert.equal(/subscribeToMyTickets/.test(mailboxModalSrc), true);
      assert.equal(/flushQueuedLocalTickets/.test(mailboxModalSrc), true);
      assert.equal(/addEventListener\('online'/.test(mailboxModalSrc), true);
      assert.equal(/My Tickets/.test(mailboxModalSrc), true);
      assert.equal(/ensureStudentTicketAuth/.test(mailboxModalSrc), false);
    });

    test('Admin student directory paginates collectionGroup queries and keeps digital-only founder signature', () => {
      assert.equal(/DIRECTORY_PAGE_SIZE/.test(presenceServiceSrc), true);
      assert.equal(/DIRECTORY_MAX_LIMIT/.test(presenceServiceSrc), true);
      assert.equal(/collectionGroup\(firestore,\s*'profile'\),\s*limit\(/.test(presenceServiceSrc), true);
      assert.equal(/collectionGroup\(firestore,\s*'progress'\),\s*limit\(/.test(presenceServiceSrc), true);
      assert.equal(/loadMoreUsers/.test(presenceServiceSrc), true);
      assert.equal(/Load More Students/.test(adminModalSrc), true);
      assert.equal(/FOUNDER_SIGNATURE_PATH|founder-signature/.test(certGenSrc), false);
      assert.equal(/FOUNDER_SIGNATURE_PATH|founder-signature/.test(certModalSrc), false);
      assert.equal(/NS Sohel Mahiniyaz/.test(certGenSrc) && /NS Sohel Mahiniyaz/.test(certModalSrc), true);
    });

    // 8. Stage 5 Bundle splitting, React.lazy heavy views/modals & map tile fallback resilience
    const viteConfigSrc = await fs.readFile(path.join(ROOT, 'vite.config.ts'), 'utf8');
    const appSrc = await fs.readFile(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
    const mapsStudioSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'VisualMapsStudio.tsx'), 'utf8');
    const leafletCanvasSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'LeafletGisCanvas.tsx'), 'utf8');

    test('vite.config.ts splits heavy vendor manualChunks and App.tsx lazy-loads heavy views/modals', () => {
      assert.equal(/manualChunks/.test(viteConfigSrc), true);
      for (const chunkName of ['vendor-firebase', 'vendor-leaflet', 'vendor-icons', 'vendor-react']) {
        assert.equal(viteConfigSrc.includes(chunkName), true);
      }
      for (const lazyComp of [
        'VisualMapsStudio',
        'LibraryVault',
        'ResearchPapersHub',
        'InterviewBoardSimulator',
        'StudentMarksCardModal',
        'CertificateModal',
        'AdminControlModal',
      ]) {
        assert.equal(new RegExp(`const\\s+${lazyComp}\\s*=\\s*lazy\\(`).test(appSrc), true);
      }
      assert.equal(/<Suspense\b/.test(appSrc), true);
    });

    test('VisualMapsStudio and LeafletGisCanvas degrade gracefully when external map tiles fail', () => {
      assert.equal(/onTileFallbackChange/.test(mapsStudioSrc), true);
      assert.equal(/tileFallbackLayer/.test(mapsStudioSrc), true);
      assert.equal(/tile\.on\('tileerror'/.test(leafletCanvasSrc), true);
      assert.equal(/tileFallbackNotice/.test(leafletCanvasSrc), true);
    });

    // 9. Stage 6 PWA Manifest, offline Service Worker, API/Auth bypass & cache/status UI
    const manifestSrc = await fs.readFile(path.join(ROOT, 'public', 'manifest.webmanifest'), 'utf8');
    const manifestJson = JSON.parse(manifestSrc);
    const indexHtmlSrc = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
    const swSrc = await fs.readFile(path.join(ROOT, 'public', 'sw.js'), 'utf8');
    const mainTsxSrc = await fs.readFile(path.join(ROOT, 'src', 'main.tsx'), 'utf8');
    const navbarSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'Navbar.tsx'), 'utf8');
    const progressViewSrc = await fs.readFile(path.join(ROOT, 'src', 'components', 'ProgressAnalyticsView.tsx'), 'utf8');

    test('manifest.webmanifest and index.html configure standalone PWA metadata cleanly', () => {
      assert.equal(manifestJson.display, 'standalone');
      assert.equal(manifestJson.theme_color, '#090A0E');
      assert.equal(manifestJson.background_color, '#090A0E');
      assert.equal(Array.isArray(manifestJson.icons) && manifestJson.icons.some((i) => i.src === '/ias-opendesk-logo.png'), true);
      assert.equal(/rel="manifest"\s+href="\/manifest\.webmanifest"/.test(indexHtmlSrc), true);
      assert.equal(/name="theme-color"\s+content="#090A0E"/.test(indexHtmlSrc), true);
    });

    test('public/sw.js bypasses /api/, Firebase Auth & cross-origin traffic and main.tsx registers in PROD', () => {
      assert.equal(/url\.pathname\.startsWith\('\/api\/'\)/.test(swSrc), true);
      assert.equal(/url\.pathname\.startsWith\('\/__\/'\)/.test(swSrc), true);
      assert.equal(/firestore\.googleapis\.com/.test(swSrc), true);
      assert.equal(/identitytoolkit\.googleapis\.com/.test(swSrc), true);
      assert.equal(/url\.origin !== self\.location\.origin/.test(swSrc), true);
      assert.equal(/caches\.delete/.test(swSrc), true);
      assert.equal(/import\.meta\.env\.PROD/.test(mainTsxSrc), true);
      assert.equal(/serviceWorker\.register\('\/sw\.js'\)/.test(mainTsxSrc), true);
    });

    test('Navbar and ProgressAnalyticsView provide offline status indicator and Clear App Cache action', () => {
      assert.equal(/WifiOff/.test(navbarSrc) && /!isOnline/.test(navbarSrc), true);
      assert.equal(/Clear App Cache/.test(progressViewSrc) && /handleClearAppCache/.test(progressViewSrc), true);
    });

    console.log(`\nALL ${passedTests} STAGE 1–6 TESTS PASSED.`);
  } finally {
    await fs.unlink(TEMP_OUT).catch(() => {});
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
