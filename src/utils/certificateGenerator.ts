import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { MASTER_RANK_META, RANK_TIERS, RankTierId } from '../data/rankSystem';
import { AppUserState } from '../types/curriculum';
import { triggerHtmlDownload } from './downloadNotes';

export type CertificateTierId = RankTierId | 'grand';

export interface RankCertificateRecord {
  id: CertificateTierId;
  title: string;
  subtitle: string;
  rankDisplay: string;
  rangeLabel: string;
  isGrandCertificate: boolean;
  unlocked: boolean;
  completedLevels: number;
  totalLevels: number;
  progressPercent: number;
  totalTopicsCompleted: number;
  totalTopicsTarget: number;
  studentName: string;
  rollId: string;
  verificationId: string;
  completionDateLabel: string;
  accentHex: string;
  secondaryHex: string;
  badgeText: string;
}

export function generateCertificateVerificationId(
  rollId: string,
  certId: CertificateTierId,
): string {
  const input = `${(rollId || 'BHARATIAS').trim().toUpperCase()}::${certId.toUpperCase()}::MRS-OPENDESK`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const codeMap: Record<CertificateTierId, string> = {
    gold: 'GLD',
    platinum: 'PLT',
    diamond: 'DMD',
    heroic: 'HRC',
    master: 'MST',
    grand: 'APEX',
  };
  return `MRS-${codeMap[certId]}-${hex}`;
}

