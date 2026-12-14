import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const TEMP_OUT = path.join(ROOT, 'node_modules', '.cache', 'deep-audit-bundle.mjs');

async function loadRuntimeCurriculum() {
  await fs.mkdir(path.dirname(TEMP_OUT), { recursive: true });
  const entryCode = `
    export { DAY_CURRICULUM, getDayCurriculum } from './src/data/curriculum730.ts';
    export { ALL_TIER_UNITS, ALL_TIER_UNIT_SEEDS, getWeeklyRotationForDay } from './src/data/weeklyRotationEngine.ts';
    export { buildCanonicalDayCurriculum } from './src/data/canonicalLevelProjector.ts';
    export { DAYS_1_TO_30 } from './src/data/days1to30.ts';
    export { MASTER_LEVEL_SPECS, RANK_TIERS, getLevelExamSpec } from './src/data/rankSystem.ts';
    export { buildMasterRankQuestions } from './src/data/quizzes/questionSelector.ts';
    export { LIBRARY_BOOKS } from './src/data/libraryBooks.ts';
    export { sanitizeHttpsUrl, sanitizeYouTubeEmbedUrl } from './src/utils/security.ts';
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

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const PLACEHOLDER_RE = /\b(todo|tbd|placeholder|lorem ipsum|coming soon|insert here|dummy text|sample note)\b/i;

const ALLOWED_GS_BY_SUBJECT = {
  'Indian Polity': new Set(['GS-II']),
  'History & Culture': new Set(['GS-I']),
  Geography: new Set(['GS-I', 'GS-III']),
  'Indian Economy': new Set(['GS-III']),
  'Environment & Ecology': new Set(['GS-III']),
  'Science, IR & Ethics': new Set(['GS-II', 'GS-III', 'GS-IV', 'CSAT']),
};

const KNOWN_BOOK_URL_FORBIDDEN_NCERT = {
  'Indian Polity': ['lebo1', 'kegy1', 'kegy2', 'kegy3', 'legy1', 'lehs1', 'lehs2', 'lehs3', 'keec1', 'leec1'],
  'History & Culture': ['lebo1', 'kegy1', 'kegy2', 'kegy3', 'keps1', 'keps2', 'keec1', 'leec1'],
  Geography: ['lebo1', 'kegy3', 'keps1', 'keps2', 'lehs1', 'lehs2', 'lehs3', 'keec1', 'leec1'],
  'Indian Economy': ['lebo1', 'kegy1', 'kegy2', 'kegy3', 'lehs1', 'lehs2', 'lehs3', 'keps2'],
  'Environment & Ecology': ['lehs1', 'lehs2', 'lehs3', 'kegy3', 'keps2', 'keec1', 'leec1'],
  'Science, IR & Ethics': ['lehs1', 'lehs2', 'lehs3', 'kegy1', 'kegy3'],
};

const TEXTBOOK_PATTERNS = {
  'Indian Polity': /(laxmikanth|constitution|democratic politics|political theory|social and political life|2nd arc|arc|india code|basu|legislative|election commission|parliament|panchayati|supreme court|sarkaria|punchhi|law commission|bar council|subhash kashyap|granville austin)/i,
  'History & Culture': /(our pasts|themes in indian history|spectrum|bipan chandra|r\.?s\.?\s*sharma|satish chandra|nitin singhania|indian art|art\s*&\s*culture|fine arts|ccrt|asi|tamil nadu|ancient|medieval|modern india|history|freedom|heritage|plassey|upinder singh|norman lowe|ram ahuja|basham)/i,
  Geography: /(g\.?c\.?\s*leong|certificate physical|majid husain|khullar|physical geography|india:\s*physical|human geography|india:\s*people|contemporary india|earth our habitat|resources and development|geography|imd|cwc|gsi|isro|bhuvan|atlas|cgwb|ocean|semiconductor.*geo)/i,
  'Indian Economy': /(ramesh singh|vivek singh|economic development|macroeconomics|microeconomics|economic survey|union budget|rbi|niti aayog|gst|santhosh|indian economy|economy|social science.*economics|understanding economic|uma kapila|economic|finance|fiscal|monetary|sebi|nabard|budget)/i,
  'Environment & Ecology': /(shankar ias|pmf ias|biology|ecology|biodiversity|environment|moefcc|iucn|ramsar|wildlife|forest|climate|unfccc|cbd|cites|wii|cpcb|ndma|national park|biosphere|disaster)/i,
  'Science, IR & Ethics': /(science|isro|drdo|dst|dbt|meity|icmr|bio|physics|chem|technology|lexicon|subba rao|2nd arc|ethics|integrity|mea|foreign policy|rajiv sikri|challenge and strategy|pax indica|external affairs|global politics|contemporary world politics|politics in india.*ir|indian society|csat|r\.?s\.?\s*aggarwal|arun sharma|m\.?\s*tyra|upsc.*csat|aptitude|comprehension|mathematics|quantitative|reasoning|internal security|ashok kumar|police|border|diplomacy|sandel|justice|political theory|cert-in|upsc mains)/i,
};

const CROSS_SUBJECT_BOOK_REDFLAGS = {
  'Indian Polity': /\b(m\.?\s*laxmikanth|indian constitution at work|democratic politics)\b/i,
  'History & Culture': /\b(our pasts|themes in indian history|spectrum|bipan chandra|r\.?s\.?\s*sharma|satish chandra|nitin singhania|indian art|fine arts)\b/i,
  Geography: /\b(g\.?c\.?\s*leong|majid husain|khullar|fundamentals of physical geography|human geography)\b/i,
  'Indian Economy': /\b(ramesh singh|vivek singh|indian economic development|introductory macroeconomics|union budget)\b/i,
  'Environment & Ecology': /\b(shankar ias|pmf ias|ramsar|biodiversity hotspot|environment compendium)\b/i,
  'Science, IR & Ethics': /\b(lexicon|subba rao|rajiv sikri|challenge and strategy|r\.?s\.?\s*aggarwal|cert-in)\b/i,
};

const STOPWORDS = new Set([
  'that', 'this', 'with', 'from', 'into', 'under', 'over', 'between', 'across', 'through',
  'about', 'their', 'they', 'them', 'when', 'where', 'which', 'what', 'while', 'were',
  'have', 'has', 'had', 'been', 'being', 'will', 'would', 'could', 'should', 'must',
  'only', 'also', 'more', 'most', 'very', 'such', 'some', 'many', 'each', 'both',
  'india', 'indian', 'upsc', 'prelims', 'mains', 'chapter', 'unit', 'tier', 'gold',
  'platinum', 'diamond', 'heroic', 'level', 'part', 'pages', 'study', 'exam', 'core',
  'notes', 'ncert', 'class', 'system', 'power', 'powers', 'state', 'states', 'national',
]);

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w)),
  );
}

async function main() {
  const mod = await loadRuntimeCurriculum();
  const {
    DAY_CURRICULUM,
    ALL_TIER_UNITS,
    MASTER_LEVEL_SPECS,
    getLevelExamSpec,
    buildMasterRankQuestions,
    sanitizeHttpsUrl,
    sanitizeYouTubeEmbedUrl,
  } = mod;

  const issues = [];
  const addIssue = (scope, category, severity, targetId, message) => {
    issues.push({ scope, category, severity, targetId, message });
  };

  const videoSubjectsMap = new Map();
  const videoUnitsMap = new Map();
  const summaryMap = new Map();
  const analogyMap = new Map();
  const detailedParaMap = new Map();

  let totalSectionsChecked = 0;

  for (const unit of ALL_TIER_UNITS) {
    const id = unit.unitId;

    // 1. Subject & GS alignment
    const allowedGs = ALLOWED_GS_BY_SUBJECT[unit.subject];
    if (!allowedGs || !allowedGs.has(unit.gsPaper)) {
      addIssue(id, 'subject_gs_mismatch', 'HIGH', id, `Subject "${unit.subject}" paired with unexpected GS Paper "${unit.gsPaper}".`);
    }
    if (!unit.topicFocus || unit.topicFocus.trim().length < 8) {
      addIssue(id, 'missing_topic', 'HIGH', id, `Missing or too short topicFocus.`);
    }

    // 2. Textbook & official reference URL
    if (!unit.freeBookChapter || unit.freeBookChapter.trim().length < 6) {
      addIssue(id, 'missing_textbook', 'HIGH', id, `Missing freeBookChapter.`);
    } else {
      const tbPat = TEXTBOOK_PATTERNS[unit.subject];
      if (tbPat && !tbPat.test(unit.freeBookChapter)) {
        addIssue(id, 'textbook_subject_mismatch', 'HIGH', id, `Textbook "${unit.freeBookChapter}" does not match expected textbook patterns for "${unit.subject}".`);
      }
      for (const [otherSubj, pat] of Object.entries(CROSS_SUBJECT_BOOK_REDFLAGS)) {
        if (otherSubj === unit.subject) continue;
        if (pat.test(unit.freeBookChapter)) {
          addIssue(id, 'textbook_cross_subject_collision', 'HIGH', id, `Textbook "${unit.freeBookChapter}" under "${unit.subject}" matches "${otherSubj}" canonical textbook.`);
        }
      }
    }

    const safeBookUrl = sanitizeHttpsUrl(unit.freeSourceUrl);
    if (!safeBookUrl) {
      addIssue(id, 'invalid_book_url', 'CRITICAL', id, `Invalid or missing HTTPS freeSourceUrl: "${unit.freeSourceUrl}"`);
    } else {
      const forbiddenNcert = KNOWN_BOOK_URL_FORBIDDEN_NCERT[unit.subject] || [];
      for (const badCode of forbiddenNcert) {
        if (safeBookUrl.toLowerCase().includes(`${badCode}=`)) {
          addIssue(id, 'book_url_subject_mismatch', 'HIGH', id, `NCERT URL "${safeBookUrl}" uses book code "${badCode}" which mismatches subject "${unit.subject}".`);
        }
      }
      if (safeBookUrl.includes('kegy2=1-7')) {
        addIssue(id, 'book_url_chapter_count_mismatch', 'HIGH', id, `kegy2 (Fundamentals of Physical Geography, 14 chapters) should not cap at 1-7.`);
      }
      if (safeBookUrl.includes('lebo1') && unit.subject !== 'Environment & Ecology' && unit.subject !== 'Science, IR & Ethics') {
        addIssue(id, 'book_url_biology_mismatch', 'CRITICAL', id, `NCERT Biology URL "${safeBookUrl}" assigned to "${unit.subject}".`);
      }
    }

    // 3. Total reading material (micro-pages, subheadings, detailedStudyNote)
    if (![5, 6, 7].includes(unit.pageCount)) {
      addIssue(id, 'invalid_page_count', 'MEDIUM', id, `pageCount=${unit.pageCount} outside 5–7 range.`);
    }
    if (!unit.subheadings || unit.subheadings.length < 2 || unit.subheadings.some((s) => !s || s.trim().length < 5)) {
      addIssue(id, 'missing_subheadings', 'HIGH', id, `Missing or insufficient subheadings.`);
    }
    const sn = unit.shortNotes;
    if (!sn) {
      addIssue(id, 'missing_shortnotes', 'CRITICAL', id, `shortNotes object missing completely.`);
    } else {
      const summary = (sn.plainEnglishSummary || '').trim();
      if (summary.length < 100 || PLACEHOLDER_RE.test(summary)) {
        addIssue(id, 'weak_or_placeholder_summary', 'HIGH', id, `plainEnglishSummary missing, placeholder, or too short (${summary.length} chars).`);
      }
      const normSum = summary.toLowerCase();
      if (summaryMap.has(normSum)) {
        addIssue(id, 'duplicate_summary', 'HIGH', id, `plainEnglishSummary duplicates ${summaryMap.get(normSum)}.`);
      } else {
        summaryMap.set(normSum, id);
      }

      const analogy = (sn.everydayAnalogy || '').trim();
      if (analogy.length < 40 || PLACEHOLDER_RE.test(analogy)) {
        addIssue(id, 'weak_analogy', 'MEDIUM', id, `everydayAnalogy missing or too short.`);
      }
      const normAna = analogy.toLowerCase();
      if (analogyMap.has(normAna)) {
        addIssue(id, 'duplicate_analogy', 'HIGH', id, `everydayAnalogy duplicates ${analogyMap.get(normAna)}.`);
      } else {
        analogyMap.set(normAna, id);
      }

      if (!Array.isArray(sn.crispRevisionBullets) || sn.crispRevisionBullets.length < 4) {
        addIssue(id, 'insufficient_bullets', 'HIGH', id, `crispRevisionBullets has ${sn.crispRevisionBullets?.length ?? 0} bullets (need >= 4).`);
      } else {
        for (const b of sn.crispRevisionBullets) {
          if (!b || b.trim().length < 20 || PLACEHOLDER_RE.test(b)) {
            addIssue(id, 'weak_bullet', 'MEDIUM', id, `Bullet is empty/placeholder/too short: "${b}"`);
          }
        }
      }

      if (!sn.prelimsTrapNote || sn.prelimsTrapNote.trim().length < 30 || PLACEHOLDER_RE.test(sn.prelimsTrapNote)) {
        addIssue(id, 'weak_prelims_trap', 'MEDIUM', id, `prelimsTrapNote missing or too short.`);
      }
      if (!Array.isArray(sn.keyTermsGlossary) || sn.keyTermsGlossary.length < 3) {
        addIssue(id, 'insufficient_glossary', 'MEDIUM', id, `keyTermsGlossary has ${sn.keyTermsGlossary?.length ?? 0} entries (need >= 3).`);
      }

      const dsn = sn.detailedStudyNote;
      if (!dsn || !Array.isArray(dsn.overviewParagraphs) || dsn.overviewParagraphs.length < 3) {
        addIssue(id, 'missing_detailed_reading', 'HIGH', id, `detailedStudyNote.overviewParagraphs missing or < 3 paragraphs.`);
      } else {
        const joinedPara = dsn.overviewParagraphs.join(' ').trim();
        if (joinedPara.length < 400 || PLACEHOLDER_RE.test(joinedPara)) {
          addIssue(id, 'thin_detailed_reading', 'HIGH', id, `detailedStudyNote too thin (${joinedPara.length} chars) or contains placeholder.`);
        }
        if (dsn.overviewParagraphs[0].trim() === summary) {
          addIssue(id, 'duplicate_summary_in_detailed_reading', 'MEDIUM', id, `detailedStudyNote.overviewParagraphs[0] duplicates plainEnglishSummary verbatim.`);
        }
        if (dsn.overviewParagraphs.some((p) => p.includes('systematically unpacks'))) {
          addIssue(id, 'templated_detailed_reading', 'MEDIUM', id, `detailedStudyNote still uses legacy generic template phrasing.`);
        }
        const normFull = joinedPara.toLowerCase();
        if (detailedParaMap.has(normFull)) {
          addIssue(id, 'duplicate_detailed_reading', 'HIGH', id, `detailedStudyNote duplicates ${detailedParaMap.get(normFull)}.`);
        } else {
          detailedParaMap.set(normFull, id);
        }
      }

      const topicTokens = tokenize(`${unit.topicFocus} ${(unit.subheadings || []).join(' ')}`);
      const notesCorpus = `${summary} ${(sn.crispRevisionBullets || []).join(' ')} ${sn.prelimsTrapNote} ${(sn.keyTermsGlossary || []).map((g) => `${g.term} ${g.meaning}`).join(' ')}`.toLowerCase();
      let overlap = 0;
      for (const tok of topicTokens) {
        if (notesCorpus.includes(tok)) overlap++;
      }
      if (topicTokens.size >= 2 && overlap === 0) {
        addIssue(id, 'topic_notes_zero_overlap', 'HIGH', id, `Zero token overlap between topicFocus/subheadings and shortNotes.`);
      }
    }

    // 6. Lecture Video validation
    if (!YOUTUBE_ID_RE.test(unit.youtubeVideoId || '')) {
      addIssue(id, 'invalid_youtube_id', 'CRITICAL', id, `Invalid 11-char youtubeVideoId: "${unit.youtubeVideoId}"`);
    } else {
      if (!videoSubjectsMap.has(unit.youtubeVideoId)) videoSubjectsMap.set(unit.youtubeVideoId, new Set());
      videoSubjectsMap.get(unit.youtubeVideoId).add(unit.subject);
      if (!videoUnitsMap.has(unit.youtubeVideoId)) videoUnitsMap.set(unit.youtubeVideoId, []);
      videoUnitsMap.get(unit.youtubeVideoId).push(`${id} (${unit.subject}: ${unit.youtubeTitle})`);
    }
    if (!unit.youtubeTitle || unit.youtubeTitle.trim().length < 6) {
      addIssue(id, 'missing_youtube_title', 'HIGH', id, `Missing youtubeTitle.`);
    }
    if (!sanitizeHttpsUrl(unit.youtubeUrl) || !unit.youtubeUrl.includes(unit.youtubeVideoId)) {
      addIssue(id, 'invalid_youtube_url', 'HIGH', id, `youtubeUrl invalid or does not match youtubeVideoId.`);
    }
    if (!sanitizeYouTubeEmbedUrl(unit.youtubeEmbedUrl) || !unit.youtubeEmbedUrl.includes(unit.youtubeVideoId)) {
      addIssue(id, 'invalid_youtube_nocookie_embed', 'CRITICAL', id, `youtubeEmbedUrl failed sanitizeYouTubeEmbedUrl (must be https://www.youtube-nocookie.com/embed/...): "${unit.youtubeEmbedUrl}"`);
    }
  }

  for (const [vid, subjSet] of videoSubjectsMap.entries()) {
    if (subjSet.size > 1) {
      addIssue(
        `video:${vid}`,
        'video_id_cross_subject_reuse',
        'HIGH',
        vid,
        `YouTube ID "${vid}" reused across multiple subjects [${Array.from(subjSet).join(', ')}]: ${videoUnitsMap.get(vid).slice(0, 6).join(' | ')}`,
      );
    }
  }

  // Audit all 730 Daily Levels
  if (DAY_CURRICULUM.length !== 730) {
    addIssue('DAY_CURRICULUM', 'wrong_level_count', 'CRITICAL', '730', `Expected 730 days, found ${DAY_CURRICULUM.length}.`);
  }

  for (const dayRecord of DAY_CURRICULUM) {
    const dayId = `Day-${dayRecord.day}`;
    const units = dayRecord.rotationSubjects || [];
    if (units.length !== 3) {
      addIssue(dayId, 'wrong_unit_count', 'CRITICAL', dayId, `Expected 3 units, found ${units.length}.`);
      continue;
    }

    totalSectionsChecked += units.length;

    const expectedSubjects =
      dayRecord.day % 2 === 1
        ? ['Indian Polity', 'History & Culture', 'Geography']
        : ['Indian Economy', 'Environment & Ecology', 'Science, IR & Ethics'];

    units.forEach((u, idx) => {
      if (u.subject !== expectedSubjects[idx]) {
        addIssue(dayId, 'day_subject_rotation_mismatch', 'HIGH', `${dayId}:${u.unitId}`, `Expected "${expectedSubjects[idx]}" at slot ${idx}, found "${u.subject}".`);
      }
      const expectedTier =
        dayRecord.day <= 180
          ? 'gold'
          : dayRecord.day <= 420
            ? 'platinum'
            : dayRecord.day <= 570
              ? 'diamond'
              : 'heroic';
      if (u.tier !== expectedTier) {
        addIssue(dayId, 'day_tier_mismatch', 'CRITICAL', `${dayId}:${u.unitId}`, `Day ${dayRecord.day} expects tier "${expectedTier}", found "${u.tier}".`);
      }
    });

    const anchor = units.find((u) => u.unitId === dayRecord.anchorUnitId);
    if (!anchor) {
      addIssue(dayId, 'missing_anchor_unit', 'CRITICAL', dayId, `anchorUnitId "${dayRecord.anchorUnitId}" not found in rotationSubjects.`);
    } else {
      if (dayRecord.gsPaper !== anchor.gsPaper) {
        addIssue(dayId, 'day_gs_mismatch', 'HIGH', dayId, `Day gsPaper "${dayRecord.gsPaper}" != anchor gsPaper "${anchor.gsPaper}".`);
      }
      if (!dayRecord.topicTitle.includes(anchor.topicFocus)) {
        addIssue(dayId, 'day_headline_mismatch', 'HIGH', dayId, `Day topicTitle "${dayRecord.topicTitle}" does not contain anchor topicFocus "${anchor.topicFocus}".`);
      }
      if (dayRecord.slots.visualVideoAndMap30m.youtubeVideoId !== anchor.youtubeVideoId) {
        addIssue(dayId, 'day_slot_video_mismatch', 'HIGH', dayId, `Day slot video ID mismatches anchor unit.`);
      }
      if (!sanitizeYouTubeEmbedUrl(dayRecord.slots.visualVideoAndMap30m.youtubeEmbedUrl)) {
        addIssue(dayId, 'day_slot_invalid_nocookie_embed', 'CRITICAL', dayId, `Day slot youtubeEmbedUrl failed sanitizeYouTubeEmbedUrl.`);
      }
      if (dayRecord.slots.staticBook90m.freeSourceUrl !== anchor.freeSourceUrl) {
        addIssue(dayId, 'day_slot_bookurl_mismatch', 'HIGH', dayId, `Day slot book URL mismatches anchor unit.`);
      }
    }

    const examSpec = getLevelExamSpec(dayRecord.day, null);
    if (!Array.isArray(dayRecord.quizQuestions) || dayRecord.quizQuestions.length < 30) {
      addIssue(dayId, 'insufficient_quiz_questions', 'CRITICAL', dayId, `Expected >= 30 quizQuestions, found ${dayRecord.quizQuestions?.length ?? 0}.`);
    }
    if (!examSpec || !examSpec.questionCount) {
      addIssue(dayId, 'missing_exam_spec', 'CRITICAL', dayId, `Missing getLevelExamSpec.`);
    }
  }

  // Audit all 5 Master Levels
  if (!Array.isArray(MASTER_LEVEL_SPECS) || MASTER_LEVEL_SPECS.length !== 5) {
    addIssue('MASTER', 'wrong_master_count', 'CRITICAL', 'MASTER', `Expected 5 Master levels, found ${MASTER_LEVEL_SPECS?.length ?? 0}.`);
  } else {
    for (const mSpec of MASTER_LEVEL_SPECS) {
      const mId = `Master-${mSpec.masterLevel}`;
      const examSpec = getLevelExamSpec(730, mSpec.masterLevel);
      const questions = buildMasterRankQuestions(mSpec.masterLevel);
      if (!examSpec || examSpec.questionCount !== mSpec.questionCount) {
        addIssue(mId, 'master_spec_mismatch', 'HIGH', mId, `Exam spec mismatch on ${mId}.`);
      }
      if (!Array.isArray(questions) || questions.length !== mSpec.questionCount) {
        addIssue(mId, 'master_question_count', 'CRITICAL', mId, `Expected ${mSpec.questionCount} questions for ${mId}, found ${questions?.length ?? 0}.`);
      } else {
        for (const q of questions) {
          if (!q.question || !Array.isArray(q.options) || q.options.length !== 4 || q.correctIndex < 0 || q.correctIndex > 3 || !q.explanation) {
            addIssue(mId, 'master_invalid_question', 'HIGH', `${mId}:${q.id}`, `Malformed Master question.`);
          }
        }
      }
    }
  }

  const byCategory = {};
  for (const iss of issues) {
    byCategory[iss.category] = (byCategory[iss.category] || 0) + 1;
  }

  const summary = {
    totalLevelsChecked: DAY_CURRICULUM.length,
    masterLevelsChecked: MASTER_LEVEL_SPECS.length,
    totalCanonicalUnits: ALL_TIER_UNITS.length,
    totalSectionsCheckedAcross730Days: totalSectionsChecked,
    totalIssues: issues.length,
    countsByCategory: byCategory,
    issues,
  };

  console.log(JSON.stringify(summary, null, 2));

  try {
    await fs.unlink(TEMP_OUT);
  } catch {
    // ignore cleanup error
  }

  if (issues.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Audit script crashed:', err);
  process.exit(1);
});
