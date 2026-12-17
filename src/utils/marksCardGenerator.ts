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
  FOUNDER_SIGNATURE_PATH,
  loadPrimaryLogoDataUrl,
  loadPrimaryLogoImage,
  loadTintedSignatureCanvas,
  PRIMARY_LOGO_PATH,
} from './certificateGenerator';
import { triggerHtmlDownload } from './downloadNotes';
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
    (s) => typeof s.evaluation?.marksAwarded === 'number',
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
  embeddedSigDataUrl?: string,
  embeddedLogoDataUrl?: string,
  signatureMissing = false,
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

  const safeAssetSig = sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH) ?? FOUNDER_SIGNATURE_PATH;
  const sigSectionMarkup = embeddedSigDataUrl
    ? `<div class="sig-rule"><img src="${embeddedSigDataUrl}" alt="NS Sohel Mahiniyaz signature" style="height:44px;width:auto;max-width:190px;object-fit:contain;display:block;margin-left:auto;" /></div>
       <div class="p-val" style="font-size:11px;">NS Sohel Mahiniyaz</div>
       <div style="font-family:system-ui,sans-serif;font-size:10px;color:#475569;">Founder &amp; Academic Director, M.R.S.</div>`
    : signatureMissing
      ? `<div class="sig-rule"><span style="font-style:italic;font-weight:700;font-size:20px;color:#0F1F3A;">NS Sohel Mahiniyaz</span></div>
         <div style="font-family:system-ui,sans-serif;font-size:10px;color:#475569;">Founder &amp; Academic Director, M.R.S.</div>`
      : `<div class="sig-rule"><img src="${escapeHtml(safeAssetSig)}" alt="NS Sohel Mahiniyaz signature" style="height:44px;width:auto;max-width:190px;object-fit:contain;display:block;margin-left:auto;" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-block';var n=this.parentElement.parentElement.querySelector('.sig-person-dup');if(n)n.style.display='none';" /><span style="display:none;font-style:italic;font-weight:700;font-size:20px;color:#0F1F3A;">NS Sohel Mahiniyaz</span></div>
         <div class="p-val sig-person-dup" style="font-size:11px;">NS Sohel Mahiniyaz</div>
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
  const [sigCanvas, embeddedLogoDataUrl] = await Promise.all([
    loadTintedSignatureCanvas('#0F1F3A'),
    loadPrimaryLogoDataUrl(),
  ]);
  const embeddedSigDataUrl = sigCanvas ? sigCanvas.toDataURL('image/png') : undefined;
  const { filename, html } = buildMarksCardHtml(
    data,
    embeddedSigDataUrl,
    embeddedLogoDataUrl,
    !embeddedSigDataUrl,
  );
  triggerHtmlDownload(filename, html);
}

export async function downloadMarksCardPng(data: MarksCardTranscriptData): Promise<void> {
  if (typeof document === 'undefined') return;
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 2200;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    await triggerMarksCardHtmlDownload(data);
    return;
  }

  // Parchment-Ivory surface (#FDFBF5) + double hairline gold borders (#C5A059)
  ctx.fillStyle = '#FDFBF5';
  ctx.fillRect(0, 0, 1600, 2200);

  ctx.strokeStyle = '#C5A059';
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 42, 1516, 2116);
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 62, 1476, 2076);

  // Corner brackets
  ctx.strokeStyle = '#9A7633';
  ctx.lineWidth = 3;
  const drawBracket = (bx: number, by: number, dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(bx, by + dy * 28);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + dx * 28, by);
    ctx.stroke();
  };
  drawBracket(82, 82, 1, 1);
  drawBracket(1518, 82, -1, 1);
  drawBracket(82, 2118, 1, -1);
  drawBracket(1518, 2118, -1, -1);

  // Top Single Website Logo & Issuer Crest
  const [iasLogo, sigCanvas] = await Promise.all([
    loadPrimaryLogoImage(),
    loadTintedSignatureCanvas('#0F1F3A'),
  ]);

  if (iasLogo) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(iasLogo, 756, 94, 88, 88);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9A7633';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('IAS OPEN DESK', 800, 212);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
  ctx.fillText(COMPANY_NAME, 800, 242);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Official Student Marks Card & Transcript', 800, 306);

  ctx.strokeStyle = '#C5A059';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 336);
  ctx.lineTo(1490, 336);
  ctx.stroke();

  // Aspirant & Enrollment 2-Column Block
  ctx.fillStyle = '#F7F3E9';
  ctx.fillRect(110, 366, 1380, 268);
  ctx.strokeStyle = '#D9C395';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(110, 366, 1380, 268);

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

  ctx.textAlign = 'left';
  profileLeft.forEach(([k, v], i) => {
    const py = 408 + i * 74;
    ctx.fillStyle = '#78716C';
    ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
    ctx.fillText(k, 152, py);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
    ctx.fillText(v, 152, py + 30);
  });

  profileRight.forEach(([k, v], i) => {
    const py = 408 + i * 74;
    ctx.fillStyle = '#78716C';
    ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
    ctx.fillText(k, 810, py);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
    ctx.fillText(v, 810, py + 30);
  });

  // 4 Executive KPI Cards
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
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(kx, 666, kpiW, 134);
    ctx.strokeStyle = '#D9C395';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(kx, 666, kpiW, 134);
    ctx.fillStyle = '#C5A059';
    ctx.fillRect(kx, 666, 6, 134);

    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
    ctx.fillText(label, kx + 20, 700);
    ctx.fillStyle = val === 'QUALIFIED' ? '#047857' : '#0F172A';
    ctx.font = 'bold 30px ui-monospace, Menlo, monospace';
    ctx.fillText(val, kx + 20, 745);
    ctx.fillStyle = '#64748B';
    ctx.font = '14px system-ui, -apple-system, sans-serif';
    ctx.fillText(sub, kx + 20, 778);
  });

  // Detailed Subject & Level Marks Ledger Table
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 26px Georgia, "Times New Roman", serif';
  ctx.fillText('Detailed Subject & Assessment Marks Ledger', 110, 858);

  const tableTop = 884;
  const rowH = 82;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(110, tableTop, 1380, 62);
  ctx.fillStyle = '#F5E6B3';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  const colX = [132, 540, 830, 980, 1140, 1320];
  ['SUBJECT / TRACK', 'SCOPE COMPLETED', 'ATTEMPTS', 'PRELIMS', 'MAINS', 'STATUS'].forEach(
    (h, idx) => ctx.fillText(h, colX[idx], tableTop + 37),
  );

  data.ledgerRows.forEach((row, idx) => {
    const ry = tableTop + 62 + idx * rowH;
    ctx.fillStyle = row.isSummary ? '#0F172A' : idx % 2 === 0 ? '#FDFBF5' : '#F7F3E9';
    ctx.fillRect(110, ry, 1380, rowH);
    ctx.strokeStyle = row.isSummary ? '#C5A059' : '#E5DCC5';
    ctx.lineWidth = row.isSummary ? 2 : 1;
    ctx.strokeRect(110, ry, 1380, rowH);

    ctx.fillStyle = row.isSummary ? '#F5E6B3' : '#0F172A';
    ctx.font = row.isSummary
      ? 'bold 18px system-ui, sans-serif'
      : 'bold 19px system-ui, -apple-system, sans-serif';
    ctx.fillText(row.subject, colX[0], ry + 48);

    ctx.fillStyle = row.isSummary ? '#FDFBF5' : '#334155';
    ctx.font = '17px system-ui, -apple-system, sans-serif';
    ctx.fillText(row.unitsTracked, colX[1], ry + 48);
    ctx.fillText(row.attemptsLabel, colX[2], ry + 48);
    ctx.fillText(row.prelimsAvgLabel, colX[3], ry + 48);
    ctx.fillText(row.mainsAvgLabel, colX[4], ry + 48);

    ctx.fillStyle =
      row.status === 'QUALIFIED'
        ? row.isSummary
          ? '#6EE7B7'
          : '#047857'
        : row.status === 'IN PROGRESS'
          ? '#B45309'
          : '#64748B';
    ctx.font = 'bold 16px ui-monospace, Menlo, monospace';
    ctx.fillText(row.status, colX[5], ry + 48);
  });

  // Official Endorsement & Verification Strip
  const endorseTop = 1715;
  ctx.strokeStyle = '#C5A059';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, endorseTop);
  ctx.lineTo(1490, endorseTop);
  ctx.stroke();

  // Left: Verification ID & Inline Barcode
  ctx.fillStyle = '#78716C';
  ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
  ctx.fillText('TRANSCRIPT VERIFICATION ID', 120, endorseTop + 56);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
  ctx.fillText(data.verificationId, 120, endorseTop + 88);

  const bars = buildBarcodeBars(data.verificationId);
  ctx.fillStyle = '#0F172A';
  bars.forEach((b) => {
    ctx.fillRect(120 + b.x * 1.4, endorseTop + 106, b.w * 1.4, 42);
  });

  // Center: Embossed Gold & Navy Scalloped Seal with Curved Arc Text
  const sx = 800;
  const sy = endorseTop + 120;
  ctx.save();
  const notches = 28;
  const outerR = 88;
  const innerR = 80;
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
  const ringGrad = ctx.createLinearGradient(sx - outerR, sy - outerR, sx + outerR, sy + outerR);
  ringGrad.addColorStop(0, '#8C6A22');
  ringGrad.addColorStop(0.5, '#D4AF37');
  ringGrad.addColorStop(1, '#B58E35');
  ctx.fillStyle = ringGrad;
  ctx.fill();
  ctx.strokeStyle = '#8C6A22';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const faceGrad = ctx.createRadialGradient(sx - 18, sy - 20, 8, sx, sy, 76);
  faceGrad.addColorStop(0, '#FDFBF5');
  faceGrad.addColorStop(0.65, '#F2E4BA');
  faceGrad.addColorStop(1, '#D4AF37');
  ctx.beginPath();
  ctx.arc(sx, sy, 76, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.strokeStyle = '#8C6A22';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([4, 4]);
  ctx.arc(sx, sy, 54, 0, Math.PI * 2);
  ctx.strokeStyle = '#8C6A22';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(sx, sy, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#0F1F3A';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F1F3A';
  ctx.font = 'bold 9.5px ui-monospace, Menlo, monospace';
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
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 11.5px ui-monospace, Menlo, monospace';
  ctx.fillText('OFFICIAL SEAL', sx, sy - 4);
  ctx.fillStyle = '#FCFBF7';
  ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
  ctx.fillText('VERIFIED', sx, sy + 18);
  ctx.restore();

  // Right: Real Signature (zero duplicate name on fallback)
  if (sigCanvas) {
    const maxW = 280;
    const maxH = 82;
    const scale = Math.min(maxW / sigCanvas.width, maxH / sigCanvas.height);
    const dw = Math.round(sigCanvas.width * scale);
    const dh = Math.round(sigCanvas.height * scale);
    ctx.drawImage(sigCanvas, 1475 - dw, endorseTop + 106 - dh - 8, dw, dh);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F1F3A';
    ctx.font = 'italic bold 32px Georgia, "Times New Roman", serif';
    ctx.fillText('NS Sohel Mahiniyaz', 1475, endorseTop + 90);
  }

  ctx.strokeStyle = '#9A7633';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(1110, endorseTop + 106);
  ctx.lineTo(1475, endorseTop + 106);
  ctx.stroke();

  ctx.textAlign = 'right';
  if (sigCanvas) {
    ctx.fillStyle = '#0F1F3A';
    ctx.font = 'bold 19px system-ui, -apple-system, sans-serif';
    ctx.fillText('NS Sohel Mahiniyaz', 1475, endorseTop + 136);
    ctx.fillStyle = '#475569';
    ctx.font = '15px system-ui, -apple-system, sans-serif';
    ctx.fillText('Founder & Academic Director, M.R.S.', 1475, endorseTop + 162);
  } else {
    ctx.fillStyle = '#475569';
    ctx.font = '15px system-ui, -apple-system, sans-serif';
    ctx.fillText('Founder & Academic Director, M.R.S.', 1475, endorseTop + 136);
  }

  // Bottom Tagline & Philosophy Bar
  ctx.strokeStyle = '#D9C395';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 2005);
  ctx.lineTo(1490, 2005);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#78350F';
  ctx.font = 'italic bold 19px Georgia, "Times New Roman", serif';
  ctx.fillText(`"${BRAND_TAGLINE}"`, 120, 2056);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
  ctx.fillText(BRAND_PHILOSOPHY, 1480, 2056);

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
