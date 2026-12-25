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
    export { ALL_TIER_UNITS } from './src/data/weeklyRotationEngine.ts';
    export {
      buildAssessmentQuestions,
      buildMasterRankQuestions,
      buildFullLength100QPrelimsMock,
    } from './src/data/quizzes/questionSelector.ts';
    export { evaluateWeeklyPrelims250 } from './src/utils/weeklyPrelims250.ts';
    export { MAINS_QUESTIONS_750 } from './src/data/mainsQuestions750.ts';
    export { MYSTERY_CASES_350 } from './src/data/mysteryCases350.ts';
    export { getCaseStudyForLevel } from './src/data/levelCaseStudies.ts';
    export { LIBRARY_BOOKS } from './src/data/libraryBooks.ts';
    export { RESEARCH_PAPERS } from './src/data/researchPapers.ts';
    export { OFFICIAL_POLICY_PORTALS, UPSC_POLICY_BRIEFS } from './src/data/policyHubData.ts';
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
    export {
      canonicalizeArticleUrl,
      parsePublisherTimestamp,
      getIstDateKey,
      formatIstDateTime,
      classifyArticleDate,
      detectTimestampConflict,
      classifyCategories,
      classifyExamRelevance,
      deduplicateAndClusterArticles,
    } from './src/utils/currentAffairsEngine.ts';
    export {
      buildGroundedExamAnglePrompt,
      parseGroundedExamAngleResponse,
      buildDeterministicExamAngle,
    } from './src/utils/examAngleEngine.ts';
    export { getDailyCurrentAffairsDigest } from './src/data/dailyCurrentAffairs.ts';
    export {
      default as currentAffairsHandler,
      parseFeedXmlToArticles,
    } from './api/current-affairs.ts';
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
  const testAsync = async (name, fn) => {
    await fn();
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

    const asyncTest = async (name, fn) => {
      await fn();
      passedTests += 1;
      console.log(`PASS: ${name}`);
    };

    // 10. Daily Current Affairs Editorial Intelligence & Verification Engine (12 Scenarios)
    const refNowIstDec25 = new Date('2026-12-25T05:30:00.000Z'); // 11:00 AM IST on 25 Dec 2026

    test('CA Scenario 1 & 2: Published today vs yesterday both collected today classify accurately in IST', () => {
      const clsToday = mod.classifyArticleDate({
        originalPublishedAt: '2026-12-25T01:30:00.000Z', // 07:00 IST Dec 25
        lastUpdatedAt: null,
        collectionTimestamp: '2026-12-25T05:30:00.000Z',
        referenceNow: refNowIstDec25,
      });
      assert.equal(clsToday, 'TODAY_NEWS');

      const clsYesterday = mod.classifyArticleDate({
        originalPublishedAt: '2026-12-24T10:00:00.000Z', // 15:30 IST Dec 24
        lastUpdatedAt: null,
        collectionTimestamp: '2026-12-25T05:30:00.000Z',
        referenceNow: refNowIstDec25,
      });
      assert.equal(clsYesterday, 'PREVIOUS_DAY_NEWS');
    });

    test('CA Scenario 3: Article published yesterday and updated today classifies as UPDATED_REPORT', () => {
      const clsUpdated = mod.classifyArticleDate({
        originalPublishedAt: '2026-12-24T09:00:00.000Z', // Dec 24 IST
        lastUpdatedAt: '2026-12-25T03:00:00.000Z', // Updated Dec 25 IST
        collectionTimestamp: '2026-12-25T05:30:00.000Z',
        referenceNow: refNowIstDec25,
      });
      assert.equal(clsUpdated, 'UPDATED_REPORT');
    });

    test('CA Scenario 4: Missing publication date never fabricates today date & classifies DATE_UNVERIFIED', () => {
      const parsedMissing = mod.parsePublisherTimestamp('');
      assert.equal(parsedMissing.utcIso, null);
      assert.equal(parsedMissing.originalTimezone, null);

      const xmlMissingDate = `
        <rss><channel><item>
          <title>Union Cabinet approves new urban wetland mission framework</title>
          <link>https://pib.gov.in/PressReleasePage.aspx?PRID=999999</link>
          <description>Official press note without pubDate field.</description>
        </item></channel></rss>
      `;
      const batch = mod.parseFeedXmlToArticles(
        xmlMissingDate,
        { sourceName: 'PIB Press Releases', publisher: 'Press Information Bureau (GoI)', url: 'https://pib.gov.in/rss' },
        '2026-12-25T05:30:00.000Z',
        refNowIstDec25,
      );
      assert.equal(batch.articles.length, 1);
      assert.equal(batch.articles[0].originalPublishedAt, null);
      assert.equal(batch.articles[0].dateClassification, 'DATE_UNVERIFIED');
      assert.equal(batch.articles[0].verificationStatus, 'PARTIAL_UNVERIFIED_DATE');
      assert.equal(mod.formatIstDateTime(batch.articles[0].originalPublishedAt), 'Date Unverified');
    });

    test('CA Scenario 5: Conflicting source timestamps trigger CONFLICTING_TIMESTAMPS & DATE_UNVERIFIED', () => {
      const conflict = mod.detectTimestampConflict({
        rssPublishedAt: '2026-12-25T04:00:00.000Z',
        pagePublishedAt: '2026-12-20T10:00:00.000Z',
        collectionTimestamp: '2026-12-25T05:30:00.000Z',
      });
      assert.equal(typeof conflict, 'string');
      assert.equal(conflict.includes('Conflicting dates'), true);

      const cls = mod.classifyArticleDate({
        originalPublishedAt: '2026-12-25T04:00:00.000Z',
        lastUpdatedAt: null,
        collectionTimestamp: '2026-12-25T05:30:00.000Z',
        referenceNow: refNowIstDec25,
        timestampConflictReason: conflict,
      });
      assert.equal(cls, 'DATE_UNVERIFIED');
    });

    test('CA Scenario 6: IST midnight boundary & explicit IST string parsing work accurately', () => {
      // 2026-12-24 23:55 IST === 2026-12-24T18:25:00.000Z (still 24 Dec in IST, even though past 18:00 UTC)
      const parsedIstBeforeMidnight = mod.parsePublisherTimestamp('24 Dec 2026 23:55:00 IST');
      assert.equal(parsedIstBeforeMidnight.utcIso, '2026-12-24T18:25:00.000Z');
      assert.equal(parsedIstBeforeMidnight.originalTimezone, 'IST (+05:30)');
      assert.equal(mod.getIstDateKey(parsedIstBeforeMidnight.utcIso), '2026-12-24');

      // 2026-12-25 00:05 IST === 2026-12-24T18:35:00.000Z (already 25 Dec in IST despite 24 Dec UTC!)
      const parsedIstAfterMidnight = mod.parsePublisherTimestamp('25 Dec 2026 00:05:00 IST');
      assert.equal(parsedIstAfterMidnight.utcIso, '2026-12-24T18:35:00.000Z');
      assert.equal(mod.getIstDateKey(parsedIstAfterMidnight.utcIso), '2026-12-25');

      assert.equal(
        mod.classifyArticleDate({
          originalPublishedAt: parsedIstBeforeMidnight.utcIso,
          lastUpdatedAt: null,
          collectionTimestamp: '2026-12-25T05:30:00.000Z',
          referenceNow: refNowIstDec25,
        }),
        'PREVIOUS_DAY_NEWS',
      );
      assert.equal(
        mod.classifyArticleDate({
          originalPublishedAt: parsedIstAfterMidnight.utcIso,
          lastUpdatedAt: null,
          collectionTimestamp: '2026-12-25T05:30:00.000Z',
          referenceNow: refNowIstDec25,
        }),
        'TODAY_NEWS',
      );
    });

    test('CA Scenario 7 & 8: Canonical URL duplicate removal preserves independent multi-source reports of same event', () => {
      assert.equal(
        mod.canonicalizeArticleUrl('https://www.thehindu.com/news/national/test-story/?utm_source=rss&fbclid=abc#top'),
        'https://thehindu.com/news/national/test-story',
      );

      const batch = mod.parseFeedXmlToArticles(
        `<rss><channel>
          <item>
            <title>Delhi Air Quality Plunges to Severe Plus as GRAP Stage IV Curbs Triggered</title>
            <link>https://www.thehindu.com/news/national/delhi-air-quality-grap-iv/?utm_source=feed</link>
            <pubDate>Fri, 25 Dec 2026 08:00:00 +0530</pubDate>
            <description>CAQM invokes GRAP Stage IV restrictions across NCR banning non-essential diesel trucks.</description>
          </item>
          <item>
            <title>Delhi Air Quality Plunges to Severe Plus as GRAP Stage IV Curbs Triggered</title>
            <link>https://thehindu.com/news/national/delhi-air-quality-grap-iv</link>
            <pubDate>Fri, 25 Dec 2026 08:05:00 +0530</pubDate>
            <description>Duplicate canonical URL copy with identical title.</description>
          </item>
        </channel></rss>`,
        { sourceName: 'The Hindu · National', publisher: 'The Hindu', url: 'https://www.thehindu.com/rss' },
        '2026-12-25T05:30:00.000Z',
        refNowIstDec25,
      );

      const independentReport = mod.parseFeedXmlToArticles(
        `<rss><channel>
          <item>
            <title>Supreme Court questions Delhi government delay on winter pollution compliance and stubble fines</title>
            <link>https://indianexpress.com/article/india/delhi-pollution-supreme-court-compliance-99911/</link>
            <pubDate>Fri, 25 Dec 2026 09:30:00 +0530</pubDate>
            <description>Environment bench seeks enforcement audit report from CPCB on industrial violations and Delhi air quality.</description>
          </item>
        </channel></rss>`,
        { sourceName: 'Indian Express · India', publisher: 'The Indian Express', url: 'https://indianexpress.com/rss' },
        '2026-12-25T05:30:00.000Z',
        refNowIstDec25,
      );

      const deduped = mod.deduplicateAndClusterArticles([
        ...batch.articles,
        ...independentReport.articles,
      ]);

      // Canonical URL duplicate dropped (count 1), independent report preserved (2 articles remain!)
      assert.equal(deduped.rejectedDuplicatesCount, 1);
      assert.equal(deduped.articles.length, 2);
      assert.equal(
        deduped.articles[0].duplicateRelationship?.relatedPublishers.includes('The Indian Express') ||
          deduped.articles[1].duplicateRelationship?.relatedPublishers.includes('The Hindu'),
        true,
      );
    });

    await asyncTest('CA Scenario 9 & 10: Failed source monitoring reports honest PARTIAL_LIVE / OFFLINE_FALLBACK & manual refresh bypasses cache', async () => {
      const originalFetch = globalThis.fetch;
      try {
        let callIndex = 0;
        globalThis.fetch = async (url) => {
          callIndex += 1;
          const u = String(url);
          if (u.includes('pib.gov.in')) {
            return new Response(
              `<rss><channel><item>
                <title>Union Cabinet approves Digital Agriculture Stack mission expansion</title>
                <link>https://pib.gov.in/PressReleasePage.aspx?PRID=202601</link>
                <pubDate>25 Dec 2026 09:00:00 IST</pubDate>
                <description>Cabinet clears AgriStack digital registry with state land record integration.</description>
              </item></channel></rss>`,
              { status: 200, headers: { 'Content-Type': 'application/xml' } },
            );
          }
          // Simulate other feeds failing cleanly
          return new Response('Upstream error', { status: 503 });
        };

        const createMockRes = () => {
          const resState = { statusCode: 200, headers: {}, payload: null };
          const resObj = {
            setHeader(k, v) {
              resState.headers[k] = v;
            },
            status(code) {
              resState.statusCode = code;
              return resObj;
            },
            json(body) {
              resState.payload = body;
            },
          };
          return { resState, resObj };
        };

        const manualMock = createMockRes();
        await mod.currentAffairsHandler(
          { method: 'GET', query: { refresh: '1' }, url: '/api/current-affairs?refresh=1' },
          manualMock.resObj,
        );

        assert.equal(callIndex > 0, true);
        assert.equal(manualMock.resState.statusCode, 200);
        assert.equal(manualMock.resState.headers['Cache-Control'], 'no-store');
        assert.equal(manualMock.resState.payload.syncReport.syncStatus, 'PARTIAL_LIVE');
        assert.equal(manualMock.resState.payload.syncReport.successfulSources.length, 1);
        assert.equal(manualMock.resState.payload.syncReport.failedSources.length >= 1, true);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    test('CA Scenario 11 & 12: Grounded Exam Angle prohibits fabrication & Examination Relevance avoids over-tagging', () => {
      const scCats = mod.classifyCategories(
        'Supreme Court Constitution Bench upholds federal fiscal powers under Article 246A',
        'Judiciary clarifies GST Council recommendation boundaries.',
      );
      assert.equal(scCats.primaryCategory, 'Judiciary and Legal Affairs');
      const scRel = mod.classifyExamRelevance(
        'Supreme Court Constitution Bench upholds federal fiscal powers under Article 246A',
        'Judiciary clarifies GST Council recommendation boundaries.',
        scCats.categories,
      );
      assert.equal(scRel.upscPapers.includes('GS II'), true);
      assert.equal(scRel.targetExams.includes('UPSC CSE'), true);

      const sportsCats = mod.classifyCategories(
        'India wins Chess Olympiad gold medal in Budapest tournament',
        'Indian team clinches championship title.',
      );
      assert.equal(sportsCats.primaryCategory, 'Sports and Miscellaneous');
      const sportsRel = mod.classifyExamRelevance(
        'India wins Chess Olympiad gold medal in Budapest tournament',
        'Indian team clinches championship title.',
        sportsCats.categories,
      );
      // Should NOT spam GS II / GS III / GS IV / Banking & SSC onto a sports brief
      assert.equal(sportsRel.upscPapers.includes('GS IV'), false);
      assert.equal(sportsRel.targetExams.includes('Banking & SSC'), false);

      const dummyUnverifiedArticle = {
        id: 'ca_test_ai',
        headline: 'Parliament panel reviews coastal buffer notification',
        title: 'Parliament panel reviews coastal buffer notification',
        canonicalUrl: 'https://prsindia.org/billtrack/sample',
        link: 'https://prsindia.org/billtrack/sample',
        publisher: 'PRS Legislative Research',
        source: 'PRS Legislative Research',
        originalPublishedAt: null,
        publishedAt: null,
        originalTimezone: null,
        lastUpdatedAt: null,
        collectionTimestamp: '2026-12-25T05:30:00.000Z',
        dateClassification: 'DATE_UNVERIFIED',
        verificationStatus: 'PARTIAL_UNVERIFIED_DATE',
        sourceMetadata: {
          publisherVerified: true,
          canonicalUrlValid: true,
          timestampSource: 'missing',
          contentAvailable: false,
          isSyndicated: false,
        },
        primaryCategory: 'Environment and Ecology',
        categories: ['Environment and Ecology'],
        targetExams: ['UPSC CSE', 'IAS', 'State PSC'],
        upscPapers: ['Prelims', 'GS III'],
        tag: 'GS III',
        isInternational: false,
        summary: 'Short notice only.',
      };

      const prompt = mod.buildGroundedExamAnglePrompt(dummyUnverifiedArticle);
      assert.equal(/NEVER invent statistics/i.test(prompt), true);
      const detAngle = mod.buildDeterministicExamAngle(dummyUnverifiedArticle);
      assert.equal(detAngle.aiGrounded, false);
      assert.equal(/Not specified in verified source/i.test(detAngle.staticSubjectConnection.provisionsAndActs[0]), true);

      // Verify Editorial Briefs & 3Q Check delivers all 3 question types with option explanations
      const digest = mod.getDailyCurrentAffairsDigest(1);
      assert.equal(digest.quickCheckMcqs.length, 3);
      assert.deepEqual(
        digest.quickCheckMcqs.map((q) => q.questionType),
        ['Factual Understanding', 'Conceptual Understanding', 'Analytical / Application'],
      );
      assert.equal(digest.quickCheckMcqs.every((q) => q.incorrectOptionReasons.length === 4 && Boolean(q.sourceReference)), true);
    });

    await testAsync('Full Audit 1: All 730 levels, 248 tier units, CSAT gsPaper & canonical URLs stay intact', async () => {
      assert.equal(mod.DAY_CURRICULUM.length, 730);
      assert.equal(mod.ALL_TIER_UNITS.length, 248);
      const csatUnits = mod.ALL_TIER_UNITS.filter((u) => u.unitId.startsWith('hero_csat_'));
      assert.equal(csatUnits.length, 9);
      assert.equal(csatUnits.every((u) => u.gsPaper === 'CSAT'), true);

      const allUrls = [
        ...mod.ALL_TIER_UNITS.map((u) => u.freeSourceUrl),
        ...mod.LIBRARY_BOOKS.flatMap((b) => [b.officialUrl, b.secondaryPortalUrl].filter(Boolean)),
        ...mod.RESEARCH_PAPERS.map((r) => r.officialPortal),
        ...mod.OFFICIAL_POLICY_PORTALS.flatMap((p) => [p.primaryUrl, p.secondaryUrl].filter(Boolean)),
        ...mod.UPSC_POLICY_BRIEFS.map((b) => b.officialUrl),
      ];
      for (const u of allUrls) {
        assert.equal(typeof u === 'string' && u.startsWith('https://') && !/\s/.test(u), true, `Bad URL: ${u}`);
        assert.equal(/agricoop\.gov\.in|indiaculture\.gov\.in|darpg\.gov\.in\/arc-reports$/i.test(u), false, `Deprecated URL: ${u}`);
      }
    });

    test('Full Audit 2: Master 3 & 5 MCQs avoid embedded meta-options & 100Q Prelims mock has 100 valid unique items', () => {
      const m3 = mod.buildMasterRankQuestions(3);
      const m5 = mod.buildMasterRankQuestions(5);
      assert.equal(m3.length, 100);
      assert.equal(m5.length, 100);
      for (const q of [...m3, ...m5]) {
        assert.equal(q.options.length, 4);
        assert.equal(new Set(q.options).size, 4);
        assert.equal(q.correctIndex >= 0 && q.correctIndex <= 3, true);
        assert.equal(/^\s*1\.\s*(Both 1 and 2|1 only|2 only|Neither)/im.test(q.question), false, `Broken stem in ${q.id}`);
        assert.equal(/consistent with Statement 1/i.test(q.options.join(' | ')), false, `Leaked key in ${q.id}`);
      }
      const mock100 = mod.buildFullLength100QPrelimsMock(0);
      assert.equal(mock100.length, 100);
      assert.equal(new Set(mock100.map((q) => q.id)).size, 100);
    });

    test('Full Audit 3: Weekly Prelims 250 rejects 64.996% (162.49/250) without rounding up to pass', () => {
      const questions250 = Array.from({ length: 250 }, (_, i) => ({
        id: `t250_${i}`,
        question: `Q${i}`,
        options: ['A', 'B', 'C', 'D'],
        correctIndex: 0,
        explanation: 'Exp',
        conceptTag: 'Test',
        subjectCategory: 'Indian Polity',
      }));
      const answers = {};
      for (let i = 0; i < 178; i += 1) answers[i] = 0; // +178
      for (let i = 178; i < 225; i += 1) answers[i] = 1; // -47 * 0.33 = -15.51 => 162.49 (64.996%)
      const evaluated = mod.evaluateWeeklyPrelims250(1, answers, questions250);
      assert.equal(evaluated.netScoreOutOf250, 162.49);
      assert.equal(evaluated.passed, false);
      assert.equal(evaluated.percentage < 65, true);
    });

    test('Full Audit 4: Mains 750 covers all topic seeds and Mystery/Officer Cases avoid 100% Option-B bias', () => {
      assert.equal(mod.MAINS_QUESTIONS_750.length, 750);
      const uniqueTopics = new Set(mod.MAINS_QUESTIONS_750.map((q) => q.topicFocus));
      assert.equal(uniqueTopics.size, 26);
      assert.equal(mod.MYSTERY_CASES_350.length, 350);
      const mysteryIndices = new Set(mod.MYSTERY_CASES_350.map((c) => c.optimalOptionIndex));
      assert.equal(mysteryIndices.size >= 3, true);
      const goldCase = mod.getCaseStudyForLevel(1, { primarySubject: 'Indian Polity', gsPaper: 'GS-II', topicFocus: 'Preamble' });
      assert.equal(goldCase.difficultyTier, 'Gold · Foundational');
      const bestIndices = new Set([181, 182, 183, 184].map((lvl) => mod.getCaseStudyForLevel(lvl).options.findIndex((o) => o.isBest)));
      assert.equal(bestIndices.size >= 3, true);
    });

    await testAsync('Full Audit 5: External target=_blank anchors specify noopener and API handlers harden redirects & model fallback', async () => {
      const scanDir = async (dir) => {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        const files = [];
        for (const e of entries) {
          const full = path.join(dir, e.name);
          if (e.isDirectory()) files.push(...(await scanDir(full)));
          else if (full.endsWith('.tsx')) files.push(full);
        }
        return files;
      };
      const tsxFiles = await scanDir(path.join(ROOT, 'src'));
      for (const f of tsxFiles) {
        const content = await fs.readFile(f, 'utf8');
        const tags = content.match(/<a\b[\s\S]*?>/g) || [];
        for (const t of tags) {
          if (/target\s*=\s*["']_blank["']/.test(t)) {
            assert.equal(/rel\s*=\s*["'][^"']*noopener/.test(t), true, `Missing noopener in ${f}: ${t}`);
          }
        }
      }
      const geminiSrc = await fs.readFile(path.join(ROOT, 'api', 'gemini.ts'), 'utf8');
      assert.equal(geminiSrc.includes('balancedPlan.slice(0, MAX_ATTEMPTS)'), true);
      const caApiSrc = await fs.readFile(path.join(ROOT, 'api', 'current-affairs.ts'), 'utf8');
      assert.equal(caApiSrc.includes("redirect: 'manual'"), true);
    });

    console.log(`\nALL ${passedTests} STAGE 1–6 & CURRENT AFFAIRS INTELLIGENCE TESTS PASSED.`);
  } finally {
    await fs.unlink(TEMP_OUT).catch(() => {});
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
