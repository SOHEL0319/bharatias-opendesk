import { LibraryBookEntry } from '../data/libraryBooks';
import type { LibraryBookThreeTierPackage } from '../data/libraryCorePillars';
import type { OfficerCaseStudy } from '../data/levelCaseStudies';
import { AcademyUnitEnrichment, RotationSubjectUnit } from '../types/curriculum';
import { buildDeepUpscNotes } from './deepUpscNotes';
import { getCachedAcademyEnrichment } from './academyEnrichmentLoader';

export type NotesExportTab = 'full-textbook' | 'detailed-notes' | 'short-notes';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'notes';
}

export function triggerHtmlDownload(filename: string, htmlContent: string): void {
  const blob = new Blob(['\uFEFF', htmlContent], { type: 'text/html;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

const SHARED_NOTE_STYLES = `
  body { font-family: Georgia, 'Times New Roman', serif; color: #0f172a; background: #faf9f6; max-width: 820px; margin: 24px auto; padding: 20px; line-height: 1.65; }
  .sheet { background: #ffffff; border: 1px solid #cbd5e1; border-top: 5px solid #0f172a; border-radius: 12px; padding: 24px; }
  .mrs-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; background: #0f172a; color: #ffffff; padding: 12px 16px; border-radius: 8px; border-bottom: 3px solid #b45309; margin-bottom: 16px; font-family: system-ui, -apple-system, sans-serif; }
  .mrs-brand { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #fcd34d; }
  .mrs-sub { font-size: 11px; color: #e2e8f0; font-weight: 600; }
  .meta { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #b45309; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
  h1 { font-size: 22px; margin: 8px 0 6px; color: #0f172a; }
  .chapter { font-size: 14px; color: #334155; margin-bottom: 18px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; }
  .box { border: 1px solid #e2e8f0; border-left: 4px solid #b45309; background: #faf9f6; padding: 12px 14px; margin: 14px 0; border-radius: 8px; }
  h2 { font-size: 13px; font-family: system-ui, -apple-system, sans-serif; text-transform: uppercase; letter-spacing: 0.06em; color: #0f172a; margin: 18px 0 8px; }
  ul { margin: 8px 0; padding-left: 20px; }
  li { margin-bottom: 6px; font-size: 14px; }
  p { font-size: 15px; margin: 8px 0; }
  .gloss { font-size: 14px; margin-bottom: 6px; }
  .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-family: system-ui, -apple-system, sans-serif; font-size: 11px; color: #64748b; }
`;

export function buildLevelUnitNotesHtml(
  levelNum: number,
  unit: RotationSubjectUnit,
  activeTab: NotesExportTab = 'full-textbook',
  enrichmentOverride?: AcademyUnitEnrichment,
): { filename: string; html: string } {
  const enrichment = enrichmentOverride ?? getCachedAcademyEnrichment(unit.unitId);
  const deep = buildDeepUpscNotes(unit, enrichment);
  const { fullTextbook, detailedNotes, shortNotes } = deep.academyThreeTiers;
  const paddedLevel = String(levelNum).padStart(3, '0');
  const tabLabel =
    activeTab === 'short-notes'
      ? 'Short-Notes'
      : activeTab === 'detailed-notes'
        ? 'Detailed-Notes'
        : 'Full-Textbook';
  const filename = `Level-${paddedLevel}-${slugify(unit.subject)}-${tabLabel}.html`;

  const subheadingsMarkup =
    unit.subheadings.length > 0
      ? `<h2>Subheading Revision Checklist (${unit.minutesAllocated} Min Target)</h2><ul>${unit.subheadings
          .map((sub) => `<li>[ ] ${escapeHtml(sub)}</li>`)
          .join('')}</ul>`
      : '';

  const comparisonTableMarkup = `
    <h2>Comparison Matrix — ${escapeHtml(fullTextbook.comparisonTable.caption)}</h2>
    <table style="width:100%; border-collapse:collapse; margin:12px 0; font-size:13px;">
      <thead>
        <tr>${fullTextbook.comparisonTable.columns
          .map((c) => `<th style="background:#090A0E; color:#C9A962; border:1px solid #cbd5e1; padding:8px; text-align:left;">${escapeHtml(c)}</th>`)
          .join('')}</tr>
      </thead>
      <tbody>
        ${fullTextbook.comparisonTable.rows
          .map(
            (row) =>
              `<tr>${row
                .map((cell) => `<td style="border:1px solid #cbd5e1; padding:8px; vertical-align:top;">${escapeHtml(cell)}</td>`)
                .join('')}</tr>`,
          )
          .join('')}
      </tbody>
    </table>`;

  let bodyMarkup = '';

  if (activeTab === 'short-notes') {
    bodyMarkup = `
      <h2><span class="sec-tag">1-MIN</span>High-Yield Key Takeaways</h2>
      <ul>${shortNotes.keyTakeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      <h2>Must-Remember Facts / Articles / Terms</h2>
      <ul>${shortNotes.mustRememberFacts.map((f) => `<li><strong>${escapeHtml(f)}</strong></li>`).join('')}</ul>
      <div class="box" style="background:#090A0E; color:#F5F2EB; border-left-color:#C9A962;">
        <strong style="color:#C9A962;">1-Line Memory Hook:</strong> ${escapeHtml(shortNotes.memoryHook)}
      </div>
      <div class="box">
        <strong>Instant Self-Check:</strong> ${escapeHtml(shortNotes.quickSelfCheck.question)}
        <ol type="A">${shortNotes.quickSelfCheck.options.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ol>
        <p><strong>Answer:</strong> ${String.fromCharCode(65 + shortNotes.quickSelfCheck.correctIndex)} — ${escapeHtml(shortNotes.quickSelfCheck.explanation)}</p>
      </div>`;
  } else if (activeTab === 'detailed-notes') {
    const detailedGroups: Array<[string, string[]]> = [
      ['01 · Definitions & Conceptual Scope', detailedNotes.definitions],
      ['02 · Causes, Historical & Institutional Drivers', detailedNotes.causesOrDrivers],
      ['03 · Core Features & Mechanics', detailedNotes.coreFeatures],
      ['04 · Significance for India & Governance', detailedNotes.significance],
      ['05 · Key Challenges & Limitations', detailedNotes.challenges],
      ['06 · Reforms & Way Forward', detailedNotes.reformsAndWayForward],
      ['07 · Key Facts, Articles, Acts & Dates', detailedNotes.keyFactsArticlesDates],
    ];
    bodyMarkup = `
      ${subheadingsMarkup}
      ${detailedGroups
        .map(
          ([title, items]) =>
            `<h2>${escapeHtml(title)}</h2><ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`,
        )
        .join('')}
      <div class="box" style="border-left-color:#be123c; background:#fff1f2;">
        <strong>Prelims Trap Alert:</strong> ${escapeHtml(fullTextbook.prelimsTrapAlerts.primaryTrap)}
      </div>`;
  } else {
    const breakdownMarkup = fullTextbook.structuredSubTopics
      .map(
        (sub, sIdx) => `
        <div class="box" style="border-left-color:#0f172a; background:#ffffff;">
          <p style="margin-top:0;"><strong>${sIdx + 1}. ${escapeHtml(sub.heading)}</strong></p>
          <p>${escapeHtml(sub.overview)}</p>
          <ul>${sub.keyPoints
            .map((kp) => `<li><strong>${escapeHtml(kp.lead)}:</strong> ${escapeHtml(kp.detail)}</li>`)
            .join('')}</ul>
        </div>`,
      )
      .join('');

    const examplesMarkup = fullTextbook.realWorldExamples
      .map(
        (ex) => `
        <div class="box" style="border-left-color:#0d9488; background:#f0fdfa;">
          <div style="font-size:10px; font-weight:800; text-transform:uppercase; color:#0f766e;">${escapeHtml(ex.contextTag)}</div>
          <p style="margin:4px 0;"><strong>${escapeHtml(ex.title)}</strong></p>
          <p style="margin:4px 0;">${escapeHtml(ex.narrative)}</p>
          <p style="margin:4px 0; font-size:13px;"><em>Exam Takeaway: ${escapeHtml(ex.takeaway)}</em></p>
        </div>`,
      )
      .join('');

    bodyMarkup = `
      ${subheadingsMarkup}
      <h2><span class="sec-tag">01</span>Core Concept &amp; Context</h2>
      <p>${escapeHtml(fullTextbook.coreConceptAndContext.definition)}</p>
      <p><strong>Origin &amp; Context:</strong> ${escapeHtml(fullTextbook.coreConceptAndContext.background)}</p>
      <div class="box" style="border-left-color:#059669;"><strong>Why UPSC Asks This:</strong> ${escapeHtml(fullTextbook.coreConceptAndContext.whyItMatters)}</div>
      <div class="box"><strong>Mental Model Analogy:</strong> ${escapeHtml(fullTextbook.coreConceptAndContext.analogy)}</div>

      <h2><span class="sec-tag">02</span>Structured Sub-Topics</h2>
      ${breakdownMarkup}

      ${comparisonTableMarkup}

      <h2><span class="sec-tag">03</span>Real-World Examples &amp; Case Studies</h2>
      ${examplesMarkup}

      <h2><span class="sec-tag">04</span>Prelims Trap Alert</h2>
      <div class="box" style="border-left-color:#be123c; background:#fff1f2;">
        <strong>#1 UPSC Prelims Trap:</strong> ${escapeHtml(fullTextbook.prelimsTrapAlerts.primaryTrap)}
      </div>

      <h2><span class="sec-tag">05</span>Mains Angle (${escapeHtml(fullTextbook.mainsAngle.paperTag)} · ${escapeHtml(fullTextbook.mainsAngle.marksLabel)})</h2>
      <div class="box" style="background:#090A0E; color:#F5F2EB; border-left-color:#C9A962;">
        <p><strong style="color:#C9A962;">Prompt:</strong> ${escapeHtml(fullTextbook.mainsAngle.questionPrompt)}</p>
        <p><strong>Intro Hook:</strong> ${escapeHtml(fullTextbook.mainsAngle.introHook)}</p>
        <ul>${fullTextbook.mainsAngle.bodyDimensions.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
        <p><strong style="color:#6ee7b7;">Way Forward:</strong> ${escapeHtml(fullTextbook.mainsAngle.wayForward)}</p>
      </div>`;
  }

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BharatIAS OpenDesk — Level ${levelNum} ${escapeHtml(unit.subject)} (${escapeHtml(tabLabel)})</title>
  <style>
    ${SHARED_NOTE_STYLES}
    .sec-tag { display:inline-block; background:#090A0E; color:#C9A962; padding:2px 7px; border-radius:4px; font-size:10px; font-weight:800; margin-right:6px; font-family:ui-monospace, monospace; }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="mrs-header">
      <span class="mrs-brand">M.R.S. — MINDS REIMAGINING SOCIETY</span>
      <span class="mrs-sub">BharatIAS OpenDesk • ${escapeHtml(tabLabel.replace('-', ' '))} Study Sheet</span>
    </div>
    <div class="meta">Level ${levelNum} • ${escapeHtml(unit.gsPaper)} • ${escapeHtml(unit.subject)} (${escapeHtml(unit.pageRange)})</div>
    <h1>${escapeHtml(unit.topicFocus)}</h1>
    <div class="chapter">Assigned Reference: <strong>${escapeHtml(unit.freeBookChapter)}</strong> (${escapeHtml(unit.chapterProgressNote)})</div>
    ${bodyMarkup}
    <div class="footer">M.R.S. — MINDS REIMAGINING SOCIETY • BharatIAS OpenDesk (${escapeHtml(tabLabel)} Export)</div>
  </article>
</body>
</html>`;

  return { filename, html };
}

export function buildLibraryBookNotesHtml(
  book: LibraryBookEntry,
  activeTab: NotesExportTab = 'full-textbook',
  pillarPack?: LibraryBookThreeTierPackage,
): {
  filename: string;
  html: string;
} {
  const tabSlug =
    activeTab === 'short-notes'
      ? 'Short-Notes'
      : activeTab === 'detailed-notes'
        ? 'Detailed-Notes'
        : 'Full-Textbook';
  const filename = `BharatIAS-${slugify(book.gsPaper)}-${slugify(book.id)}-${tabSlug}.html`;
  let chapterMarkup = '';

  if (pillarPack) {
    if (activeTab === 'short-notes') {
      chapterMarkup = `
        <h2>1-Minute High-Yield Takeaways</h2>
        <ul>${pillarPack.shortNotes.keyTakeaways.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>
        <h2>Must-Remember Articles / Facts</h2>
        <ul>${pillarPack.shortNotes.mustRememberArticlesOrFacts.map((f) => `<li><strong>${escapeHtml(f)}</strong></li>`).join('')}</ul>
        <div class="box" style="background:#090A0E; color:#F5F2EB; border-left-color:#C9A962;">
          <strong style="color:#C9A962;">1-Line Memory Hook:</strong> ${escapeHtml(pillarPack.shortNotes.memoryHook)}
        </div>
        <div class="box">
          <strong>Quick Self-Check:</strong> ${escapeHtml(pillarPack.shortNotes.quickSelfCheck.question)}
          <ol type="A">${pillarPack.shortNotes.quickSelfCheck.options.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ol>
          <p><strong>Answer:</strong> ${String.fromCharCode(65 + pillarPack.shortNotes.quickSelfCheck.correctIndex)} — ${escapeHtml(pillarPack.shortNotes.quickSelfCheck.explanation)}</p>
        </div>`;
    } else if (activeTab === 'detailed-notes') {
      chapterMarkup = `
        <h2>01 · Definitions &amp; Scope</h2>
        <ul>${pillarPack.detailedNotes.definitionsAndScope.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
        <h2>02 · Key Provisions &amp; Mechanisms</h2>
        <ul>${pillarPack.detailedNotes.keyProvisionsAndMechanisms.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
        <h2>03 · Significance &amp; Governance Impact</h2>
        <ul>${pillarPack.detailedNotes.significanceAndImpact.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
        <h2>04 · Challenges &amp; Way Forward</h2>
        <ul>${pillarPack.detailedNotes.challengesAndWayForward.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>`;
    } else {
      chapterMarkup = `
        <h2>Core Conceptual Foundation</h2>
        <p>${escapeHtml(pillarPack.fullTextbook.coreConcept)}</p>
        <h2>Constitutional &amp; Legal Anchors</h2>
        <ul>${pillarPack.fullTextbook.constitutionalOrLegalAnchors.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
        <div class="box" style="border-left-color:#0d9488; background:#f0fdfa;">
          <strong>Real-World Indian Case Study:</strong> ${escapeHtml(pillarPack.fullTextbook.realWorldIndianCase)}
        </div>
        <h2>Structured Core Modules</h2>
        ${pillarPack.fullTextbook.structuredModules
          .map(
            (m, i) => `<div class="box"><strong>${i + 1}. ${escapeHtml(m.heading)}</strong><p>${escapeHtml(m.explanation)}</p><ul>${m.keyPoints.map((kp) => `<li>${escapeHtml(kp)}</li>`).join('')}</ul></div>`,
          )
          .join('')}`;
    }
  } else {
    chapterMarkup =
      activeTab === 'short-notes'
        ? `<h2>1-Minute High-Yield Takeaways (${book.chapters.length} Units)</h2>
           <ul>${book.chapters.map((ch) => `<li><strong>${escapeHtml(ch.title)}:</strong> ${escapeHtml(ch.summary.split('.')[0] ?? ch.summary)}</li>`).join('')}</ul>`
        : activeTab === 'detailed-notes'
          ? `<h2>Detailed Unit-Wise Exam Notes</h2>
             <ul>${book.chapters.map((ch, idx) => `<li><strong>Unit 0${idx + 1} — ${escapeHtml(ch.title)}:</strong> ${escapeHtml(ch.summary)}</li>`).join('')}</ul>`
          : `<h2>Full Chapter Context &amp; Syllabus Notes</h2>
             <div class="box"><strong>Exam Relevance:</strong> ${escapeHtml(book.upscRelevance)}</div>
             <ul>${book.chapters.map((ch, idx) => `<li><strong>Unit 0${idx + 1} — ${escapeHtml(ch.title)}:</strong> ${escapeHtml(ch.summary)}</li>`).join('')}</ul>`;
  }

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BharatIAS Open Library — ${escapeHtml(book.bookTitle)} (${escapeHtml(tabSlug)})</title>
  <style>${SHARED_NOTE_STYLES}</style>
</head>
<body>
  <article class="sheet">
    <div class="mrs-header">
      <span class="mrs-brand">M.R.S. — MINDS REIMAGINING SOCIETY</span>
      <span class="mrs-sub">BharatIAS Open Library • ${escapeHtml(tabSlug.replace('-', ' '))}</span>
    </div>
    <div class="meta">${escapeHtml(book.gsPaper)} • ${escapeHtml(book.subject)} • ${escapeHtml(book.levelRange)}</div>
    <h1>${escapeHtml(book.bookTitle)}</h1>
    <div class="chapter">${escapeHtml(book.editionAndAuthor)}</div>

    <div class="box">
      <strong>UPSC Examination Relevance:</strong> ${escapeHtml(book.upscRelevance)}<br/><br/>
      <strong>Free Official Access:</strong> ${escapeHtml(book.freeAlternative)}
    </div>

    ${chapterMarkup}

    <div class="footer">M.R.S. — MINDS REIMAGINING SOCIETY • 100% Free Open-Access UPSC Curriculum</div>
  </article>
</body>
</html>`;

  return { filename, html };
}

export interface InterviewCoachingReportHtmlInput {
  candidateName: string;
  rollId: string;
  homeState: string;
  optionalSubject: string;
  trackTitle: string;
  overallScore100: number;
  upscScale10: number;
  upscMarks275: number;
  passed: boolean;
  pillars: {
    contentDepth: number;
    pronunciationClarity: number;
    confidenceStructure: number;
    dafAlignment: number;
  };
  avgWpm: number;
  totalWords: number;
  totalFillers: number;
  sessionTimeFormatted: string;
  executiveSummary: string;
  flaggedWords: Array<{
    word: string;
    syllables: string;
    heardAs: string;
    confidencePercent: number;
  }>;
  turnBreakdowns: Array<{
    turnNumber: number;
    questioner: string;
    question: string;
    whatYouSaid: string;
    whatWentWell?: string;
    whatWentWrong: string;
    howToImproveNextTime: string;
    modelAnswer: string;
    wpm: number;
  }>;
}

export function buildInterviewCoachingReportHtml(
  input: InterviewCoachingReportHtmlInput,
): { filename: string; html: string } {
  const filename = `BharatIAS-Interview-Coaching-${slugify(input.trackTitle)}-${slugify(input.candidateName)}.html`;
  const pillarRows: Array<[string, number]> = [
    ['1. Clarity & Delivery', input.pillars.pronunciationClarity],
    ['2. Content Depth', input.pillars.contentDepth],
    ['3. Administrative Maturity', input.pillars.dafAlignment],
    ['4. Communication Pace & Composure', input.pillars.confidenceStructure],
  ];

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>UPSC Interview Coaching Report — ${escapeHtml(input.candidateName)}</title>
  <style>
    ${SHARED_NOTE_STYLES}
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; margin: 14px 0; }
    .metric { background: #faf9f6; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; }
    .metric-label { font-size: 10px; font-family: ui-monospace, monospace; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .metric-val { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 2px; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 800; text-transform: uppercase; }
    .badge-pass { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    .badge-work { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
    .bar-wrap { background: #e2e8f0; height: 8px; border-radius: 999px; overflow: hidden; margin-top: 4px; }
    .bar-fill { background: #b45309; height: 100%; }
    .turn-card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; margin-bottom: 14px; background: #faf9f6; }
    .turn-head { font-family: ui-monospace, monospace; font-size: 11px; font-weight: 800; color: #b45309; text-transform: uppercase; margin-bottom: 6px; }
    .subbox { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-top: 8px; }
    .subbox-warn { background: #fff1f2; border: 1px solid #fecdd3; }
    .subbox-tip { background: #ecfdf5; border: 1px solid #a7f3d0; }
    .subbox-model { background: #fffbeb; border: 1px solid #fcd34d; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    th { background: #0f172a; color: #ffffff; font-family: ui-monospace, monospace; font-size: 11px; text-transform: uppercase; }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="mrs-header">
      <span class="mrs-brand">M.R.S. — MINDS REIMAGINING SOCIETY</span>
      <span class="mrs-sub">BharatIAS OpenDesk • UPSC Personality Test Coaching Dossier</span>
    </div>

    <div class="meta">${escapeHtml(input.trackTitle)} • ${escapeHtml(input.candidateName)} (${escapeHtml(input.rollId)})</div>
    <h1>UPSC Board Coaching &amp; Pronunciation Report</h1>
    <div class="chapter">
      State Cadre: ${escapeHtml(input.homeState || 'India')} • Optional: ${escapeHtml(input.optionalSubject || 'General Studies')} • Duration: ${escapeHtml(input.sessionTimeFormatted)}
      &nbsp;&nbsp;<span class="badge ${input.passed ? 'badge-pass' : 'badge-work'}">${input.passed ? 'Board-Ready (>= 65%)' : 'Needs Targeted Refinement'}</span>
    </div>

    <div class="grid">
      <div class="metric">
        <div class="metric-label">Overall Board Rating</div>
        <div class="metric-val">${input.overallScore100} / 100</div>
      </div>
      <div class="metric">
        <div class="metric-label">10-Point UPSC Scale</div>
        <div class="metric-val">${input.upscScale10.toFixed(1)} / 10</div>
      </div>
      <div class="metric">
        <div class="metric-label">Est. UPSC PT Marks</div>
        <div class="metric-val">${input.upscMarks275} / 275</div>
      </div>
      <div class="metric">
        <div class="metric-label">Speaking Pace &amp; Fillers</div>
        <div class="metric-val">${input.avgWpm} WPM · ${input.totalFillers} Fillers</div>
      </div>
    </div>

    <div class="box">
      <strong>Chairperson Executive Assessment:</strong> ${escapeHtml(input.executiveSummary)}
    </div>

    <h2>4-Pillar UPSC Personality Test Breakdown (100 Marks)</h2>
    ${pillarRows
      .map(
        ([label, score]) => `
      <div style="margin-bottom: 10px;">
        <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
          <span>${escapeHtml(label)}</span>
          <span>${score} / 25</span>
        </div>
        <div class="bar-wrap"><div class="bar-fill" style="width:${Math.min(100, (score / 25) * 100)}%"></div></div>
      </div>`,
      )
      .join('')}

    <h2>Pronunciation &amp; Delivery Clinic (&ldquo;How You Spoke&rdquo;)</h2>
    <p style="font-size:13px;">Words spoken: <strong>${input.totalWords}</strong> · Average pace: <strong>${input.avgWpm} WPM</strong> (ideal UPSC range: 115–145 WPM) · Filler words detected: <strong>${input.totalFillers}</strong></p>
    ${
      input.flaggedWords.length === 0
        ? '<p style="font-size:13px; color:#166534;"><strong>Zero low-confidence pronunciations flagged!</strong> Keep maintaining crisp consonant endings and measured pauses.</p>'
        : `<table>
            <thead>
              <tr><th>Captured Word</th><th>Phonetic Syllables</th><th>Speech Engine Note</th><th>Clarity</th></tr>
            </thead>
            <tbody>
              ${input.flaggedWords
                .map(
                  (fw) => `<tr>
                    <td><strong>${escapeHtml(fw.word)}</strong></td>
                    <td><code>${escapeHtml(fw.syllables)}</code></td>
                    <td>${escapeHtml(fw.heardAs)}</td>
                    <td>${fw.confidencePercent}%</td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>`
    }

    <h2>Turn-by-Turn Mistakes &amp; Top-Scorer Model Answers</h2>
    ${input.turnBreakdowns
      .map(
        (tb) => `
      <div class="turn-card">
        <div class="turn-head">Turn ${tb.turnNumber} · ${escapeHtml(tb.questioner)} · ${tb.wpm} WPM</div>
        <p style="font-weight:700; margin:0 0 8px;">Q: ${escapeHtml(tb.question)}</p>
        <div class="subbox">
          <strong>What You Said:</strong><br/>${escapeHtml(tb.whatYouSaid)}
        </div>
        ${
          tb.whatWentWell
            ? `<div class="subbox subbox-tip">
          <strong>What Went Well:</strong><br/>${escapeHtml(tb.whatWentWell)}
        </div>`
            : ''
        }
        <div class="subbox subbox-warn">
          <strong>What Went Wrong:</strong><br/>${escapeHtml(tb.whatWentWrong)}
        </div>
        <div class="subbox subbox-tip">
          <strong>How to Perform Better Next Time:</strong><br/>${escapeHtml(tb.howToImproveNextTime)}
        </div>
        <div class="subbox subbox-model">
          <strong>Tailored Top-Scorer Model Response:</strong><br/><em>${escapeHtml(tb.modelAnswer)}</em>
        </div>
      </div>`,
      )
      .join('')}

    <div class="footer">M.R.S. — MINDS REIMAGINING SOCIETY • We Don't Follow the Future. We Create It.</div>
  </article>
</body>
</html>`;

  return { filename, html };
}

export function buildCompleteLevelPackHtml(
  levelNum: number,
  units: RotationSubjectUnit[],
  enrichmentsByUnitId?: Record<string, AcademyUnitEnrichment>,
  officerCase?: OfficerCaseStudy | null,
): { filename: string; html: string } {
  const paddedLevel = String(levelNum).padStart(3, '0');
  const filename = `BharatIAS-Level-${paddedLevel}-Complete-Study-Pack.html`;
  const includeOfficerCase = levelNum >= 181 && Boolean(officerCase);

  const tocItems = units
    .map(
      (u, idx) =>
        `<li><a href="#unit-${idx + 1}" style="color:#b45309; font-weight:700; text-decoration:none;">Unit 0${idx + 1}: ${escapeHtml(u.subject)} — ${escapeHtml(u.topicFocus)}</a></li>`,
    )
    .join('');

  const tocCaseItem = includeOfficerCase && officerCase
    ? `<li><a href="#officer-case" style="color:#0f172a; font-weight:700; text-decoration:none;">Officer Case Challenge (Level ${levelNum}): ${escapeHtml(officerCase.title)}</a></li>`
    : '';

  const unitsMarkup = units
    .map((unit, idx) => {
      const enrichment =
        enrichmentsByUnitId?.[unit.unitId] ?? getCachedAcademyEnrichment(unit.unitId);
      const deep = buildDeepUpscNotes(unit, enrichment);
      const { fullTextbook, detailedNotes, shortNotes } = deep.academyThreeTiers;

      const detailedGroups: Array<[string, string[]]> = [
        ['Definitions & Scope', detailedNotes.definitions],
        ['Drivers & Background', detailedNotes.causesOrDrivers],
        ['Core Mechanics & Features', detailedNotes.coreFeatures],
        ['Significance for Governance', detailedNotes.significance],
        ['Challenges & Bottlenecks', detailedNotes.challenges],
        ['Reforms & Way Forward', detailedNotes.reformsAndWayForward],
        ['Key Articles, Acts & Dates', detailedNotes.keyFactsArticlesDates],
      ];

      return `
      <section id="unit-${idx + 1}" class="unit-pack" style="margin-top:26px; padding-top:20px; border-top:2px solid #090A0E; page-break-inside:auto;">
        <div class="meta">UNIT 0${idx + 1} · ${escapeHtml(unit.subject.toUpperCase())} · ${escapeHtml(unit.gsPaper)} · ${escapeHtml(unit.pageRange)}</div>
        <h2 style="font-size:20px; font-family:Georgia, serif; text-transform:none; letter-spacing:0; margin:6px 0 4px;">${escapeHtml(unit.topicFocus)}</h2>
        <p style="font-size:13px; color:#475569; margin-top:0;"><strong>Primary Textbook:</strong> ${escapeHtml(unit.freeBookChapter)} (${unit.minutesAllocated} Min Study Target)</p>

        ${
          unit.subheadings.length > 0
            ? `<h3>Subheading Checklist</h3><ul>${unit.subheadings.map((s) => `<li>[ ] ${escapeHtml(s)}</li>`).join('')}</ul>`
            : ''
        }

        <div class="box" style="border-left-color:#090A0E; background:#f8fafc;">
          <strong style="color:#090A0E;">Core Concept &amp; Big Picture:</strong>
          <p>${escapeHtml(fullTextbook.coreConceptAndContext.definition)}</p>
          <p><strong>Background:</strong> ${escapeHtml(fullTextbook.coreConceptAndContext.background)}</p>
          <p><strong>Why UPSC Asks This:</strong> ${escapeHtml(fullTextbook.coreConceptAndContext.whyItMatters)}</p>
          <p><strong>Mental Model Analogy:</strong> ${escapeHtml(fullTextbook.coreConceptAndContext.analogy)}</p>
        </div>

        <h3>Structured Textbook Breakdown</h3>
        ${fullTextbook.structuredSubTopics
          .map(
            (sub, sIdx) => `
          <div class="box" style="border-left-color:#C9A962; background:#ffffff;">
            <p style="margin-top:0;"><strong>${sIdx + 1}. ${escapeHtml(sub.heading)}</strong></p>
            <p>${escapeHtml(sub.overview)}</p>
            <ul>${sub.keyPoints.map((kp) => `<li><strong>${escapeHtml(kp.lead)}:</strong> ${escapeHtml(kp.detail)}</li>`).join('')}</ul>
          </div>`,
          )
          .join('')}

        <h3>Detailed Revision Matrix</h3>
        ${detailedGroups
          .map(
            ([label, items]) =>
              `<p style="margin:8px 0 4px;"><strong>${escapeHtml(label)}:</strong></p><ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`,
          )
          .join('')}

        <h3>1-Min Short Notes &amp; Memory Hook</h3>
        <ul>${shortNotes.keyTakeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
        <p><strong>Must-Remember Facts:</strong> ${escapeHtml(shortNotes.mustRememberFacts.join(' | '))}</p>
        <div class="box" style="background:#090A0E; color:#F5F2EB; border-left-color:#C9A962;">
          <strong style="color:#C9A962;">Memory Hook:</strong> ${escapeHtml(shortNotes.memoryHook)}
        </div>

        <div class="box" style="border-left-color:#be123c; background:#fff1f2;">
          <strong>Prelims Trap Alert:</strong> ${escapeHtml(fullTextbook.prelimsTrapAlerts.primaryTrap)}
        </div>

        <div class="box" style="border-left-color:#0f766e; background:#f0fdfa;">
          <strong>Mains Angle (${escapeHtml(fullTextbook.mainsAngle.paperTag)} · ${escapeHtml(fullTextbook.mainsAngle.marksLabel)}):</strong> ${escapeHtml(fullTextbook.mainsAngle.questionPrompt)}<br/>
          <strong>Intro Hook:</strong> ${escapeHtml(fullTextbook.mainsAngle.introHook)}<br/>
          <strong>Dimensions:</strong> ${escapeHtml(fullTextbook.mainsAngle.bodyDimensions.join(' · '))}<br/>
          <strong>Way Forward:</strong> ${escapeHtml(fullTextbook.mainsAngle.wayForward)}
        </div>
      </section>`;
    })
    .join('');

  const officerCaseMarkup =
    includeOfficerCase && officerCase
      ? `
      <section id="officer-case" style="margin-top:28px; padding-top:20px; border-top:2px solid #C9A962;">
        <div class="meta">ADMINISTRATIVE FIELD SIMULATION · ${escapeHtml(officerCase.difficulty.toUpperCase())} (${escapeHtml(officerCase.cadreBadge)})</div>
        <h2 style="font-size:20px; font-family:Georgia, serif; text-transform:none; letter-spacing:0; margin:6px 0 6px;">${escapeHtml(officerCase.title)}</h2>
        <p><strong>Role:</strong> ${escapeHtml(officerCase.officerRole)} · <strong>Time Pressure:</strong> ${escapeHtml(officerCase.groundFacts.timePressure)}</p>
        <div class="box" style="background:#090A0E; color:#F5F2EB; border-left-color:#C9A962;">
          <p>${escapeHtml(officerCase.scenario)}</p>
          <p><strong style="color:#C9A962;">Core Dilemma (${escapeHtml(officerCase.coreDilemma.tensionLabel)}):</strong> ${escapeHtml(officerCase.coreDilemma.explanation)}</p>
        </div>
        <h3>Ground Briefing Facts</h3>
        <ul>
          <li><strong>Time Pressure:</strong> ${escapeHtml(officerCase.groundFacts.timePressure)}</li>
          <li><strong>Resource / Capacity:</strong> ${escapeHtml(officerCase.groundFacts.resourceBudget)}</li>
          <li><strong>Affected Population:</strong> ${escapeHtml(officerCase.groundFacts.affectedPopulation)}</li>
          <li><strong>Legal Trigger:</strong> ${escapeHtml(officerCase.groundFacts.legalTrigger)}</li>
        </ul>
        <h3>Course Options &amp; Officer Evaluation</h3>
        <ol type="A">${officerCase.options.map((opt) => `<li><strong>${escapeHtml(opt.label)}</strong> [${escapeHtml(opt.outcomeTag)}${opt.isBest ? ' ★ Optimal' : ''}] — ${escapeHtml(opt.feedback)}</li>`).join('')}</ol>
        <div class="box" style="border-left-color:#059669; background:#ecfdf5;">
          <strong>Best Administrative Course:</strong> ${escapeHtml(officerCase.modelDebrief.bestActionSummary)}<br/>
          <strong>Statutory / Constitutional Basis:</strong> ${escapeHtml(officerCase.modelDebrief.constitutionalLegalBasis)}<br/>
          <strong>How to Solve Stepwise:</strong> ${escapeHtml(officerCase.howToSolve.map((s) => `${s.stepNumber}. ${s.stageTitle}: ${s.officerReasoning}`).join(' | '))}
        </div>
      </section>`
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BharatIAS OpenDesk — Level ${levelNum} Complete Offline Study Pack</title>
  <style>
    ${SHARED_NOTE_STYLES}
    @media print {
      body { background: #ffffff; margin: 0; padding: 10px; }
      .sheet { border: none; padding: 0; }
      .toc a { color: #0f172a !important; }
    }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="mrs-header" style="background:#090A0E; border-bottom:3px solid #C9A962;">
      <div>
        <div class="mrs-brand" style="color:#C9A962;">BHARATIAS OPENDESK • COMPLETE LEVEL PACK</div>
        <div class="mrs-sub">M.R.S. — MINDS REIMAGINING SOCIETY • OFFLINE STUDY BUNDLE</div>
      </div>
      <div class="mrs-sub">LEVEL ${paddedLevel}</div>
    </div>

    <div class="meta">COMPREHENSIVE SELF-CONTAINED REVISION BUNDLE</div>
    <h1>Level ${levelNum} Complete Study Pack (${units.length} Reading Units${includeOfficerCase ? ' + Officer Case' : ''})</h1>
    <p class="chapter">Full Textbook, Structured Breakdown, Detailed Notes, 1-Min Short Notes, Memory Hooks, Prelims Traps &amp; Mains Answer Frameworks packaged for offline study and printing.</p>

    <nav class="box toc" style="border-left-color:#090A0E; background:#f8fafc;">
      <strong>Table of Contents</strong>
      <ol style="margin:8px 0 0; padding-left:20px;">
        ${tocItems}
        ${tocCaseItem}
      </ol>
    </nav>

    ${unitsMarkup}
    ${officerCaseMarkup}

    <div class="footer">M.R.S. — MINDS REIMAGINING SOCIETY • BharatIAS OpenDesk • 100% Free Civil Services Self-Study Workspace</div>
  </article>
</body>
</html>`;

  return { filename, html };
}


