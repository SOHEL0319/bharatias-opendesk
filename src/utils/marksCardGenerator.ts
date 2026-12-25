import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { getDayCurriculum } from '../data/curriculum730';
import { AppUserState } from '../types/curriculum';
import {
  buildScallopedSealPoints,
  drawCanvasArcText,
  loadPrimaryLogoDataUrl,
  loadPrimaryLogoImage,
  PRIMARY_LOGO_PATH,
} from './certificateGenerator';
import { triggerHtmlDownload } from './downloadNotes';
import { downloadCanvasAsPdf } from './pdfExporter';
import { sanitizeAssetUrl } from './security';

export interface StoredMainsSubmission {
  dayNumber: number;
  evaluation?: {
    marksAwarded?: number;
    maxMarks?: number;
  };
}

export interface MarksLedgerRow {
  subject: string;
  unitsTracked: string;
  attemptsLabel: string;
  prelimsAvgLabel: string;
  mainsAvgLabel: string;
  status: 'QUALIFIED' | 'IN PROGRESS' | 'PENDING';
  isSummary?: boolean;
}

export interface MarksCardTranscriptData {
  aspirantName: string;
  rollId: string;
  rankLabel: string;
  academicCadre: string;
  targetUpscYear: string;
  institutionName: string;
  homeState: string;
  generatedDate: string;
  studyStreakDays: number;
  completedCount: number;
  attemptedCount: number;
  readUnitCount: number;
  overallAccuracyLabel: string;
  mainsAvgLabel: string;
  mainsEvaluatedCount: number;
  gateStatus: 'QUALIFIED' | 'IN PROGRESS' | 'PENDING';
  gateDetail: string;
  verificationId: string;
  ledgerRows: MarksLedgerRow[];
}

export function generateMarksCardVerificationId(
  rollId: string,
  year: number = new Date().getFullYear(),
): string {
  const cleanRoll = (rollId || 'LOCAL')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 14) || 'LOCAL';
  const seed = `${year}::${cleanRoll}::MRS-MARKSCARD`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().slice(0, 6).padStart(6, '0');
  return `MRS-MC-${year}-${cleanRoll}-${hex}`;
}

export function buildBarcodeBars(verificationId: string): Array<{ x: number; w: number }> {
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  for (let i = 0; i < verificationId.length; i += 1) {
    const code = verificationId.charCodeAt(i);
    const w1 = ((code % 3) + 1) * 1.5;
    const gap1 = (((code >> 2) % 2) + 1) * 1.5;
    const w2 = (((code >> 4) % 2) + 1) * 1.5;
    bars.push({ x: cursor, w: w1 });
    cursor += w1 + gap1;
    bars.push({ x: cursor, w: w2 });
    cursor += w2 + 2;
  }
  return bars;
}

export function formatAverageMainsScore(submissions: StoredMainsSubmission[]): string {
  const scored = submissions.filter(
    (s) =>
      typeof s.evaluation?.marksAwarded === 'number' &&
      typeof s.evaluation.maxMarks === 'number' &&
      s.evaluation.maxMarks > 0,
  );
  if (scored.length === 0) return '—';
  const avg =
    scored.reduce(
      (sum, s) => sum + ((s.evaluation?.marksAwarded ?? 0) / (s.evaluation?.maxMarks ?? 10)) * 10,
      0,
    ) / scored.length;
  return `${avg.toFixed(1)}/10`;
}

function classifySubjectBucket(subject: string, gsPaper: string): number {
  const lower = subject.toLowerCase();
  if (lower.includes('history') || lower.includes('culture')) return 0; // GS-I (History & Culture)
  if (lower.includes('geography') || lower.includes('environment') || lower.includes('ecology')) return 1; // GS-I (Geo & Env)
  if (lower.includes('polity') || lower.includes('constitution') || gsPaper === 'GS-II') return 2; // GS-II (Polity & Constitution)
  if (lower.includes('econom') || gsPaper === 'GS-III') return 3; // GS-III (Economy)
  return 4; // GS-IV (Ethics) / Science, IR & Ethics
}

