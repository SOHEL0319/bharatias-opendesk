import { LibraryBookEntry } from '../data/libraryBooks';
import { RotationSubjectUnit } from '../types/curriculum';
import { buildDeepUpscNotes } from './deepUpscNotes';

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
): { filename: string; html: string } {
  const deep = buildDeepUpscNotes(unit);
  const paddedLevel = String(levelNum).padStart(3, '0');
  const filename = `Level-${paddedLevel}-${slugify(unit.subject)}-Notes.html`;

  const subheadingsMarkup =
    unit.subheadings.length > 0
      ? `<h2>Subheading Revision Checklist (${unit.minutesAllocated} Min Target)</h2><ul>${unit.subheadings
          .map((sub) => `<li>[ ] ${escapeHtml(sub)}</li>`)
          .join('')}</ul>`
      : '';

  const breakdownMarkup = deep.part03ConceptualBreakdown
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

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BharatIAS OpenDesk — Level ${levelNum} ${escapeHtml(unit.subject)} Deep UPSC Notes</title>
  <style>
    ${SHARED_NOTE_STYLES}
    .sec-tag { display:inline-block; background:#0f172a; color:#fcd34d; padding:2px 7px; border-radius:4px; font-size:10px; font-weight:800; margin-right:6px; font-family:ui-monospace, monospace; }
    .mains-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin:10px 0; }
    .mains-col { border:1px solid #e2e8f0; border-radius:8px; padding:10px 12px; background:#faf9f6; font-size:13px; }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="mrs-header">
      <span class="mrs-brand">M.R.S. — MINDS REIMAGINING SOCIETY</span>
      <span class="mrs-sub">BharatIAS OpenDesk • 8-Part UPSC Study Dossier</span>
    </div>
    <div class="meta">Level ${levelNum} • ${escapeHtml(unit.gsPaper)} • ${escapeHtml(unit.subject)} (${escapeHtml(unit.pageRange)})</div>
    <h1>${escapeHtml(unit.topicFocus)}</h1>
    <div class="chapter">Assigned Reference: <strong>${escapeHtml(unit.freeBookChapter)}</strong> (${escapeHtml(unit.chapterProgressNote)})</div>

    ${subheadingsMarkup}

    <h2><span class="sec-tag">01</span>Big Picture &amp; Core Concept (3-Min Plain English)</h2>
    <p>${escapeHtml(deep.part01BigPicture.summary)}</p>
    <div class="box" style="border-left-color:#059669;"><strong>Why It Matters for UPSC:</strong> ${escapeHtml(deep.part01BigPicture.whyItExists)}</div>

    <h2><span class="sec-tag">02</span>Everyday Analogy</h2>
    <div class="box"><strong>Analogy:</strong> ${escapeHtml(deep.part02Analogy)}</div>

    <h2><span class="sec-tag">03</span>Deep Conceptual Breakdown (Sub-Topic Wise)</h2>
    ${breakdownMarkup}

    <h2><span class="sec-tag">04</span>Constitutional / Statutory / Historical Anchor</h2>
    <ul>${deep.part04ConstitutionalHistoricalAnchors.anchors.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
    <p style="font-size:12px; color:#475569;"><em>Verified Reference: ${escapeHtml(deep.part04ConstitutionalHistoricalAnchors.citation)}</em></p>

    <h2><span class="sec-tag">05</span>Real-World Indian Examples, Data &amp; Case Studies</h2>
    <ul>${deep.part05IndianExamplesAndCases.map((ex) => `<li>${escapeHtml(ex)}</li>`).join('')}</ul>

    <h2><span class="sec-tag">06</span>Mains Analytical Framework (${escapeHtml(deep.part06MainsFramework.practiceQuestion.marksLabel)})</h2>
    <div class="mains-grid">
      <div class="mains-col" style="background:#ecfdf5; border-color:#a7f3d0;">
        <strong>Arguments For / Significance</strong>
        <ul>${deep.part06MainsFramework.argumentsFor.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
      </div>
      <div class="mains-col" style="background:#fff1f2; border-color:#fecdd3;">
        <strong>Key Challenges / Criticisms</strong>
        <ul>${deep.part06MainsFramework.challenges.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
      </div>
      <div class="mains-col" style="background:#eff6ff; border-color:#bfdbfe;">
        <strong>Way Forward / Reforms</strong>
        <ul>${deep.part06MainsFramework.wayForward.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
      </div>
    </div>
    <div class="box">
      <strong>Sample Mains Practice Question (${escapeHtml(deep.part06MainsFramework.practiceQuestion.marksLabel)}):</strong><br/>
      <em>${escapeHtml(deep.part06MainsFramework.practiceQuestion.prompt)}</em><br/><br/>
      <strong>Intro:</strong> ${escapeHtml(deep.part06MainsFramework.practiceQuestion.structureHint.intro)}<br/>
      <strong>Body:</strong> ${escapeHtml(deep.part06MainsFramework.practiceQuestion.structureHint.body)}<br/>
      <strong>Conclusion:</strong> ${escapeHtml(deep.part06MainsFramework.practiceQuestion.structureHint.conclusion)}
    </div>

    <h2><span class="sec-tag">07</span>Prelims High-Yield Pointers &amp; Traps</h2>
    <div class="box" style="border-left-color:#be123c; background:#fff1f2;">
      <strong>#1 UPSC Prelims Trap:</strong> ${escapeHtml(deep.part07PrelimsPointersAndTraps.primaryTrap)}
    </div>
    <ul>${deep.part07PrelimsPointersAndTraps.verificationChecks.map((chk) => `<li>${escapeHtml(chk)}</li>`).join('')}</ul>

    <h2><span class="sec-tag">08</span>Rapid Revision Summary &amp; Glossary</h2>
    <ul>${deep.part08RapidRevision.recallBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
    ${deep.part08RapidRevision.glossary.map((g) => `<div class="gloss"><strong>${escapeHtml(g.term)}:</strong> ${escapeHtml(g.meaning)}</div>`).join('')}

    <div class="footer">M.R.S. — MINDS REIMAGINING SOCIETY • BharatIAS OpenDesk Offline Study Sheet</div>
  </article>
</body>
</html>`;

  return { filename, html };
}

export function buildLibraryBookNotesHtml(book: LibraryBookEntry): {
  filename: string;
  html: string;
} {
  const filename = `BharatIAS-${slugify(book.gsPaper)}-${slugify(book.id)}-Notes.html`;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BharatIAS Open Library — ${escapeHtml(book.bookTitle)}</title>
  <style>${SHARED_NOTE_STYLES}</style>
</head>
<body>
  <article class="sheet">
    <div class="mrs-header">
      <span class="mrs-brand">M.R.S. — MINDS REIMAGINING SOCIETY</span>
      <span class="mrs-sub">BharatIAS Open Library • Offline Chapter Notes</span>
    </div>
    <div class="meta">${escapeHtml(book.gsPaper)} • ${escapeHtml(book.subject)} • ${escapeHtml(book.levelRange)}</div>
    <h1>${escapeHtml(book.bookTitle)}</h1>
    <div class="chapter">${escapeHtml(book.editionAndAuthor)}</div>

    <div class="box">
      <strong>UPSC Examination Relevance:</strong> ${escapeHtml(book.upscRelevance)}<br/><br/>
      <strong>Free Official Access:</strong> ${escapeHtml(book.freeAlternative)}
    </div>

    <h2>Chapter-Wise Revision Checklist &amp; Notes</h2>
    <ul>
      ${book.chapters
        .map(
          (ch, idx) =>
            `<li><strong>Unit 0${idx + 1} — ${escapeHtml(ch.title)}:</strong> ${escapeHtml(ch.summary)}</li>`,
        )
        .join('')}
    </ul>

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
    ['1. Content Depth & Administrative Balance', input.pillars.contentDepth],
    ['2. Pronunciation & Speech Clarity', input.pillars.pronunciationClarity],
    ['3. Confidence, Composure & Structure', input.pillars.confidenceStructure],
    ['4. DAF & Current Affairs Alignment', input.pillars.dafAlignment],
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

