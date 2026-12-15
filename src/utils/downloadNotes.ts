import { LibraryBookEntry } from '../data/libraryBooks';
import { RotationSubjectUnit } from '../types/curriculum';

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
  const sn = unit.shortNotes;
  const paddedLevel = String(levelNum).padStart(3, '0');
  const filename = `Level-${paddedLevel}-${slugify(unit.subject)}-Notes.html`;

  const subheadingsMarkup =
    unit.subheadings.length > 0
      ? `<h2>Subheading Revision Checklist (${unit.minutesAllocated} Min Target)</h2><ul>${unit.subheadings
          .map((sub) => `<li>[ ] ${escapeHtml(sub)}</li>`)
          .join('')}</ul>`
      : '';

  const mainsMarkup =
    sn.mainsDimensions && sn.mainsDimensions.length > 0
      ? `<h2>Mains Analytical Framework &amp; Dimensions</h2><ul>${sn.mainsDimensions
          .map((m) => `<li><strong>${escapeHtml(m.dimension)}:</strong> ${escapeHtml(m.point)}</li>`)
          .join('')}</ul>`
      : `<h2>Mains Analytical Framework</h2><div class="box">Structure a 150-word (10M) or 250-word (15M) response using Constitutional principles, empirical governance anchors from ${escapeHtml(unit.subject)}, and balanced administrative recommendations.</div>`;

  const detailedMarkup = sn.detailedStudyNote
    ? `<h2>Detailed Academic Study Note</h2>${sn.detailedStudyNote.overviewParagraphs
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('')}<div class="box"><strong>Statutory / Empirical Anchors:</strong> ${escapeHtml(
        sn.detailedStudyNote.statutoryOrEmpiricalAnchors.join(' • '),
      )}<br/><em>Primary Reference: ${escapeHtml(sn.detailedStudyNote.authoritativeCitation)}</em></div>`
    : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BharatIAS OpenDesk — Level ${levelNum} ${escapeHtml(unit.subject)} Notes</title>
  <style>${SHARED_NOTE_STYLES}</style>
</head>
<body>
  <article class="sheet">
    <div class="mrs-header">
      <span class="mrs-brand">M.R.S. — MINDS REIMAGINING SOCIETY</span>
      <span class="mrs-sub">BharatIAS OpenDesk • Offline Study Notes</span>
    </div>
    <div class="meta">Level ${levelNum} • ${escapeHtml(unit.gsPaper)} • ${escapeHtml(unit.subject)} (${escapeHtml(unit.pageRange)})</div>
    <h1>${escapeHtml(unit.topicFocus)}</h1>
    <div class="chapter">Assigned Reference: <strong>${escapeHtml(unit.freeBookChapter)}</strong> (${escapeHtml(unit.chapterProgressNote)})</div>

    <h2>Plain-English Summary</h2>
    <p>${escapeHtml(sn.plainEnglishSummary)}</p>

    <div class="box"><strong>Everyday Analogy:</strong> ${escapeHtml(sn.everydayAnalogy)}</div>

    ${subheadingsMarkup}

    <h2>High-Yield Revision Bullets</h2>
    <ul>${sn.crispRevisionBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>

    <div class="box"><strong>#1 UPSC Prelims Trap:</strong> ${escapeHtml(sn.prelimsTrapNote)}</div>

    <h2>Key Terms Glossary</h2>
    ${sn.keyTermsGlossary.map((g) => `<div class="gloss"><strong>${escapeHtml(g.term)}:</strong> ${escapeHtml(g.meaning)}</div>`).join('')}

    ${detailedMarkup}
    ${mainsMarkup}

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
