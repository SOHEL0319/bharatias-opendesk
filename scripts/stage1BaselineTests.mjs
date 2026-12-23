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

    console.log(`\nALL ${passedTests} STAGE 1 BASELINE TESTS PASSED.`);
  } finally {
    await fs.unlink(TEMP_OUT).catch(() => {});
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
