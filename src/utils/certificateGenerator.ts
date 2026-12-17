import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { MASTER_RANK_META, RANK_TIERS, RankTierId } from '../data/rankSystem';
import { AppUserState } from '../types/curriculum';
import { triggerHtmlDownload } from './downloadNotes';

import { sanitizeAssetUrl } from './security';

export const FOUNDER_SIGNATURE_PATH = '/assets/founder-signature.png';

export type CertificateTierId = RankTierId | 'grand';

export interface CertificateVisualTheme {
  bgBase: string;
  bgEdge: string;
  glowRgba: string;
  primaryHex: string;
  lightHex: string;
  pillLabel: string;
  heroTitle: 'CERTIFICATE OF MASTERY' | 'GRAND SCHOLAR CERTIFICATE';
}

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
  theme: CertificateVisualTheme;
}

export const CERTIFICATE_THEMES: Record<CertificateTierId, CertificateVisualTheme> = {
  gold: {
    bgBase: '#0B0F19',
    bgEdge: '#15120A',
    glowRgba: 'rgba(212, 175, 55, 0.14)',
    primaryHex: '#D4AF37',
    lightHex: '#F5E6B3',
    pillLabel: 'GOLD TIER · 180 LEVELS',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  platinum: {
    bgBase: '#0D1117',
    bgEdge: '#161C24',
    glowRgba: 'rgba(203, 213, 225, 0.14)',
    primaryHex: '#CBD5E1',
    lightHex: '#F1F5F9',
    pillLabel: 'PLATINUM TIER · 240 LEVELS',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  diamond: {
    bgBase: '#070E1A',
    bgEdge: '#0B1A2E',
    glowRgba: 'rgba(56, 189, 248, 0.14)',
    primaryHex: '#38BDF8',
    lightHex: '#BAE6FD',
    pillLabel: 'DIAMOND TIER · 150 LEVELS',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  heroic: {
    bgBase: '#110D0F',
    bgEdge: '#1F1413',
    glowRgba: 'rgba(226, 160, 107, 0.14)',
    primaryHex: '#E2A06B',
    lightHex: '#FDE6C4',
    pillLabel: 'HEROIC TIER · 160 LEVELS',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  master: {
    bgBase: '#0B0A1A',
    bgEdge: '#17112B',
    glowRgba: 'rgba(192, 132, 252, 0.15)',
    primaryHex: '#C084FC',
    lightHex: '#F3D99B',
    pillLabel: 'MASTER RANK · 5 APEX LEVELS',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  grand: {
    bgBase: '#050507',
    bgEdge: '#120F07',
    glowRgba: 'rgba(212, 175, 55, 0.18)',
    primaryHex: '#D4AF37',
    lightHex: '#FFF3C4',
    pillLabel: 'ALL-INDIA GRAND SCHOLAR · 735 LEVELS',
    heroTitle: 'GRAND SCHOLAR CERTIFICATE',
  },
};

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
    const theme = CERTIFICATE_THEMES[tier.id];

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
      accentHex: theme.primaryHex,
      secondaryHex: theme.lightHex,
      badgeText: theme.pillLabel,
      theme,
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
  const masterTheme = CERTIFICATE_THEMES.master;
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
    accentHex: masterTheme.primaryHex,
    secondaryHex: masterTheme.lightHex,
    badgeText: masterTheme.pillLabel,
    theme: masterTheme,
  });

  // Top-Most Grand Completion Certificate (All 730 Levels + All 5 Master Levels)
  const grandTotalLevels = 735;
  const grandCompletedLevels = allCoreLevelsDone + completedMaster;
  const grandUnlocked = (allCoreLevelsDone === 730 && completedMaster === 5) || adminPreview;
  const grandLatestIso = getLatestCompletedDate([
    ...Object.values(userState.dayProgress),
    ...masterRecords,
  ]);
  const grandTheme = CERTIFICATE_THEMES.grand;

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
    accentHex: grandTheme.primaryHex,
    secondaryHex: grandTheme.lightHex,
    badgeText: grandTheme.pillLabel,
    theme: grandTheme,
  });

  return results;
}