export function buildMarksCardTranscriptData(params: {
  userState: AppUserState;
  readUnits: Record<string, boolean>;
  mainsSubmissions: StoredMainsSubmission[];
  aspirantName: string;
  rollId: string;
  rankLabel: string;
  academicCadre: string;
  targetUpscYear: string;
  institutionName: string;
  homeState: string;
  generatedDate: string;
}): MarksCardTranscriptData {
  const { userState, readUnits, mainsSubmissions } = params;
  const completedCount = Object.values(userState.dayProgress).filter((r) => r.completed).length;
  const attemptedLevels = Object.values(userState.dayProgress).filter((r) => r.attempts > 0);
  const overallAccuracy =
    attemptedLevels.length > 0
      ? attemptedLevels.reduce((sum, r) => sum + r.bestScorePercent, 0) / attemptedLevels.length
      : null;

  const currentProg = userState.dayProgress[userState.currentDay];
  const currentGateCleared = Boolean(
    currentProg?.completed || (currentProg?.bestScorePercent ?? 0) >= 65,
  );
  const gateStatus: 'QUALIFIED' | 'IN PROGRESS' | 'PENDING' =
    completedCount > 0 && currentGateCleared
      ? 'QUALIFIED'
      : attemptedLevels.length > 0 || Object.values(readUnits).some(Boolean)
        ? 'IN PROGRESS'
        : 'PENDING';

  const gateDetail = `Level ${userState.currentDay} · Best ${currentProg?.bestScorePercent ?? 0}% (≥65% Std)`;
  const mainsAvgLabel = formatAverageMainsScore(mainsSubmissions);
  const mainsEvaluatedCount = mainsSubmissions.filter(
    (s) =>
      typeof s.evaluation?.marksAwarded === 'number' &&
      typeof s.evaluation?.maxMarks === 'number' &&
      s.evaluation.maxMarks > 0,
  ).length;
  const readUnitCount = Object.values(readUnits).filter(Boolean).length;

  const bucketLabels = [
    'GS-I (History & Culture)',
    'GS-I (Geography & Environment)',
    'GS-II (Polity & Constitution)',
    'GS-III (Economy)',
    'GS-IV (Ethics)',
  ];

  const buckets = bucketLabels.map(() => ({
    readUnitsCount: 0,
    scores: [] as number[],
    attempts: 0,
    cleared: 0,
    mainsScores: [] as number[],
  }));

  const mainsByDay = new Map<number, StoredMainsSubmission[]>();
  for (const sub of mainsSubmissions) {
    const arr = mainsByDay.get(sub.dayNumber) ?? [];
    arr.push(sub);
    mainsByDay.set(sub.dayNumber, arr);
  }

  for (const [dayStr, prog] of Object.entries(userState.dayProgress)) {
    const dayNum = Number(dayStr);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 730) continue;
    if (!prog || (prog.attempts === 0 && !prog.completed)) continue;

    const curriculum = getDayCurriculum(dayNum);
    const seenBucketsForDay = new Set<number>();

    for (const unit of curriculum.rotationSubjects) {
      const bIdx = classifySubjectBucket(unit.subject, unit.gsPaper);
      if (readUnits[`${dayNum}-${unit.subject}`]) {
        buckets[bIdx].readUnitsCount += 1;
      }
      if (!seenBucketsForDay.has(bIdx)) {
        seenBucketsForDay.add(bIdx);
        buckets[bIdx].attempts += prog.attempts;
        if (prog.attempts > 0) buckets[bIdx].scores.push(prog.bestScorePercent);
        if (prog.completed) buckets[bIdx].cleared += 1;

        const dayMains = mainsByDay.get(dayNum) ?? [];
        for (const ms of dayMains) {
          if (
            typeof ms.evaluation?.marksAwarded === 'number' &&
            typeof ms.evaluation.maxMarks === 'number' &&
            ms.evaluation.maxMarks > 0
          ) {
            buckets[bIdx].mainsScores.push(
              (ms.evaluation.marksAwarded / ms.evaluation.maxMarks) * 10,
            );
          }
        }
      }
    }
  }

  // Also count standalone readUnits on days not yet attempted
  for (const [unitKey, isRead] of Object.entries(readUnits)) {
    if (!isRead) continue;
    const dashIdx = unitKey.indexOf('-');
    if (dashIdx <= 0) continue;
    const dayNum = Number(unitKey.slice(0, dashIdx));
    const subject = unitKey.slice(dashIdx + 1);
    const prog = userState.dayProgress[dayNum];
    if (prog && (prog.attempts > 0 || prog.completed)) continue;
    const bIdx = classifySubjectBucket(subject, 'GS-I');
    buckets[bIdx].readUnitsCount += 1;
  }

  const ledgerRows: MarksLedgerRow[] = bucketLabels.map((label, idx) => {
    const b = buckets[idx];
    const avgPrelims =
      b.scores.length > 0
        ? `${(b.scores.reduce((s, v) => s + v, 0) / b.scores.length).toFixed(1)}%`
        : '—';
    const avgMains =
      b.mainsScores.length > 0
        ? `${(b.mainsScores.reduce((s, v) => s + v, 0) / b.mainsScores.length).toFixed(1)}/10`
        : '—';
    const status: 'QUALIFIED' | 'IN PROGRESS' | 'PENDING' =
      b.cleared > 0
        ? 'QUALIFIED'
        : b.attempts > 0 || b.readUnitsCount > 0
          ? 'IN PROGRESS'
          : 'PENDING';

    return {
      subject: label,
      unitsTracked: `${b.cleared} Lvls · ${b.readUnitsCount} Units`,
      attemptsLabel: String(b.attempts),
      prelimsAvgLabel: avgPrelims,
      mainsAvgLabel: avgMains,
      status,
    };
  });

  // Row 6: Prelims Practice Series (Daily CBTs + Weekly Mega Mocks)
  const weeklyMocksList = Object.values(userState.weeklyMocks ?? {});
  const totalPrelimsAttempts =
    attemptedLevels.reduce((s, r) => s + r.attempts, 0) + weeklyMocksList.length;
  const weeklyPassedCount = weeklyMocksList.filter((w) => w.passed).length;

  ledgerRows.push({
    subject: 'Prelims Practice Series',
    unitsTracked: `${completedCount} CBTs · ${weeklyMocksList.length} Mocks`,
    attemptsLabel: String(totalPrelimsAttempts),
    prelimsAvgLabel: overallAccuracy === null ? '—' : `${overallAccuracy.toFixed(1)}%`,
    mainsAvgLabel: '—',
    status:
      completedCount > 0 || weeklyPassedCount > 0
        ? 'QUALIFIED'
        : totalPrelimsAttempts > 0
          ? 'IN PROGRESS'
          : 'PENDING',
  });

  // Row 7: Mains Answer Writing Drills
  ledgerRows.push({
    subject: 'Mains Answer Writing Drills',
    unitsTracked: `${mainsEvaluatedCount} Evaluated`,
    attemptsLabel: String(mainsSubmissions.length),
    prelimsAvgLabel: '—',
    mainsAvgLabel,
    status:
      mainsEvaluatedCount > 0
        ? 'QUALIFIED'
        : mainsSubmissions.length > 0
          ? 'IN PROGRESS'
          : 'PENDING',
  });

  // Bold Summary Total Row
  ledgerRows.push({
    subject: 'SUMMARY TOTAL',
    unitsTracked: `${completedCount} / 730 Lvls · ${readUnitCount} Units`,
    attemptsLabel: String(totalPrelimsAttempts + mainsSubmissions.length),
    prelimsAvgLabel: overallAccuracy === null ? '—' : `${overallAccuracy.toFixed(1)}%`,
    mainsAvgLabel,
    status: gateStatus,
    isSummary: true,
  });

  return {
    aspirantName: params.aspirantName,
    rollId: params.rollId,
    rankLabel: params.rankLabel,
    academicCadre: params.academicCadre,
    targetUpscYear: params.targetUpscYear,
    institutionName: params.institutionName,
    homeState: params.homeState,
    generatedDate: params.generatedDate,
    studyStreakDays: userState.studyStreakDays,
    completedCount,
    attemptedCount: attemptedLevels.length,
    readUnitCount,
    overallAccuracyLabel: overallAccuracy === null ? '—' : `${overallAccuracy.toFixed(1)}%`,
    mainsAvgLabel,
    mainsEvaluatedCount,
    gateStatus,
    gateDetail,
    verificationId: generateMarksCardVerificationId(params.rollId),
    ledgerRows,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildEmbossedIvorySealSvg(): string {
  const rosettePoints = buildScallopedSealPoints(70, 70, 64, 58, 28);
  return `<svg viewBox="0 0 140 140" width="102" height="102" aria-hidden="true">
    <defs>
      <linearGradient id="mcGoldRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#8C6A22" />
        <stop offset="50%" stop-color="#D4AF37" />
        <stop offset="100%" stop-color="#B58E35" />
      </linearGradient>
      <radialGradient id="mcGoldFaceGrad" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#FDFBF5" />
        <stop offset="65%" stop-color="#F2E4BA" />
        <stop offset="100%" stop-color="#D4AF37" />
      </radialGradient>
      <path id="mcSealTopArc" d="M 22,70 A 48,48 0 1,1 118,70" />
      <path id="mcSealBotArc" d="M 118,70 A 48,48 0 1,1 22,70" />
    </defs>
    <polygon points="${rosettePoints}" fill="url(#mcGoldRingGrad)" stroke="#8C6A22" stroke-width="1.2" />
    <circle cx="70" cy="70" r="55" fill="url(#mcGoldFaceGrad)" stroke="#8C6A22" stroke-width="1.3" />
    <circle cx="70" cy="70" r="39" fill="none" stroke="#8C6A22" stroke-width="1" stroke-dasharray="2.5 2.5" />
    <circle cx="70" cy="70" r="35" fill="#0F1F3A" stroke="#D4AF37" stroke-width="1.5" />
    <text fill="#0F1F3A" font-family="ui-monospace, Menlo, monospace" font-size="6.1" font-weight="800" letter-spacing="1.2">
      <textPath href="#mcSealTopArc" startOffset="50%" text-anchor="middle">• M.R.S. MINDS REIMAGINING SOCIETY •</textPath>
    </text>
    <text fill="#0F1F3A" font-family="ui-monospace, Menlo, monospace" font-size="6.1" font-weight="800" letter-spacing="1.3">
      <textPath href="#mcSealBotArc" startOffset="50%" text-anchor="middle">• BHARATIAS OPENDESK •</textPath>
    </text>
    <text x="70" y="66" text-anchor="middle" fill="#D4AF37" font-family="ui-monospace, Menlo, monospace" font-size="8" font-weight="800" letter-spacing="1.1">OFFICIAL SEAL</text>
    <text x="70" y="80" text-anchor="middle" fill="#FCFBF7" font-family="ui-monospace, Menlo, monospace" font-size="7.4" font-weight="800" letter-spacing="1.4">VERIFIED</text>
  </svg>`;
}

export function buildMarksCardHtml(
  data: MarksCardTranscriptData,
  embeddedLogoDataUrl?: string,
): { filename: string; html: string } {
  const safeRoll = data.rollId.replace(/[^a-zA-Z0-9_-]/g, '') || 'LOCAL';
  const filename = `BharatIAS-Official-Marks-Card-${safeRoll}.html`;
  const bars = buildBarcodeBars(data.verificationId);
  const totalBarW = bars.length > 0 ? bars[bars.length - 1].x + bars[bars.length - 1].w + 4 : 180;

  const barcodeSvg = `<svg viewBox="0 0 ${totalBarW} 30" width="180" height="30" aria-hidden="true">${bars
    .map((b) => `<rect x="${b.x}" y="0" width="${b.w}" height="28" fill="#0F1F3A" />`)
    .join('')}</svg>`;

  const safePrimaryLogo = sanitizeAssetUrl(PRIMARY_LOGO_PATH) ?? PRIMARY_LOGO_PATH;
  const logoSrc = embeddedLogoDataUrl || escapeHtml(safePrimaryLogo);

  const sigSectionMarkup = `<div class="sig-rule"><span style="font-style:italic;font-weight:700;font-size:21px;color:#0F172A;">NS Sohel Mahiniyaz</span></div>
       <div style="font-family:system-ui,sans-serif;font-size:10px;color:#475569;">Founder &amp; Academic Director, M.R.S.</div>`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Official Student Marks Card — ${escapeHtml(data.aspirantName)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #e9e4d7;
      font-family: Georgia, 'Times New Roman', serif;
      color: #0f172a;
      display: flex;
      justify-content: center;
    }
    .sheet {
      width: 100%;
      max-width: 920px;
      background: #fdfbf5;
      border: 3px solid #c5a059;
      padding: 12px;
      box-shadow: 0 22px 50px rgba(15, 23, 42, 0.16);
    }
    .inner {
      border: 1.5px solid #c5a059;
      padding: 28px 34px;
      position: relative;
    }
    .corner { position: absolute; width: 18px; height: 18px; border: 2px solid #c5a059; }
    .ctl { top: 8px; left: 8px; border-right: 0; border-bottom: 0; }
    .ctr { top: 8px; right: 8px; border-left: 0; border-bottom: 0; }
    .cbl { bottom: 8px; left: 8px; border-right: 0; border-top: 0; }
    .cbr { bottom: 8px; right: 8px; border-left: 0; border-top: 0; }
    .crest-head { text-align: center; border-bottom: 1.5px solid #c5a059; padding-bottom: 16px; }
    .crest-kicker { font-family: system-ui, sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.22em; color: #9a7633; text-transform: uppercase; }
    .crest-org { font-family: ui-monospace, Menlo, monospace; font-size: 10px; font-weight: 700; letter-spacing: 0.14em; color: #334155; margin-top: 4px; }
    h1 { font-size: 28px; margin: 10px 0 4px; color: #0f172a; letter-spacing: 0.03em; }
    .profile-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 18px;
      background: #f7f3e9;
      border: 1px solid #d9c395;
      border-radius: 10px;
      padding: 14px 16px;
      margin-top: 16px;
      font-family: system-ui, sans-serif;
      font-size: 12px;
    }
    .p-label { font-family: ui-monospace, Menlo, monospace; font-size: 9.5px; text-transform: uppercase; color: #78716c; font-weight: 700; }
    .p-val { font-weight: 700; color: #0f172a; margin-top: 2px; }
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 16px; }
    .kpi { border: 1px solid #d9c395; border-left: 4px solid #c5a059; background: #ffffff; border-radius: 8px; padding: 10px 12px; font-family: system-ui, sans-serif; }
    .kpi-v { font-family: ui-monospace, Menlo, monospace; font-size: 18px; font-weight: 800; margin-top: 4px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 18px; font-family: system-ui, sans-serif; font-size: 12px; }
    th { background: #0f172a; color: #f5e6b3; text-align: left; padding: 9px 10px; font-family: ui-monospace, Menlo, monospace; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
    td { padding: 9px 10px; border-bottom: 1px solid #e5dcc5; }
    tr:nth-child(even) td { background: #f7f3e9; }
    tr.summary td { background: #0f172a !important; color: #fdfbf5; font-weight: 800; border-top: 2px solid #c5a059; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-family: ui-monospace, Menlo, monospace; font-size: 9.5px; font-weight: 800; }
    .b-q { background: #dcfce7; color: #166534; }
    .b-i { background: #fef3c7; color: #92400e; }
    .b-p { background: #e2e8f0; color: #475569; }
    .endorse { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; margin-top: 22px; padding-top: 16px; border-top: 1.5px solid #c5a059; }
    .sig-rule { border-bottom: 1px solid #9a7633; padding-bottom: 4px; margin-bottom: 4px; }
    .footer-tag { margin-top: 14px; padding-top: 10px; border-top: 1px solid #d9c395; display: flex; justify-content: space-between; font-family: ui-monospace, Menlo, monospace; font-size: 10px; color: #78350f; flex-wrap: wrap; gap: 8px; }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="inner">
      <span class="corner ctl"></span><span class="corner ctr"></span>
      <span class="corner cbl"></span><span class="corner cbr"></span>

      <header class="crest-head">
        <img src="${logoSrc}" alt="IAS Open Desk" style="height:56px;width:56px;object-fit:contain;mix-blend-mode:multiply;display:block;margin:0 auto 8px;" onerror="this.style.display='none';" />
        <div class="crest-kicker">IAS OPEN DESK</div>
        <div class="crest-org">${escapeHtml(COMPANY_NAME)}</div>
        <h1>Official Student Marks Card &amp; Transcript</h1>
      </header>

      <section class="profile-grid">
        <div><div class="p-label">Aspirant Name</div><div class="p-val">${escapeHtml(data.aspirantName)}</div></div>
        <div><div class="p-label">Current Rank Tier</div><div class="p-val">${escapeHtml(data.rankLabel)}</div></div>
        <div><div class="p-label">Roll ID</div><div class="p-val">${escapeHtml(data.rollId)}</div></div>
        <div><div class="p-label">Academic Cadre</div><div class="p-val">${escapeHtml(data.academicCadre)}</div></div>
        <div><div class="p-label">Target UPSC Year</div><div class="p-val">CSE ${escapeHtml(data.targetUpscYear)}</div></div>
        <div><div class="p-label">Generated Date · Study Streak</div><div class="p-val">${escapeHtml(data.generatedDate)} · ${data.studyStreakDays} Days</div></div>
      </section>

      <section class="kpis">
        <div class="kpi"><div class="p-label">Levels Completed</div><div class="kpi-v">${data.completedCount} / 730</div></div>
        <div class="kpi"><div class="p-label">Prelims CBT Accuracy</div><div class="kpi-v">${escapeHtml(data.overallAccuracyLabel)}</div></div>
        <div class="kpi"><div class="p-label">Mains Evaluation</div><div class="kpi-v">${escapeHtml(data.mainsAvgLabel)}</div></div>
        <div class="kpi"><div class="p-label">Academic Gate Status</div><div class="kpi-v">${escapeHtml(data.gateStatus)}</div></div>
      </section>

      <table>
        <thead>
          <tr>
            <th>Subject / Assessment Track</th>
            <th>Scope Completed</th>
            <th>Attempts</th>
            <th>Prelims Avg</th>
            <th>Mains Rubric</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.ledgerRows
            .map((row) => {
              const badgeCls =
                row.status === 'QUALIFIED' ? 'b-q' : row.status === 'IN PROGRESS' ? 'b-i' : 'b-p';
              return `<tr class="${row.isSummary ? 'summary' : ''}">
                <td><strong>${escapeHtml(row.subject)}</strong></td>
                <td>${escapeHtml(row.unitsTracked)}</td>
                <td>${escapeHtml(row.attemptsLabel)}</td>
                <td>${escapeHtml(row.prelimsAvgLabel)}</td>
                <td>${escapeHtml(row.mainsAvgLabel)}</td>
                <td><span class="badge ${badgeCls}">${escapeHtml(row.status)}</span></td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table>

      <section class="endorse">
        <div>
          <div class="p-label">Transcript Verification ID</div>
          <div class="p-val" style="font-family:ui-monospace,monospace;font-size:11px;margin-bottom:6px;">${escapeHtml(data.verificationId)}</div>
          ${barcodeSvg}
        </div>
        <div style="text-align:center;">${buildEmbossedIvorySealSvg()}</div>
        <div style="text-align:right;">
          ${sigSectionMarkup}
        </div>
      </section>

      <div class="footer-tag">
        <span>&ldquo;${escapeHtml(BRAND_TAGLINE)}&rdquo;</span>
        <span>${escapeHtml(BRAND_PHILOSOPHY)}</span>
      </div>
    </div>
  </article>
</body>
</html>`;

  return { filename, html };
}

export async function triggerMarksCardHtmlDownload(
  data: MarksCardTranscriptData,
): Promise<void> {
  const embeddedLogoDataUrl = await loadPrimaryLogoDataUrl();
  const { filename, html } = buildMarksCardHtml(data, embeddedLogoDataUrl);
  triggerHtmlDownload(filename, html);
}

function loadOptionalImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 400);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}...`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped.trim()}...`;
}

async function renderMarksCardCanvas(data: MarksCardTranscriptData): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 2200;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  const sans = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  // 1. Crisp pure white canvas + clean slate outer card & royal indigo gradient top accent
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 1600, 2200);

  ctx.save();
  roundedRectPath(ctx, 44, 44, 1512, 2112, 22);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(44, 44, 1512, 2112);

  const topGrad = ctx.createLinearGradient(44, 44, 1556, 44);
  topGrad.addColorStop(0, '#4F46E5');
  topGrad.addColorStop(1, '#6366F1');
  ctx.fillStyle = topGrad;
  ctx.fillRect(44, 44, 1512, 14);
  ctx.restore();

  roundedRectPath(ctx, 44, 44, 1512, 2112, 22);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 2. Executive Header (Emblems + Brand + Eyebrow + Sans-Serif Title)
  const [iasLogo, mrsLogo] = await Promise.all([
    loadPrimaryLogoImage(),
    loadOptionalImage('/mrs-logo.png'),
  ]);

  let brandTextX = 110;
  const logoY = 104;
  const logoSize = 66;

  if (iasLogo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(110 + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(iasLogo, 110, logoY, logoSize, logoSize);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(110 + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();
    brandTextX = 194;
  }

  if (mrsLogo) {
    const mrsX = iasLogo ? 210 : 110;
    if (iasLogo) {
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(194, logoY + 10);
      ctx.lineTo(194, logoY + logoSize - 10);
      ctx.stroke();
    }
    ctx.save();
    roundedRectPath(ctx, mrsX, logoY, logoSize, logoSize, 14);
    ctx.clip();
    ctx.fillStyle = '#090D16';
    ctx.fillRect(mrsX, logoY, logoSize, logoSize);
    ctx.drawImage(mrsLogo, mrsX + 4, logoY + 4, logoSize - 8, logoSize - 8);
    ctx.restore();

    roundedRectPath(ctx, mrsX, logoY, logoSize, logoSize, 14);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    brandTextX = mrsX + logoSize + 24;
  }

  ctx.textAlign = 'left';
  // Eyebrow Pill: OFFICIAL TRANSCRIPT
  roundedRectPath(ctx, brandTextX, logoY + 2, 224, 28, 14);
  ctx.fillStyle = '#EEF2FF';
  ctx.fill();
  roundedRectPath(ctx, brandTextX, logoY + 2, 224, 28, 14);
  ctx.strokeStyle = '#C7D2FE';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#4F46E5';
  ctx.font = `800 13px ${mono}`;
  ctx.fillText('OFFICIAL TRANSCRIPT', brandTextX + 16, logoY + 21);

  ctx.fillStyle = '#0F172A';
  ctx.font = `800 24px ${sans}`;
  const brandMain = 'BharatIAS OpenDesk';
  ctx.fillText(brandMain, brandTextX, logoY + 58);
  const brandMainW = ctx.measureText(brandMain).width;

  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 20px ${sans}`;
  ctx.fillText('·', brandTextX + brandMainW + 12, logoY + 57);

  ctx.fillStyle = '#475569';
  ctx.font = `700 17px ${mono}`;
  ctx.fillText(COMPANY_NAME, brandTextX + brandMainW + 30, logoY + 57);

  // Main Document Title
  ctx.fillStyle = '#0F172A';
  ctx.font = `800 44px ${sans}`;
  ctx.fillText('Official Student Marks Card & Transcript', 110, 250);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 286);
  ctx.lineTo(1490, 286);
  ctx.stroke();

  // 3. Student Identity Strip (#F8FAFC card with #E2E8F0 border)
  roundedRectPath(ctx, 110, 316, 1380, 264, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  roundedRectPath(ctx, 110, 316, 1380, 264, 16);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const profileLeft: Array<[string, string]> = [
    ['ASPIRANT NAME', data.aspirantName],
    ['ROLL ID', data.rollId],
    ['TARGET UPSC YEAR', `CSE ${data.targetUpscYear}`],
  ];
  const profileRight: Array<[string, string]> = [
    ['CURRENT RANK TIER', data.rankLabel],
    ['ACADEMIC CADRE', data.academicCadre],
    ['GENERATED · STREAK', `${data.generatedDate} · ${data.studyStreakDays} Days`],
  ];

  profileLeft.forEach(([k, v], i) => {
    const py = 364 + i * 76;
    ctx.fillStyle = '#64748B';
    ctx.font = `700 14px ${mono}`;
    ctx.fillText(k, 150, py);
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 23px ${sans}`;
    ctx.fillText(fitCanvasText(ctx, v, 610), 150, py + 31);
  });

  profileRight.forEach(([k, v], i) => {
    const py = 364 + i * 76;
    ctx.fillStyle = '#64748B';
    ctx.font = `700 14px ${mono}`;
    ctx.fillText(k, 816, py);
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 23px ${sans}`;
    ctx.fillText(fitCanvasText(ctx, v, 624), 816, py + 31);
  });

  // 4. Four Clean KPI Summary Cards (White + #E2E8F0 border + #4F46E5 top accent rule)
  const kpis: Array<[string, string, string]> = [
    ['LEVELS COMPLETED', `${data.completedCount} / 730`, `${data.readUnitCount} Reading Units`],
    ['PRELIMS CBT ACCURACY', data.overallAccuracyLabel, `${data.attemptedCount} Levels Attempted`],
    ['MAINS EVALUATION', data.mainsAvgLabel, `${data.mainsEvaluatedCount} Graded Answers`],
    ['ACADEMIC GATE STATUS', data.gateStatus, data.gateDetail],
  ];
  const kpiW = 326;
  const kpiGap = 25;
  kpis.forEach(([label, val, sub], idx) => {
    const kx = 110 + idx * (kpiW + kpiGap);
    const ky = 612;
    const kh = 144;

    ctx.save();
    roundedRectPath(ctx, kx, ky, kpiW, kh, 14);
    ctx.clip();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(kx, ky, kpiW, kh);
    ctx.fillStyle = '#4F46E5';
    ctx.fillRect(kx, ky, kpiW, 5);
    ctx.restore();

    roundedRectPath(ctx, kx, ky, kpiW, kh, 14);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `700 13px ${mono}`;
    ctx.fillText(label, kx + 22, ky + 36);

    ctx.fillStyle =
      val === 'QUALIFIED' ? '#059669' : val === 'IN PROGRESS' ? '#4F46E5' : '#0F172A';
    ctx.font = `800 30px ${mono}`;
    ctx.fillText(fitCanvasText(ctx, val, kpiW - 44), kx + 22, ky + 82);

    ctx.fillStyle = '#475569';
    ctx.font = `500 14px ${sans}`;
    ctx.fillText(fitCanvasText(ctx, sub, kpiW - 44), kx + 22, ky + 116);
  });

  // 5. Detailed Subject & Assessment Marks Ledger
  ctx.fillStyle = '#4F46E5';
  ctx.fillRect(110, 800, 6, 28);
  ctx.fillStyle = '#0F172A';
  ctx.font = `800 26px ${sans}`;
  ctx.fillText('Detailed Subject & Assessment Marks Ledger', 128, 824);

  const tableTop = 852;
  const headerH = 62;
  const rowH = 82;
  const tableTotalH = headerH + data.ledgerRows.length * rowH;
  const colX = [136, 548, 836, 988, 1146, 1316];

  ctx.save();
  roundedRectPath(ctx, 110, tableTop, 1380, tableTotalH, 16);
  ctx.clip();

  // Indigo Header Row
  ctx.fillStyle = '#4F46E5';
  ctx.fillRect(110, tableTop, 1380, headerH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 14px ${mono}`;
  ['SUBJECT / TRACK', 'SCOPE COMPLETED', 'ATTEMPTS', 'PRELIMS', 'MAINS', 'STATUS'].forEach(
    (h, idx) => ctx.fillText(h, colX[idx], tableTop + 37),
  );

  data.ledgerRows.forEach((row, idx) => {
    const ry = tableTop + headerH + idx * rowH;
    ctx.fillStyle = row.isSummary ? '#0F172A' : idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
    ctx.fillRect(110, ry, 1380, rowH);

    // Subtle horizontal divider
    if (!row.isSummary) {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(110, ry + rowH);
      ctx.lineTo(1490, ry + rowH);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = row.isSummary ? '#FFFFFF' : '#0F172A';
    ctx.font = row.isSummary ? `800 18px ${sans}` : `700 19px ${sans}`;
    ctx.fillText(fitCanvasText(ctx, row.subject, 396), colX[0], ry + 48);

    ctx.fillStyle = row.isSummary ? '#E2E8F0' : '#334155';
    ctx.font = row.isSummary ? `600 17px ${sans}` : `500 17px ${sans}`;
    ctx.fillText(row.unitsTracked, colX[1], ry + 48);
    ctx.fillText(row.attemptsLabel, colX[2], ry + 48);
    ctx.fillText(row.prelimsAvgLabel, colX[3], ry + 48);
    ctx.fillText(row.mainsAvgLabel, colX[4], ry + 48);

    // Clean Status Pill Badge
    const pillW = 148;
    const pillH = 34;
    const pillX = colX[5] - 8;
    const pillY = ry + 24;
    let pillBg = '#F1F5F9';
    let pillBorder = '#E2E8F0';
    let pillText = '#64748B';

    if (row.isSummary) {
      if (row.status === 'QUALIFIED') {
        pillBg = '#065F46';
        pillBorder = '#34D399';
        pillText = '#ECFDF5';
      } else if (row.status === 'IN PROGRESS') {
        pillBg = '#312E81';
        pillBorder = '#818CF8';
        pillText = '#EEF2FF';
      } else {
        pillBg = '#1E293B';
        pillBorder = '#475569';
        pillText = '#CBD5E1';
      }
    } else if (row.status === 'QUALIFIED') {
      pillBg = '#ECFDF5';
      pillBorder = '#A7F3D0';
      pillText = '#059669';
    } else if (row.status === 'IN PROGRESS') {
      pillBg = '#EEF2FF';
      pillBorder = '#C7D2FE';
      pillText = '#4F46E5';
    }

    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 17);
    ctx.fillStyle = pillBg;
    ctx.fill();
    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 17);
    ctx.strokeStyle = pillBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = pillText;
    ctx.font = `800 13px ${mono}`;
    ctx.fillText(row.status, pillX + pillW / 2, pillY + 22);
    ctx.textAlign = 'left';
  });
  ctx.restore();

  roundedRectPath(ctx, 110, tableTop, 1380, tableTotalH, 16);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 6. Verification & Signature Footer
  const endorseTop = 1656;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, endorseTop);
  ctx.lineTo(1490, endorseTop);
  ctx.stroke();

  // Left: Verification ID & Clean Slate Barcode
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = `700 14px ${mono}`;
  ctx.fillText('TRANSCRIPT VERIFICATION ID', 120, endorseTop + 60);
  ctx.fillStyle = '#0F172A';
  ctx.font = `800 20px ${mono}`;
  ctx.fillText(data.verificationId, 120, endorseTop + 94);

  const bars = buildBarcodeBars(data.verificationId);
  ctx.fillStyle = '#1E293B';
  bars.forEach((b) => {
    ctx.fillRect(120 + b.x * 1.4, endorseTop + 114, b.w * 1.4, 44);
  });

  // Center: Modern M.R.S. Verified Seal (Royal Indigo + Slate)
  const sx = 800;
  const sy = endorseTop + 134;
  ctx.save();
  const notches = 28;
  const outerR = 88;
  const innerR = 81;
  ctx.beginPath();
  for (let i = 0; i < notches * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / notches;
    const px = sx + Math.cos(angle) * r;
    const py = sy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const sealRingGrad = ctx.createLinearGradient(sx - outerR, sy - outerR, sx + outerR, sy + outerR);
  sealRingGrad.addColorStop(0, '#4338CA');
  sealRingGrad.addColorStop(0.5, '#4F46E5');
  sealRingGrad.addColorStop(1, '#6366F1');
  ctx.fillStyle = sealRingGrad;
  ctx.fill();
  ctx.strokeStyle = '#3730A3';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(sx, sy, 76, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#C7D2FE';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([4, 4]);
  ctx.arc(sx, sy, 55, 0, Math.PI * 2);
  ctx.strokeStyle = '#6366F1';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(sx, sy, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.strokeStyle = '#4F46E5';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.font = `800 9.5px ${mono}`;
  drawCanvasArcText(
    ctx,
    '• M.R.S. MINDS REIMAGINING SOCIETY •',
    sx,
    sy,
    65,
    -Math.PI / 2,
    true,
    0.095,
  );
  drawCanvasArcText(ctx, '• BHARATIAS OPENDESK •', sx, sy, 65, Math.PI / 2, false, 0.11);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#A5B4FC';
  ctx.font = `800 11px ${mono}`;
  ctx.fillText('M.R.S. SEAL', sx, sy - 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 12px ${mono}`;
  ctx.fillText('VERIFIED', sx, sy + 18);
  ctx.restore();

  // Right: Digital Signature Block
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'italic bold 32px Georgia, "Times New Roman", serif';
  ctx.fillText('NS Sohel Mahiniyaz', 1475, endorseTop + 98);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(1110, endorseTop + 114);
  ctx.lineTo(1475, endorseTop + 114);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = `600 16px ${sans}`;
  ctx.fillText('Founder & Academic Director, M.R.S.', 1475, endorseTop + 146);

  // 7. Bottom Branding & Philosophy Bar
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 2005);
  ctx.lineTo(1490, 2005);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#4F46E5';
  ctx.font = `700 19px ${sans}`;
  ctx.fillText(`"${BRAND_TAGLINE}"`, 120, 2058);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = `800 17px ${mono}`;
  ctx.fillText(BRAND_PHILOSOPHY, 1480, 2058);

  return canvas;
}

export async function downloadMarksCardPdf(data: MarksCardTranscriptData): Promise<void> {
  const canvas = await renderMarksCardCanvas(data);
  if (!canvas) return;
  const safeRoll = data.rollId.replace(/[^a-zA-Z0-9_-]/g, '') || 'LOCAL';
  downloadCanvasAsPdf(canvas, `BharatIAS-Official-Marks-Card-${safeRoll}.pdf`);
}

export async function downloadMarksCardPng(data: MarksCardTranscriptData): Promise<void> {
  const canvas = await renderMarksCardCanvas(data);
  if (!canvas) {
    await triggerMarksCardHtmlDownload(data);
    return;
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1),
  );
  if (!blob) {
    await triggerMarksCardHtmlDownload(data);
    return;
  }

  const safeRoll = data.rollId.replace(/[^a-zA-Z0-9_-]/g, '') || 'LOCAL';
  const pngName = `BharatIAS-Official-Marks-Card-${safeRoll}.png`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = pngName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