function formatIsoDateLabel(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getLatestCompletedDate(
  records: Array<{ completed: boolean; completedAt?: string }>,
): string | undefined {
  let latestMs = 0;
  let latestIso: string | undefined;
  for (const rec of records) {
    if (!rec.completed || !rec.completedAt) continue;
    const ms = Date.parse(rec.completedAt);
    if (Number.isFinite(ms) && ms >= latestMs) {
      latestMs = ms;
      latestIso = rec.completedAt;
    }
  }
  return latestIso;
}

export function computeRankCertificates(
  userState: AppUserState,
  studentName: string,
  rollId: string,
  adminPreview = false,
): RankCertificateRecord[] {
  const safeName = studentName.trim() || 'UPSC Aspirant';
  const safeRoll = rollId.trim() || 'IAS-CADRE';

  const tierTheme: Record<
    CertificateTierId,
    { accentHex: string; secondaryHex: string; badgeText: string }
  > = {
    gold: { accentHex: '#B45309', secondaryHex: '#FCD34D', badgeText: 'RANK I · GOLD HONORS' },
    platinum: { accentHex: '#475569', secondaryHex: '#CBD5E1', badgeText: 'RANK II · PLATINUM HONORS' },
    diamond: { accentHex: '#0369A1', secondaryHex: '#7DD3FC', badgeText: 'RANK III · DIAMOND HONORS' },
    heroic: { accentHex: '#9F1239', secondaryHex: '#FDA4AF', badgeText: 'RANK IV · HEROIC HONORS' },
    master: { accentHex: '#78350F', secondaryHex: '#FBBF24', badgeText: 'RANK V · APEX MASTER' },
    grand: { accentHex: '#D97706', secondaryHex: '#FDE68A', badgeText: 'ALL-INDIA GRAND SCHOLAR' },
  };

  const results: RankCertificateRecord[] = [];
  let allCoreLevelsDone = 0;

  for (const tier of RANK_TIERS) {
    const totalLevels = tier.maxLevel - tier.minLevel + 1;
    const tierRecords: Array<{ completed: boolean; completedAt?: string }> = [];
    let completedLevels = 0;

    for (let lvl = tier.minLevel; lvl <= tier.maxLevel; lvl += 1) {
      const rec = userState.dayProgress[lvl];
      if (rec?.completed) {
        completedLevels += 1;
        allCoreLevelsDone += 1;
        tierRecords.push(rec);
      }
    }

    const unlocked = completedLevels === totalLevels || adminPreview;
    const latestIso = getLatestCompletedDate(tierRecords);
    const theme = tierTheme[tier.id];

    results.push({
      id: tier.id,
      title: `${tier.name} Completion Certificate`,
      subtitle: tier.description,
      rankDisplay: tier.name,
      rangeLabel: tier.levelRangeLabel,
      isGrandCertificate: false,
      unlocked,
      completedLevels,
      totalLevels,
      progressPercent: Math.round((completedLevels / totalLevels) * 100),
      totalTopicsCompleted: completedLevels * 3,
      totalTopicsTarget: totalLevels * 3,
      studentName: safeName,
      rollId: safeRoll,
      verificationId: generateCertificateVerificationId(safeRoll, tier.id),
      completionDateLabel: formatIsoDateLabel(latestIso),
      ...theme,
    });
  }

  // Master Rank (Master 1–5)
  const masterRecords: Array<{ completed: boolean; completedAt?: string }> = [];
  let completedMaster = 0;
  for (let m = 1; m <= 5; m += 1) {
    const rec = userState.masterProgress[m];
    if (rec?.completed) {
      completedMaster += 1;
      masterRecords.push(rec);
    }
  }
  const masterUnlocked = completedMaster === 5 || adminPreview;
  results.push({
    id: 'master',
    title: 'Master Rank (Apex) Completion Certificate',
    subtitle: MASTER_RANK_META.description,
    rankDisplay: MASTER_RANK_META.name,
    rangeLabel: MASTER_RANK_META.levelRangeLabel,
    isGrandCertificate: false,
    unlocked: masterUnlocked,
    completedLevels: completedMaster,
    totalLevels: 5,
    progressPercent: Math.round((completedMaster / 5) * 100),
    totalTopicsCompleted: completedMaster,
    totalTopicsTarget: 5,
    studentName: safeName,
    rollId: safeRoll,
    verificationId: generateCertificateVerificationId(safeRoll, 'master'),
    completionDateLabel: formatIsoDateLabel(getLatestCompletedDate(masterRecords)),
    ...tierTheme.master,
  });

  // Top-Most Grand Completion Certificate (All 730 Levels + All 5 Master Levels)
  const grandTotalLevels = 735;
  const grandCompletedLevels = allCoreLevelsDone + completedMaster;
  const grandUnlocked = (allCoreLevelsDone === 730 && completedMaster === 5) || adminPreview;
  const grandLatestIso = getLatestCompletedDate([...Object.values(userState.dayProgress), ...masterRecords]);

  results.unshift({
    id: 'grand',
    title: 'Grand Scholar — Apex UPSC Mastery Certificate',
    subtitle:
      'Top-Most Institutional Distinction awarded upon completing 100% of all 730 curriculum levels (2,190 subject units) and all 5 Master Rank full-syllabus simulations.',
    rankDisplay: 'Grand Scholar · All 5 Ranks Mastered',
    rangeLabel: 'Levels 1–730 + Master 1–5',
    isGrandCertificate: true,
    unlocked: grandUnlocked,
    completedLevels: grandCompletedLevels,
    totalLevels: grandTotalLevels,
    progressPercent: Math.round((grandCompletedLevels / grandTotalLevels) * 100),
    totalTopicsCompleted: allCoreLevelsDone * 3 + completedMaster,
    totalTopicsTarget: 730 * 3 + 5,
    studentName: safeName,
    rollId: safeRoll,
    verificationId: generateCertificateVerificationId(safeRoll, 'grand'),
    completionDateLabel: formatIsoDateLabel(grandLatestIso),
    ...tierTheme.grand,
  });

  return results;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildCertificateHtml(cert: RankCertificateRecord): {
  filename: string;
  html: string;
} {
  const slug = cert.id === 'grand' ? 'Grand-Scholar-Apex' : cert.id.toUpperCase();
  const filename = `BharatIAS-Certificate-${slug}-${cert.rollId.replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  const bgTop = cert.isGrandCertificate ? '#070B14' : '#0F172A';
  const bgBottom = cert.isGrandCertificate ? '#141B2D' : '#1E293B';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cert.title)} — ${escapeHtml(cert.studentName)}</title>
  <style>
    @page { size: landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #0b0f17;
      font-family: Georgia, 'Times New Roman', serif;
      color: #f8fafc;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .frame {
      width: 100%;
      max-width: 1040px;
      background: linear-gradient(145deg, ${bgTop} 0%, ${bgBottom} 100%);
      border: 6px double ${cert.secondaryHex};
      border-radius: 18px;
      padding: 36px 42px;
      position: relative;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
    }
    .inner-rule {
      border: 1px solid rgba(252, 211, 77, 0.35);
      border-radius: 12px;
      padding: 28px 32px;
      text-align: center;
    }
    .brand {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.2em;
      color: ${cert.secondaryHex};
      text-transform: uppercase;
    }
    .philosophy {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11px;
      letter-spacing: 0.14em;
      color: #cbd5e1;
      text-transform: uppercase;
      margin-top: 4px;
    }
    .pill {
      display: inline-block;
      margin-top: 16px;
      padding: 5px 16px;
      border-radius: 999px;
      border: 1px solid ${cert.secondaryHex};
      background: rgba(180, 83, 9, 0.22);
      color: ${cert.secondaryHex};
      font-family: ui-monospace, Menlo, monospace;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.12em;
    }
    h1 {
      font-size: 32px;
      margin: 16px 0 8px;
      color: #ffffff;
      letter-spacing: 0.02em;
    }
    .certify-text {
      font-size: 14px;
      color: #cbd5e1;
      margin: 12px 0 4px;
    }
    .candidate-name {
      font-size: 38px;
      font-weight: 800;
      color: ${cert.secondaryHex};
      margin: 8px 0 4px;
      border-bottom: 1px solid rgba(252, 211, 77, 0.45);
      display: inline-block;
      padding: 0 28px 6px;
    }
    .roll-line {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 12px;
      color: #e2e8f0;
      margin-top: 6px;
    }
    .body-copy {
      max-width: 760px;
      margin: 16px auto;
      font-size: 15px;
      line-height: 1.65;
      color: #e2e8f0;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin-top: 22px;
      text-align: left;
    }
    .meta-card {
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid rgba(252, 211, 77, 0.25);
      border-radius: 10px;
      padding: 12px 14px;
    }
    .meta-label {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10px;
      text-transform: uppercase;
      color: #94a3b8;
      font-weight: 700;
    }
    .meta-val {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 700;
      color: #f8fafc;
      margin-top: 4px;
      word-break: break-word;
    }
    .footer-bar {
      margin-top: 24px;
      padding-top: 14px;
      border-top: 1px solid rgba(252, 211, 77, 0.28);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11px;
      color: #cbd5e1;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .frame { box-shadow: none; }
    }
  </style>
</head>
<body>
  <main class="frame">
    <div class="inner-rule">
      <div class="brand">${escapeHtml(COMPANY_NAME)}</div>
      <div class="philosophy">${escapeHtml(BRAND_PHILOSOPHY)}</div>
      <div class="pill">${escapeHtml(cert.badgeText)}</div>

      <h1>${escapeHtml(cert.title)}</h1>
      <p class="certify-text">This official academic distinction is proudly conferred upon</p>
      <div class="candidate-name">${escapeHtml(cert.studentName)}</div>
      <div class="roll-line">Candidate Roll ID: <strong>${escapeHtml(cert.rollId)}</strong></div>

      <p class="body-copy">
        For successfully completing <strong>${escapeHtml(cert.rankDisplay)}</strong>
        (${escapeHtml(cert.rangeLabel)}) in <strong>BharatIAS OpenDesk</strong>, fulfilling
        <strong>${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget}</strong> UPSC Civil Services curriculum units with verified academic discipline.
      </p>

      <div class="meta-grid">
        <div class="meta-card">
          <div class="meta-label">Verification ID</div>
          <div class="meta-val">${escapeHtml(cert.verificationId)}</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Completion Date</div>
          <div class="meta-val">${escapeHtml(cert.completionDateLabel)}</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Topics Verified</div>
          <div class="meta-val">${cert.totalTopicsCompleted} Topics (${cert.completedLevels}/${cert.totalLevels} Levels)</div>
        </div>
      </div>

      <div class="footer-bar">
        <span><strong>${escapeHtml(COMPANY_NAME)}</strong> • BharatIAS OpenDesk</span>
        <span>&ldquo;${escapeHtml(BRAND_TAGLINE)}&rdquo;</span>
      </div>
    </div>
  </main>
</body>
</html>`;

  return { filename, html };
}

export function triggerCertificateHtmlDownload(cert: RankCertificateRecord): void {
  const { filename, html } = buildCertificateHtml(cert);
  triggerHtmlDownload(filename, html);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
  return currentY;
}

export async function downloadCertificatePng(cert: RankCertificateRecord): Promise<void> {
  if (typeof document === 'undefined') return;
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1800;
  canvas.height = 1260;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    triggerCertificateHtmlDownload(cert);
    return;
  }

  // Luxury dark obsidian / administrative navy background gradient
  const grad = ctx.createLinearGradient(0, 0, 1800, 1260);
  if (cert.isGrandCertificate) {
    grad.addColorStop(0, '#050810');
    grad.addColorStop(0.5, '#0F172A');
    grad.addColorStop(1, '#1A1407');
  } else {
    grad.addColorStop(0, '#0B1120');
    grad.addColorStop(1, '#1E293B');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1800, 1260);

  // Outer gold/metallic frame + subtle inner hairline rule
  ctx.strokeStyle = cert.secondaryHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(44, 44, 1712, 1172);
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 68, 1664, 1124);

  ctx.textAlign = 'center';

  // Top M.R.S. Organization header & philosophy
  ctx.fillStyle = cert.secondaryHex;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(COMPANY_NAME, 900, 145);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${BRAND_PHILOSOPHY.toUpperCase()}  •  BHARATIAS OPENDESK`, 900, 182);

  // Badge pill
  ctx.fillStyle = 'rgba(180, 83, 9, 0.28)';
  ctx.fillRect(640, 216, 520, 44);
  ctx.strokeStyle = cert.secondaryHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(640, 216, 520, 44);
  ctx.fillStyle = cert.secondaryHex;
  ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
  ctx.fillText(cert.badgeText, 900, 246);

  // Certificate Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 52px Georgia, "Times New Roman", serif';
  ctx.fillText(cert.title, 900, 345);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '24px Georgia, "Times New Roman", serif';
  ctx.fillText('This official academic distinction is proudly conferred upon', 900, 415);

  // Student Name
  ctx.fillStyle = cert.secondaryHex;
  ctx.font = 'bold 64px Georgia, "Times New Roman", serif';
  ctx.fillText(cert.studentName, 900, 505);

  // Gold underline beneath student name
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(460, 530);
  ctx.lineTo(1340, 530);
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 22px ui-monospace, Menlo, monospace';
  ctx.fillText(`CANDIDATE ROLL ID: ${cert.rollId}`, 900, 575);

  // Body description
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '26px Georgia, "Times New Roman", serif';
  const bodyCopy = `For successfully completing ${cert.rankDisplay} (${cert.rangeLabel}) with ${cert.totalTopicsCompleted} of ${cert.totalTopicsTarget} UPSC Civil Services study units verified across BharatIAS OpenDesk.`;
  wrapCanvasText(ctx, bodyCopy, 900, 650, 1280, 40);

  // Three crisp verification metadata boxes
  const cards: Array<[string, string]> = [
    ['VERIFICATION ID', cert.verificationId],
    ['COMPLETION DATE', cert.completionDateLabel],
    ['TOPICS COMPLETED', `${cert.totalTopicsCompleted} Units (${cert.completedLevels}/${cert.totalLevels} Levels)`],
  ];
  const cardW = 460;
  const startX = 160;
  const gap = 50;
  cards.forEach(([label, val], idx) => {
    const cx = startX + idx * (cardW + gap);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(cx, 820, cardW, 130);
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, 820, cardW, 130);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
    ctx.fillText(label, cx + 26, 862);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(val, cx + 26, 912);
  });

  // Official footer motto
  ctx.strokeStyle = 'rgba(252, 211, 77, 0.25)';
  ctx.beginPath();
  ctx.moveTo(120, 1055);
  ctx.lineTo(1680, 1055);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${COMPANY_NAME}  •  Verified Official Academic Credential`, 130, 1118);

  ctx.textAlign = 'right';
  ctx.fillStyle = cert.secondaryHex;
  ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
  ctx.fillText(`"${BRAND_TAGLINE}"`, 1670, 1118);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1),
  );
  if (!blob) {
    triggerCertificateHtmlDownload(cert);
    return;
  }

  const slug = cert.id === 'grand' ? 'Grand-Scholar-Apex' : cert.id.toUpperCase();
  const filename = `BharatIAS-Certificate-${slug}-${cert.rollId.replace(/[^a-zA-Z0-9_-]/g, '')}.png`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