export function buildAchievementShareText(cert: RankCertificateRecord): string {
  return `Proud to earn the ${cert.rankDisplay} (${cert.rangeLabel}) credential on BharatIAS OpenDesk by ${COMPANY_NAME}! Completed ${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget} UPSC curriculum units with Deep 8-Part Notes & Exam Checks. Verification ID: ${cert.verificationId} — https://bharatias-opendesk.vercel.app`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSealSvgMarkup(primaryHex: string, lightHex: string): string {
  return `<svg viewBox="0 0 120 120" width="96" height="96" aria-hidden="true">
    <defs>
      <radialGradient id="mrsSealGrad" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="${lightHex}" stop-opacity="0.32" />
        <stop offset="100%" stop-color="${primaryHex}" stop-opacity="0.06" />
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="54" fill="url(#mrsSealGrad)" stroke="${primaryHex}" stroke-width="2.2" />
    <circle cx="60" cy="60" r="46" fill="none" stroke="${lightHex}" stroke-width="1" stroke-dasharray="3 3" />
    <circle cx="60" cy="60" r="35" fill="none" stroke="${primaryHex}" stroke-width="1.2" opacity="0.8" />
    <path d="M22,62 A38,38 0 0,0 44,94" fill="none" stroke="${lightHex}" stroke-width="1.6" stroke-linecap="round" opacity="0.85" />
    <path d="M98,62 A38,38 0 0,1 76,94" fill="none" stroke="${lightHex}" stroke-width="1.6" stroke-linecap="round" opacity="0.85" />
    <polygon points="60,21 62.6,27.5 69.5,27.8 64.1,32.1 65.9,38.8 60,34.9 54.1,38.8 55.9,32.1 50.5,27.8 57.4,27.5" fill="${lightHex}" />
    <text x="60" y="57" text-anchor="middle" fill="${lightHex}" font-family="ui-monospace, Menlo, monospace" font-size="11" font-weight="800" letter-spacing="1.5">M.R.S.</text>
    <text x="60" y="71" text-anchor="middle" fill="${primaryHex}" font-family="ui-monospace, Menlo, monospace" font-size="7.5" font-weight="800" letter-spacing="1.2">VERIFIED</text>
    <text x="60" y="88" text-anchor="middle" fill="${lightHex}" font-family="system-ui, sans-serif" font-size="6.5" font-weight="700" letter-spacing="1">OPENDESK</text>
  </svg>`;
}

export function buildCertificateHtml(
  cert: RankCertificateRecord,
  embeddedSignatureDataUrl?: string,
): {
  filename: string;
  html: string;
} {
  const slug = cert.id === 'grand' ? 'Grand-Scholar-Apex' : cert.id.toUpperCase();
  const filename = `BharatIAS-Certificate-${slug}-${cert.rollId.replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  const { bgBase, bgEdge, glowRgba, primaryHex, lightHex, pillLabel, heroTitle } = cert.theme;
  const watermarkSvg = cert.isGrandCertificate
    ? `<svg viewBox="0 0 400 400" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:440px;height:440px;opacity:0.06;pointer-events:none;" aria-hidden="true">
        <circle cx="200" cy="200" r="190" fill="none" stroke="${primaryHex}" stroke-width="1.2" stroke-dasharray="6 4"/>
        <circle cx="200" cy="200" r="158" fill="none" stroke="${lightHex}" stroke-width="1"/>
        <circle cx="200" cy="200" r="126" fill="none" stroke="${primaryHex}" stroke-width="1.2" stroke-dasharray="3 5"/>
        <circle cx="200" cy="200" r="94" fill="none" stroke="${lightHex}" stroke-width="1"/>
       </svg>`
    : '';

  const safeAssetSig = sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH) ?? FOUNDER_SIGNATURE_PATH;
  const sigMarkup = embeddedSignatureDataUrl
    ? `<div class="sig-rule"><img src="${embeddedSignatureDataUrl}" alt="NS Sohel Mahiniyaz signature" class="sig-img" /></div>`
    : `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;" aria-hidden="true">
         <defs>
           <filter id="htmlSigTint">
             <feFlood flood-color="${lightHex}" result="flood" />
             <feComposite in="flood" in2="SourceAlpha" operator="in" />
           </filter>
         </defs>
       </svg>
       <div class="sig-rule">
         <img src="${escapeHtml(safeAssetSig)}" alt="NS Sohel Mahiniyaz signature" class="sig-img" style="filter:url(#htmlSigTint);" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-block';" />
         <span class="sig-name" style="display:none;border-bottom:none;padding-bottom:0;">NS Sohel Mahiniyaz</span>
       </div>`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cert.title)} — ${escapeHtml(cert.studentName)}</title>
  <style>
    @page { size: landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #05070d;
      font-family: Georgia, 'Times New Roman', serif;
      color: #f8fafc;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .frame {
      width: 100%;
      max-width: 1080px;
      background: radial-gradient(circle at 50% 25%, ${glowRgba}, transparent 68%), linear-gradient(145deg, ${bgBase} 0%, ${bgEdge} 100%);
      border: 4px solid ${primaryHex};
      border-radius: 16px;
      padding: 22px;
      position: relative;
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65);
    }
    .inner-rule {
      border: 1px solid ${lightHex}55;
      border-radius: 10px;
      padding: 32px 40px;
      text-align: center;
      position: relative;
      overflow: hidden;
    }
    .corner {
      position: absolute;
      width: 22px;
      height: 22px;
      border-color: ${lightHex};
      border-style: solid;
      opacity: 0.85;
    }
    .corner-tl { top: 12px; left: 12px; border-width: 2px 0 0 2px; }
    .corner-tr { top: 12px; right: 12px; border-width: 2px 2px 0 0; }
    .corner-bl { bottom: 12px; left: 12px; border-width: 0 0 2px 2px; }
    .corner-br { bottom: 12px; right: 12px; border-width: 0 2px 2px 0; }
    .issuer {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.24em;
      color: ${lightHex};
      text-transform: uppercase;
    }
    .sub-issuer {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10px;
      letter-spacing: 0.16em;
      color: #94a3b8;
      text-transform: uppercase;
      margin-top: 5px;
    }
    .pill {
      display: inline-block;
      margin-top: 14px;
      padding: 5px 16px;
      border-radius: 999px;
      border: 1px solid ${primaryHex};
      background: ${glowRgba};
      color: ${lightHex};
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.14em;
    }
    h1 {
      font-size: 34px;
      margin: 18px 0 10px;
      color: #ffffff;
      letter-spacing: 0.08em;
      font-weight: 700;
    }
    .taper-divider {
      height: 1.5px;
      width: 280px;
      margin: 0 auto 18px;
      background: linear-gradient(90deg, transparent, ${primaryHex}, ${lightHex}, ${primaryHex}, transparent);
    }
    .presented {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.22em;
      color: #94a3b8;
      text-transform: uppercase;
    }
    .candidate-name {
      font-size: 42px;
      font-style: italic;
      font-weight: 700;
      color: ${lightHex};
      margin: 8px 0 4px;
      border-bottom: 1px solid ${primaryHex}77;
      display: inline-block;
      padding: 0 32px 6px;
    }
    .roll-line {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 12px;
      color: #cbd5e1;
      margin-top: 8px;
    }
    .citation {
      max-width: 740px;
      margin: 16px auto 0;
      font-size: 14.5px;
      line-height: 1.65;
      color: #e2e8f0;
    }
    .cred-strip {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 20px;
      margin-top: 26px;
      padding-top: 18px;
      border-top: 1px solid rgba(148, 163, 184, 0.22);
    }
    .cred-left { text-align: left; }
    .cred-right { text-align: right; }
    .cred-label {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 9.5px;
      letter-spacing: 0.14em;
      color: #94a3b8;
      text-transform: uppercase;
    }
    .cred-value {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 700;
      color: #f8fafc;
      margin-top: 3px;
    }
    .sig-wrap {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .sig-rule {
      border-bottom: 1px solid ${primaryHex}88;
      padding-bottom: 4px;
      min-width: 180px;
      display: inline-flex;
      justify-content: flex-end;
      align-items: flex-end;
    }
    .sig-img {
      height: 52px;
      width: auto;
      max-width: 220px;
      object-fit: contain;
      display: block;
    }
    .sig-name {
      font-size: 24px;
      font-style: italic;
      font-weight: 700;
      color: ${lightHex};
      padding-bottom: 4px;
      border-bottom: 1px solid ${primaryHex}88;
      display: inline-block;
    }
    .sig-title {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10px;
      color: #cbd5e1;
      margin-top: 5px;
    }
    .footer-bar {
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px solid ${primaryHex}44;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10px;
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
      ${watermarkSvg}
      <span class="corner corner-tl"></span>
      <span class="corner corner-tr"></span>
      <span class="corner corner-bl"></span>
      <span class="corner corner-br"></span>

      <div class="issuer">${escapeHtml(COMPANY_NAME)}</div>
      <div class="sub-issuer">BHARATIAS OPENDESK · OFFICIAL ACADEMIC CREDENTIAL</div>
      <div class="pill">${escapeHtml(pillLabel)}</div>

      <h1>${escapeHtml(heroTitle)}</h1>
      <div class="taper-divider"></div>

      <div class="presented">THIS IS PROUDLY PRESENTED TO</div>
      <div class="candidate-name">${escapeHtml(cert.studentName)}</div>
      <div class="roll-line">Roll ID: <strong>${escapeHtml(cert.rollId)}</strong></div>

      <p class="citation">
        For successfully completing <strong>${escapeHtml(cert.rankDisplay)}</strong> (${escapeHtml(cert.rangeLabel)}),
        fulfilling all Deep 8-Part UPSC Notes, Prelims/Mains Quick Exam Checks, and
        <strong>${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget}</strong> verified academic units.
      </p>

      <div class="cred-strip">
        <div class="cred-left">
          <div class="cred-label">Completion Date</div>
          <div class="cred-value">${escapeHtml(cert.completionDateLabel)}</div>
          <div class="cred-label" style="margin-top:10px;">Verified Scope</div>
          <div class="cred-value">${cert.completedLevels}/${cert.totalLevels} Levels · ${cert.totalTopicsCompleted} Topics</div>
        </div>

        <div>${buildSealSvgMarkup(primaryHex, lightHex)}</div>

        <div class="cred-right">
          <div class="sig-wrap">
            ${sigMarkup}
            <div class="sig-title">Founder · M.R.S. Minds Reimagining Society</div>
          </div>
        </div>
      </div>

      <div class="footer-bar">
        <span>Verification ID: <strong style="color:${lightHex};">${escapeHtml(cert.verificationId)}</strong></span>
        <span>&ldquo;${escapeHtml(BRAND_TAGLINE)}&rdquo;</span>
        <span>${escapeHtml(BRAND_PHILOSOPHY)}</span>
      </div>
    </div>
  </main>
</body>
</html>`;

  return { filename, html };
}

export async function loadTintedSignatureCanvas(
  accentHex: string,
): Promise<HTMLCanvasElement | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const safePath = sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH);
  if (!safePath) return null;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Signature image not found'));
      el.src = safePath;
    });
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return null;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return null;

    octx.drawImage(img, 0, 0, w, h);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = accentHex;
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = 'source-over';
    return off;
  } catch {
    return null;
  }
}

