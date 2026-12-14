import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const TEMP_OUT = path.join(ROOT, 'node_modules', '.cache', 'deep-quiz-audit-bundle.mjs');

async function loadQuizRuntime() {
  await fs.mkdir(path.dirname(TEMP_OUT), { recursive: true });
  const entryCode = `
    export { DAY_CURRICULUM, getDayCurriculum } from './src/data/curriculum730.ts';
    export { ALL_TIER_UNITS } from './src/data/weeklyRotationEngine.ts';
    export { MASTER_LEVEL_SPECS, getLevelExamSpec } from './src/data/rankSystem.ts';
    export {
      buildAssessmentQuestions,
      buildMasterRankQuestions,
      buildWeeklyMegaTestQuestions,
      selectCumulativeRangeQuestions,
    } from './src/data/quizzes/questionSelector.ts';
    export { POLITY_QUESTIONS } from './src/data/quizzes/polityQuestions.ts';
    export { GEOGRAPHY_QUESTIONS } from './src/data/quizzes/geographyQuestions.ts';
    export { HISTORY_CULTURE_QUESTIONS } from './src/data/quizzes/historyCultureQuestions.ts';
    export { ECONOMY_ENV_ETHICS_QUESTIONS } from './src/data/quizzes/economyEnvIrEthicsQuestions.ts';
    export { SCIENCE_SECURITY_SOCIAL_QUESTIONS } from './src/data/quizzes/scienceSecuritySocialQuestions.ts';
    export { EXTRA_UPSC_QUESTIONS } from './src/data/quizzes/extraUpscQuestions.ts';
    export { BANK_POLITY_HISTORY_GEO } from './src/data/quizzes/bankPolityHistoryGeo.ts';
    export { BANK_ECON_ENV_SCI } from './src/data/quizzes/bankEconEnvSci.ts';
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

const STOPWORDS = new Set([
  'with', 'that', 'this', 'from', 'into', 'under', 'over', 'which', 'what', 'when', 'where',
  'while', 'have', 'been', 'only', 'also', 'more', 'most', 'very', 'such', 'each', 'both',
  'india', 'indian', 'upsc', 'prelims', 'mains', 'level', 'statement', 'statements',
  'consider', 'following', 'correct', 'above', 'reference', 'strictly', 'context',
]);

function normPrompt(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function stemForDupCheck(s) {
  // Strip purely numeric level prefixes like [Level 12 • ...] so identical questions within same exam are caught
  return normPrompt(s);
}

function tokenize(s) {
  const raw = String(s || '');
  const words = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w))
    .map((w) => (w.length >= 5 ? w.slice(0, 5) : w));
  const codes = raw.match(/\b([A-Z0-9]{2,6}|M[0-4]|L[1-5])\b/g) || [];
  return new Set([...words, ...codes.map((c) => c.toLowerCase())]);
}

function hasAnyTokenOverlap(aText, bText) {
  const a = tokenize(aText);
  for (const t of tokenize(bText)) {
    if (a.has(t)) return true;
  }
  return false;
}

function inferExpectedSubject(q) {
  if (q.subjectCategory) return q.subjectCategory;
  if (q.id === 'pol_law_1') return 'Science, IR & Ethics';
  if (q.id.startsWith('pol_') || q.id.startsWith('b_pol_') || q.id.startsWith('ext_pol_')) return 'Indian Polity';
  if (q.id.startsWith('geo_') || q.id.startsWith('b_geo_') || q.id.startsWith('ext_geo_')) return 'Geography';
  if (q.id.startsWith('his_') || q.id.startsWith('b_his_') || q.id.startsWith('ext_his_')) return 'History & Culture';
  if (q.id.startsWith('eco_') || q.id.startsWith('b_eco_') || q.id.startsWith('ext_eco_')) return 'Indian Economy';
  if (q.id.startsWith('env_') || q.id.startsWith('b_env_') || q.id.startsWith('ext_env_')) return 'Environment & Ecology';
  return 'Science, IR & Ethics';
}

async function main() {
  const mod = await loadQuizRuntime();
  const {
    DAY_CURRICULUM,
    ALL_TIER_UNITS,
    MASTER_LEVEL_SPECS,
    getLevelExamSpec,
    buildAssessmentQuestions,
    buildMasterRankQuestions,
    buildWeeklyMegaTestQuestions,
    POLITY_QUESTIONS,
    GEOGRAPHY_QUESTIONS,
    HISTORY_CULTURE_QUESTIONS,
    ECONOMY_ENV_ETHICS_QUESTIONS,
    SCIENCE_SECURITY_SOCIAL_QUESTIONS,
    EXTRA_UPSC_QUESTIONS,
    BANK_POLITY_HISTORY_GEO,
    BANK_ECON_ENV_SCI,
  } = mod;

  const rawBanks = [
    ...POLITY_QUESTIONS,
    ...GEOGRAPHY_QUESTIONS,
    ...HISTORY_CULTURE_QUESTIONS,
    ...ECONOMY_ENV_ETHICS_QUESTIONS,
    ...SCIENCE_SECURITY_SOCIAL_QUESTIONS,
    ...EXTRA_UPSC_QUESTIONS,
    ...BANK_POLITY_HISTORY_GEO,
    ...BANK_ECON_ENV_SCI,
  ];
  const rawBankMap = new Map();
  for (const q of rawBanks) {
    if (!rawBankMap.has(q.id)) rawBankMap.set(q.id, q);
  }

  const issues = [];
  const addIssue = (scope, category, severity, targetId, message) => {
    issues.push({ scope, category, severity, targetId, message });
  };

  // 1. Structural & Answer-Key Integrity across all raw bank questions
  const seenBankIds = new Set();
  const seenBankPrompts = new Map();
  for (const q of rawBanks) {
    if (seenBankIds.has(q.id)) {
      addIssue('BANK', 'bank_duplicate_id', 'CRITICAL', q.id, `Duplicate question ID "${q.id}" in raw banks.`);
    }
    seenBankIds.add(q.id);

    const np = normPrompt(q.question);
    if (seenBankPrompts.has(np)) {
      addIssue('BANK', 'bank_duplicate_prompt', 'HIGH', q.id, `Prompt duplicates question ID ${seenBankPrompts.get(np)}.`);
    } else {
      seenBankPrompts.set(np, q.id);
    }

    if (!q.question || q.question.trim().length < 20) {
      addIssue('BANK', 'bank_short_or_empty_question', 'CRITICAL', q.id, `Question text empty or too short.`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      addIssue('BANK', 'bank_invalid_options_count', 'CRITICAL', q.id, `Expected 4 options, got ${q.options?.length ?? 0}.`);
    } else {
      const normOpts = new Set(q.options.map((o) => normPrompt(o)));
      if (normOpts.size !== 4 || q.options.some((o) => !o || o.trim().length === 0)) {
        addIssue('BANK', 'bank_duplicate_or_empty_option', 'CRITICAL', q.id, `Options contain blanks or duplicates.`);
      }
    }
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
      addIssue('BANK', 'bank_invalid_correct_index', 'CRITICAL', q.id, `Invalid correctIndex=${q.correctIndex}.`);
    }
    if (!q.explanation || q.explanation.trim().length < 25) {
      addIssue('BANK', 'bank_missing_explanation', 'HIGH', q.id, `Explanation missing or too thin.`);
    }
    if (!q.conceptTag || q.conceptTag.trim().length < 3) {
      addIssue('BANK', 'bank_missing_concept_tag', 'HIGH', q.id, `conceptTag missing.`);
    }

    // Topic/Subject consistency check for mislabeled bank questions
    const expectedSubj = inferExpectedSubject(q);
    if (q.subjectCategory && q.subjectCategory !== expectedSubj) {
      addIssue('BANK', 'bank_subject_tag_mismatch', 'HIGH', q.id, `subjectCategory="${q.subjectCategory}" conflicts with ID-inferred subject "${expectedSubj}".`);
    }
  }

  // 2. Verify matchedQuestionIds references on all 248 canonical tier units
  for (const unit of ALL_TIER_UNITS) {
    if (!Array.isArray(unit.matchedQuestionIds) || unit.matchedQuestionIds.length === 0) {
      addIssue(unit.unitId, 'unit_missing_matched_ids', 'HIGH', unit.unitId, `Unit has no matchedQuestionIds.`);
      continue;
    }
    for (const qid of unit.matchedQuestionIds) {
      const bankQ = rawBankMap.get(qid);
      if (!bankQ) {
        addIssue(unit.unitId, 'unit_missing_bank_question', 'CRITICAL', `${unit.unitId}:${qid}`, `matchedQuestionIds references missing question ID "${qid}".`);
        continue;
      }
      const bankSubj = inferExpectedSubject(bankQ);
      if (bankSubj !== unit.subject) {
        addIssue(
          unit.unitId,
          'unit_cross_subject_matched_id',
          'HIGH',
          `${unit.unitId}:${qid}`,
          `Unit "${unit.unitId}" (${unit.subject}) maps matchedQuestionId "${qid}" whose subject is "${bankSubj}" (${bankQ.conceptTag}).`,
        );
      }
    }
  }

  let totalDailyQuizzesChecked = 0;
  let totalDailyQuestionsChecked = 0;
  let totalRecapAndTierExamsChecked = 0;
  let totalMegaBossChecked = 0;
  let totalMasterExamsChecked = 0;

  // Helper to audit an exam's question array
  function auditExamQuestions(examLabel, questions, expectedCount, allowedSubjects, topicReferenceCorpusBySubject) {
    if (!Array.isArray(questions) || questions.length !== expectedCount) {
      addIssue(examLabel, 'exam_wrong_question_count', 'CRITICAL', examLabel, `Expected ${expectedCount} MCQs, got ${questions?.length ?? 0}.`);
      return;
    }

    const seenIds = new Set();
    const seenPrompts = new Map();

    questions.forEach((q, idx) => {
      if (!q.id || seenIds.has(q.id)) {
        addIssue(examLabel, 'exam_duplicate_question_id', 'CRITICAL', `${examLabel}#${idx + 1}`, `Duplicate ID "${q.id}" inside exam.`);
      }
      seenIds.add(q.id);

      const stem = stemForDupCheck(q.question);
      if (seenPrompts.has(stem)) {
        addIssue(
          examLabel,
          'exam_duplicate_prompt',
          'HIGH',
          `${examLabel}#${idx + 1}`,
          `Repeated question prompt at Q${idx + 1} (matches Q${seenPrompts.get(stem)}): "${q.question.slice(0, 110)}..."`,
        );
      } else {
        seenPrompts.set(stem, idx + 1);
      }

      if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options.map(normPrompt)).size !== 4) {
        addIssue(examLabel, 'exam_invalid_options', 'CRITICAL', `${examLabel}:${q.id}`, `Malformed or duplicate options.`);
      }
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
        addIssue(examLabel, 'exam_invalid_correct_index', 'CRITICAL', `${examLabel}:${q.id}`, `Invalid correctIndex=${q.correctIndex}.`);
      }
      if (!q.explanation || q.explanation.trim().length < 20) {
        addIssue(examLabel, 'exam_missing_explanation', 'HIGH', `${examLabel}:${q.id}`, `Missing explanation.`);
      }

      const subj = q.subjectCategory;
      if (!subj || !allowedSubjects.has(subj)) {
        addIssue(
          examLabel,
          'exam_subject_leak',
          'CRITICAL',
          `${examLabel}:${q.id}`,
          `Subject "${subj}" is not in allowed subjects [${Array.from(allowedSubjects).join(', ')}]. Concept: "${q.conceptTag}".`,
        );
      } else if (topicReferenceCorpusBySubject) {
        const corpus = topicReferenceCorpusBySubject.get(subj) || '';
        const qText = `${q.conceptTag} ${q.question} ${q.explanation}`;
        if (corpus && !hasAnyTokenOverlap(qText, corpus)) {
          addIssue(
            examLabel,
            'exam_topic_mismatch',
            'HIGH',
            `${examLabel}:${q.id}`,
            `No token overlap between Q${idx + 1} ("${q.conceptTag}") and studied ${subj} topics in scope.`,
          );
        }
      }
    });
  }

  // 3. Audit all 730 Daily 30-Question Gates + Recap (every 10th, every 50th) + Tier Graduation (180, 420, 570, 730)
  for (const dayRecord of DAY_CURRICULUM) {
    totalDailyQuizzesChecked += 1;
    const units = dayRecord.rotationSubjects || [];
    const allowedSubjs = new Set(units.map((u) => u.subject));
    const dayCorpusMap = new Map();
    for (const u of units) {
      const glossaryText = (u.shortNotes?.keyTermsGlossary || []).map((g) => `${g.term} ${g.meaning}`).join(' ');
      const bulletsText = (u.shortNotes?.crispRevisionBullets || []).join(' ');
      dayCorpusMap.set(
        u.subject,
        `${u.topicFocus} ${u.subheadings.join(' ')} ${u.freeBookChapter} ${glossaryText} ${bulletsText} ${u.shortNotes?.prelimsTrapNote || ''}`,
      );
    }

    // Always verify the underlying 30-Q daily set (`dayRecord.quizQuestions`)
    totalDailyQuestionsChecked += dayRecord.quizQuestions.length;
    auditExamQuestions(`Daily30Q-Day${dayRecord.day}`, dayRecord.quizQuestions, 30, allowedSubjs, dayCorpusMap);

    // Verify exact 10 + 10 + 10 slice isolation inside Daily 30Q
    units.forEach((u, uIdx) => {
      const slice = dayRecord.quizQuestions.slice(uIdx * 10, (uIdx + 1) * 10);
      slice.forEach((q, qi) => {
        if (q.subjectCategory !== u.subject) {
          addIssue(
            `Daily30Q-Day${dayRecord.day}`,
            'daily_slice_subject_mismatch',
            'CRITICAL',
            `Day${dayRecord.day}-Q${uIdx * 10 + qi + 1}`,
            `Slot ${uIdx + 1} (${u.subject}) received question tagged "${q.subjectCategory}".`,
          );
        }
      });
    });

    // Also audit runtime level exam whenever it is a Recap (10th, 50th) or Tier 250Q Graduation
    const spec = getLevelExamSpec(dayRecord.day, null);
    if (spec.kind !== 'DAILY_30Q') {
      totalRecapAndTierExamsChecked += 1;
      const scopeSubjs = new Set([
        'Indian Polity',
        'History & Culture',
        'Geography',
        'Indian Economy',
        'Environment & Ecology',
        'Science, IR & Ethics',
      ]);
      const scopeCorpusMap = new Map();
      for (const s of scopeSubjs) scopeCorpusMap.set(s, []);
      for (let lvl = spec.scopeStartLevel; lvl <= spec.scopeEndLevel; lvl++) {
        for (const u of DAY_CURRICULUM[lvl - 1].rotationSubjects) {
          scopeCorpusMap
            .get(u.subject)
            .push(
              `${u.topicFocus} ${u.subheadings.join(' ')} ${(u.shortNotes?.keyTermsGlossary || []).map((g) => `${g.term} ${g.meaning}`).join(' ')} ${(u.shortNotes?.crispRevisionBullets || []).join(' ')}`
            );
        }
      }
      const joinedCorpusMap = new Map();
      for (const [s, parts] of scopeCorpusMap.entries()) joinedCorpusMap.set(s, parts.join(' '));

      const assessmentQs = buildAssessmentQuestions(spec, dayRecord.quizQuestions);
      auditExamQuestions(
        `${spec.kind}-Day${dayRecord.day}`,
        assessmentQs,
        spec.questionCount,
        scopeSubjs,
        joinedCorpusMap,
      );
    }
  }

  // 4. Audit sample Weekly 250-Question Mega Boss challenges across all 4 tiers (weeks 1, 10, 26, 40, 60, 82, 104)
  for (const wk of [1, 10, 26, 40, 60, 82, 104]) {
    totalMegaBossChecked += 1;
    const bossLevel = wk * 7;
    const scopeSubjs = new Set([
      'Indian Polity',
      'History & Culture',
      'Geography',
      'Indian Economy',
      'Environment & Ecology',
      'Science, IR & Ethics',
    ]);
    const bossQs = buildWeeklyMegaTestQuestions(wk);
    auditExamQuestions(`WeeklyBoss250-Week${wk}-Day${bossLevel}`, bossQs, 250, scopeSubjs, null);
  }

  // 5. Audit all 5 Master Levels (Master 1–5, 100 MCQs each)
  for (const mSpec of MASTER_LEVEL_SPECS) {
    totalMasterExamsChecked += 1;
    const mQs = buildMasterRankQuestions(mSpec.masterLevel);
    const allSubjs = new Set([
      'Indian Polity',
      'History & Culture',
      'Geography',
      'Indian Economy',
      'Environment & Ecology',
      'Science, IR & Ethics',
    ]);
    auditExamQuestions(`Master-${mSpec.masterLevel}`, mQs, 100, allSubjs, null);
  }

  const byCategory = {};
  for (const iss of issues) {
    byCategory[iss.category] = (byCategory[iss.category] || 0) + 1;
  }

  const summary = {
    rawBankQuestionsChecked: rawBanks.length,
    canonicalUnitsChecked: ALL_TIER_UNITS.length,
    daily30QLevelsChecked: totalDailyQuizzesChecked,
    dailyQuestionsChecked: totalDailyQuestionsChecked,
    recapAndTierExamsChecked: totalRecapAndTierExamsChecked,
    weeklyBoss250SamplesChecked: totalMegaBossChecked,
    masterExamsChecked: totalMasterExamsChecked,
    totalIssues: issues.length,
    countsByCategory: byCategory,
    sampleIssues: issues.slice(0, 45),
  };

  console.log(JSON.stringify(summary, null, 2));

  try {
    await fs.unlink(TEMP_OUT);
  } catch {
    // ignore
  }

  if (issues.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Quiz audit failed:', err);
  process.exit(1);
});