export async function triggerCertificateHtmlDownload(
  cert: RankCertificateRecord,
): Promise<void> {
  const sigCanvas = await loadTintedSignatureCanvas(cert.theme.lightHex);
  const embeddedSignatureDataUrl = sigCanvas ? sigCanvas.toDataURL('image/png') : undefined;
  const { filename, html } = buildCertificateHtml(cert, embeddedSignatureDataUrl);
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

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  arm: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + arm);
  ctx.lineTo(x, y);
  ctx.lineTo(x + arm, y);
  // Top-right
  ctx.moveTo(x + w - arm, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + arm);
  // Bottom-left
  ctx.moveTo(x, y + h - arm);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + arm, y + h);
  // Bottom-right
  ctx.moveTo(x + w - arm, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - arm);
  ctx.stroke();
  ctx.restore();
}

function drawVectorMrsSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  primaryHex: string,
  lightHex: string,
): void {
  ctx.save();
  const sealGrad = ctx.createRadialGradient(cx, cy - 18, 6, cx, cy, 86);
  sealGrad.addColorStop(0, `${lightHex}44`);
  sealGrad.addColorStop(1, `${primaryHex}10`);

  // Outer medallion
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Concentric dotted ring
  ctx.beginPath();
  ctx.setLineDash([5, 5]);
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.strokeStyle = lightHex;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner circle
  ctx.beginPath();
  ctx.arc(cx, cy, 55, 0, Math.PI * 2);
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Laurel arcs
  ctx.strokeStyle = lightHex;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, Math.PI * 0.62, Math.PI * 0.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 62, Math.PI * 0.08, Math.PI * 0.38);
  ctx.stroke();

  // Top 5-point crest star
  ctx.fillStyle = lightHex;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 12 : 5;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * r;
    const py = cy - 42 + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = lightHex;
  ctx.font = 'bold 18px ui-monospace, Menlo, monospace';
  ctx.fillText('M.R.S.', cx, cy - 2);

  ctx.fillStyle = primaryHex;
  ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
  ctx.fillText('VERIFIED', cx, cy + 19);

  ctx.fillStyle = lightHex;
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText('OPENDESK', cx, cy + 44);
  ctx.restore();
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

  const { bgBase, bgEdge, glowRgba, primaryHex, lightHex, pillLabel, heroTitle } = cert.theme;

  // Obsidian / Luxury background gradient + soft top-center foil glow
  const grad = ctx.createLinearGradient(0, 0, 1800, 1260);
  grad.addColorStop(0, bgBase);
  grad.addColorStop(1, bgEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1800, 1260);

  const glow = ctx.createRadialGradient(900, 360, 40, 900, 360, 820);
  glow.addColorStop(0, glowRgba);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1800, 1260);

  // Geometric guilloché watermark rings for Grand Scholar Apex Certificate
  if (cert.isGrandCertificate) {
    ctx.save();
    ctx.strokeStyle = primaryHex;
    ctx.globalAlpha = 0.08;
    [220, 290, 360, 430].forEach((radius, idx) => {
      ctx.beginPath();
      if (idx % 2 === 0) ctx.setLineDash([10, 8]);
      else ctx.setLineDash([]);
      ctx.arc(900, 620, radius, 0, Math.PI * 2);
      ctx.lineWidth = 1.8;
      ctx.stroke();
    });
    ctx.restore();
  }

  // Outer double metallic border + corner filigree brackets
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 7;
  ctx.strokeRect(42, 42, 1716, 1176);

  ctx.strokeStyle = `${lightHex}55`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(66, 66, 1668, 1128);

  drawCornerBrackets(ctx, 88, 88, 1624, 1084, 34, lightHex);

  ctx.textAlign = 'center';

  // Top Header Bar
  ctx.fillStyle = lightHex;
  ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
  ctx.fillText('M.R.S.  ·  MINDS REIMAGINING SOCIETY', 900, 146);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 16px ui-monospace, Menlo, monospace';
  ctx.fillText('BHARATIAS OPENDESK  ·  OFFICIAL ACADEMIC CREDENTIAL', 900, 180);

  // Rank Badge Pill
  ctx.fillStyle = glowRgba;
  ctx.fillRect(620, 206, 560, 42);
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(620, 206, 560, 42);
  ctx.fillStyle = lightHex;
  ctx.font = 'bold 18px ui-monospace, Menlo, monospace';
  ctx.fillText(pillLabel, 900, 234);

  // Hero Display Title + Tapered Metallic Divider
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 54px Georgia, "Times New Roman", serif';
  ctx.fillText(heroTitle, 900, 326);

  const divGrad = ctx.createLinearGradient(620, 354, 1180, 354);
  divGrad.addColorStop(0, 'transparent');
  divGrad.addColorStop(0.5, lightHex);
  divGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(620, 354);
  ctx.lineTo(1180, 354);
  ctx.stroke();

  // Recipient Block
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('THIS IS PROUDLY PRESENTED TO', 900, 412);

  ctx.fillStyle = lightHex;
  ctx.font = 'italic bold 68px Georgia, "Times New Roman", serif';
  ctx.fillText(cert.studentName, 900, 502);

  ctx.strokeStyle = `${primaryHex}99`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(460, 526);
  ctx.lineTo(1340, 526);
  ctx.stroke();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 21px ui-monospace, Menlo, monospace';
  ctx.fillText(`Roll ID: ${cert.rollId}`, 900, 570);

  // Concise 2-line Achievement Statement
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '25px Georgia, "Times New Roman", serif';
  const citation = `For successfully completing ${cert.rankDisplay} (${cert.rangeLabel}), fulfilling all Deep 8-Part UPSC Notes, Prelims/Mains Quick Exam Checks, and ${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget} verified study units.`;
  wrapCanvasText(ctx, citation, 900, 646, 1300, 40);

  // Bottom Credential Strip Divider
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(140, 775);
  ctx.lineTo(1660, 775);
  ctx.stroke();

  // Left Column: Completion Date + Total Levels / Topics Completed
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText('COMPLETION DATE', 150, 838);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(cert.completionDateLabel, 150, 874);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText('VERIFIED PROGRESS', 150, 932);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${cert.completedLevels}/${cert.totalLevels} Levels · ${cert.totalTopicsCompleted} Topics`,
    150,
    968,
  );

  // Center Column: Embossed Vector M.R.S. Official Seal
  drawVectorMrsSeal(ctx, 900, 895, primaryHex, lightHex);

  // Right Column: Tinted Real Founder Signature Image (or stylized fallback if asset not yet uploaded)
  const sigCanvas = await loadTintedSignatureCanvas(lightHex);
  if (sigCanvas) {
    const maxW = 360;
    const maxH = 92;
    const scale = Math.min(maxW / sigCanvas.width, maxH / sigCanvas.height);
    const drawW = Math.round(sigCanvas.width * scale);
    const drawH = Math.round(sigCanvas.height * scale);
    const drawX = Math.round(1440 - drawW / 2);
    const drawY = Math.round(894 - drawH - 10);
    ctx.drawImage(sigCanvas, drawX, drawY, drawW, drawH);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = lightHex;
    ctx.font = 'italic bold 38px Georgia, "Times New Roman", serif';
    ctx.fillText('NS Sohel Mahiniyaz', 1650, 876);
  }

  ctx.textAlign = 'right';
  ctx.strokeStyle = `${primaryHex}AA`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(1230, 894);
  ctx.lineTo(1650, 894);
  ctx.stroke();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('Founder · M.R.S. Minds Reimagining Society', 1650, 930);

  // Footer Verification Bar
  ctx.strokeStyle = `${primaryHex}55`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, 1058);
  ctx.lineTo(1680, 1058);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = lightHex;
  ctx.font = 'bold 18px ui-monospace, Menlo, monospace';
  ctx.fillText(`Verification ID: ${cert.verificationId}`, 130, 1114);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
  ctx.fillText(`"${BRAND_TAGLINE}"`, 900, 1114);

  ctx.textAlign = 'right';
  ctx.fillStyle = primaryHex;
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(BRAND_PHILOSOPHY, 1670, 1114);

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
