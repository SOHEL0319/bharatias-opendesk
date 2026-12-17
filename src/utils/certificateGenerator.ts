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
export const PRIMARY_LOGO_PATH = '/ias-opendesk-logo.png';
export const FALLBACK_LOGO_PATH = '/mrs-logo.png';

export type CertificateTierId = RankTierId | 'grand';

export interface CertificateVisualTheme {
  bgBase: string;
  bgEdge: string;
  glowRgba: string;
  primaryHex: string;
  foilMidHex: string;
  lightHex: string;
  pillLabel: string;
  ribbonLabel: string;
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
    glowRgba: 'rgba(212, 175, 55, 0.16)',
    primaryHex: '#D4AF37',
    foilMidHex: '#B8860B',
    lightHex: '#F5E6B3',
    pillLabel: 'GOLD TIER · 180 LEVELS',
    ribbonLabel: 'GOLD TIER · LEVELS 1–180',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  platinum: {
    bgBase: '#0D1117',
    bgEdge: '#161C24',
    glowRgba: 'rgba(203, 213, 225, 0.15)',
    primaryHex: '#CBD5E1',
    foilMidHex: '#94A3B8',
    lightHex: '#F1F5F9',
    pillLabel: 'PLATINUM TIER · 240 LEVELS',
    ribbonLabel: 'PLATINUM TIER · LEVELS 181–420',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  diamond: {
    bgBase: '#070E1A',
    bgEdge: '#0B1A2E',
    glowRgba: 'rgba(56, 189, 248, 0.16)',
    primaryHex: '#38BDF8',
    foilMidHex: '#0284C7',
    lightHex: '#BAE6FD',
    pillLabel: 'DIAMOND TIER · 150 LEVELS',
    ribbonLabel: 'DIAMOND TIER · LEVELS 421–570',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  heroic: {
    bgBase: '#110D0F',
    bgEdge: '#1F1413',
    glowRgba: 'rgba(226, 160, 107, 0.16)',
    primaryHex: '#E2A06B',
    foilMidHex: '#B45309',
    lightHex: '#FDE6C4',
    pillLabel: 'HEROIC TIER · 160 LEVELS',
    ribbonLabel: 'HEROIC TIER · LEVELS 571–730',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  master: {
    bgBase: '#0B0A1A',
    bgEdge: '#17112B',
    glowRgba: 'rgba(192, 132, 252, 0.16)',
    primaryHex: '#C084FC',
    foilMidHex: '#9333EA',
    lightHex: '#F3D99B',
    pillLabel: 'MASTER RANK · 5 APEX LEVELS',
    ribbonLabel: 'MASTER RANK · MASTER 1–5',
    heroTitle: 'CERTIFICATE OF MASTERY',
  },
  grand: {
    bgBase: '#050507',
    bgEdge: '#141007',
    glowRgba: 'rgba(212, 175, 55, 0.20)',
    primaryHex: '#D4AF37',
    foilMidHex: '#A67C00',
    lightHex: '#FFF3C4',
    pillLabel: 'ALL-INDIA GRAND SCHOLAR · 735 LEVELS',
    ribbonLabel: 'APEX UPSC MASTERY',
    heroTitle: 'GRAND SCHOLAR CERTIFICATE',
  },
};

/** Ornate scroll & floral acanthus filigree SVG paths inside a 0..76 corner box */
export const CORNER_FILIGREE_SIZE = 76;
export const CORNER_FILIGREE_PRIMARY_PATHS = [
  'M 4,4 L 4,58 C 4,42 12,33 22,33 C 29,33 34,38 34,44 C 34,50 28,53 23,50 C 19,48 19,41 24,39',
  'M 4,4 L 58,4 C 42,4 33,12 33,22 C 33,29 38,34 44,34 C 50,34 53,28 50,23 C 48,19 41,19 39,24',
  'M 10,10 C 26,10 34,20 34,32 C 34,20 44,10 64,10',
  'M 10,10 C 10,26 20,34 32,34 C 20,34 10,44 10,64',
  'M 14,14 Q 30,24 44,16 Q 24,30 16,44 Q 20,26 14,14 Z',
];
export const CORNER_FILIGREE_ACCENT_PATHS = [
  'M 4,24 Q 18,22 22,12',
  'M 24,4 Q 22,18 12,22',
  'M 46,6 C 54,6 60,10 66,4',
  'M 6,46 C 6,54 10,60 4,66',
];

/** Builds scalloped/notched rosette star polygon points for SVG seals */
export function buildScallopedSealPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  notches = 28,
): string {
  const total = notches * 2;
  const pts: string[] = [];
  for (let i = 0; i < total; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / notches;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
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

function buildCornerFiligreeSvgMarkup(
  position: 'tl' | 'tr' | 'bl' | 'br',
  primaryHex: string,
  lightHex: string,
): string {
  const transforms: Record<'tl' | 'tr' | 'bl' | 'br', string> = {
    tl: '',
    tr: `translate(${CORNER_FILIGREE_SIZE}, 0) scale(-1, 1)`,
    bl: `translate(0, ${CORNER_FILIGREE_SIZE}) scale(1, -1)`,
    br: `translate(${CORNER_FILIGREE_SIZE}, ${CORNER_FILIGREE_SIZE}) scale(-1, -1)`,
  };
  const posStyles: Record<'tl' | 'tr' | 'bl' | 'br', string> = {
    tl: 'top:6px;left:6px;',
    tr: 'top:6px;right:6px;',
    bl: 'bottom:6px;left:6px;',
    br: 'bottom:6px;right:6px;',
  };
  return `<svg viewBox="0 0 ${CORNER_FILIGREE_SIZE} ${CORNER_FILIGREE_SIZE}" width="54" height="54" style="position:absolute;${posStyles[position]}pointer-events:none;opacity:0.92;" aria-hidden="true">
    <g transform="${transforms[position]}" fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${CORNER_FILIGREE_PRIMARY_PATHS.map(
        (d) => `<path d="${d}" stroke="${lightHex}" stroke-width="1.35" />`,
      ).join('')}
      ${CORNER_FILIGREE_ACCENT_PATHS.map(
        (d) => `<path d="${d}" stroke="${primaryHex}" stroke-width="1.15" />`,
      ).join('')}
      <circle cx="14" cy="14" r="2.2" fill="${lightHex}" />
      <circle cx="34" cy="34" r="1.8" fill="${primaryHex}" />
    </g>
  </svg>`;
}

function buildScallopedRibbonSealSvgMarkup(
  primaryHex: string,
  foilMidHex: string,
  lightHex: string,
): string {
  const rosettePoints = buildScallopedSealPoints(70, 56, 48, 43.5, 28);
  return `<svg viewBox="0 0 140 142" width="114" height="116" aria-hidden="true">
    <defs>
      <linearGradient id="mrsRibbonL" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${foilMidHex}" />
        <stop offset="50%" stop-color="${primaryHex}" />
        <stop offset="100%" stop-color="#1E180B" />
      </linearGradient>
      <linearGradient id="mrsRibbonR" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${foilMidHex}" />
        <stop offset="50%" stop-color="${primaryHex}" />
        <stop offset="100%" stop-color="#1E180B" />
      </linearGradient>
      <radialGradient id="mrsRosetteGrad" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="${lightHex}" stop-opacity="0.45" />
        <stop offset="55%" stop-color="${primaryHex}" stop-opacity="0.22" />
        <stop offset="100%" stop-color="${foilMidHex}" stop-opacity="0.42" />
      </radialGradient>
      <radialGradient id="mrsCoreGrad" cx="40%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#182032" />
        <stop offset="100%" stop-color="#070A12" />
      </radialGradient>
    </defs>
    <!-- Trailing Ribbons -->
    <polygon points="48,88 30,136 46,125 56,138 66,94" fill="url(#mrsRibbonL)" stroke="${lightHex}" stroke-width="0.9" stroke-opacity="0.75" />
    <polygon points="92,88 110,136 94,125 84,138 74,94" fill="url(#mrsRibbonR)" stroke="${lightHex}" stroke-width="0.9" stroke-opacity="0.75" />
    <!-- Scalloped Metallic Rosette -->
    <polygon points="${rosettePoints}" fill="url(#mrsRosetteGrad)" stroke="${lightHex}" stroke-width="1.35" />
    <circle cx="70" cy="56" r="39" fill="url(#mrsCoreGrad)" stroke="${primaryHex}" stroke-width="1.6" />
    <circle cx="70" cy="56" r="33.5" fill="none" stroke="${lightHex}" stroke-width="0.9" stroke-dasharray="2.6 2.6" stroke-opacity="0.85" />
    <circle cx="70" cy="56" r="27" fill="none" stroke="${primaryHex}" stroke-width="0.9" stroke-opacity="0.7" />
    <!-- Top 5-point Star -->
    <polygon points="70,28 72.1,33.2 77.7,33.5 73.3,36.9 74.8,42.3 70,39.2 65.2,42.3 66.7,36.9 62.3,33.5 67.9,33.2" fill="${lightHex}" />
    <text x="70" y="54" text-anchor="middle" fill="${lightHex}" font-family="Cinzel, Georgia, serif" font-size="11.5" font-weight="800" letter-spacing="1.4">M.R.S.</text>
    <text x="70" y="65.5" text-anchor="middle" fill="${primaryHex}" font-family="ui-monospace, Menlo, monospace" font-size="6.4" font-weight="800" letter-spacing="1">OFFICIAL SEAL</text>
    <text x="70" y="76" text-anchor="middle" fill="${lightHex}" font-family="ui-monospace, Menlo, monospace" font-size="6.2" font-weight="700" letter-spacing="1.1">VERIFIED</text>
  </svg>`;
}

export function buildCertificateHtml(
  cert: RankCertificateRecord,
  embeddedSignatureDataUrl?: string,
  embeddedLogoDataUrl?: string,
): {
  filename: string;
  html: string;
} {
  const slug = cert.id === 'grand' ? 'Grand-Scholar-Apex' : cert.id.toUpperCase();
  const filename = `BharatIAS-Certificate-${slug}-${cert.rollId.replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  const { bgBase, bgEdge, glowRgba, primaryHex, foilMidHex, lightHex, ribbonLabel, heroTitle } =
    cert.theme;

  const safePrimaryLogo = sanitizeAssetUrl(PRIMARY_LOGO_PATH) ?? PRIMARY_LOGO_PATH;
  const safeFallbackLogo = sanitizeAssetUrl(FALLBACK_LOGO_PATH) ?? FALLBACK_LOGO_PATH;
  const logoSrc = embeddedLogoDataUrl || escapeHtml(safePrimaryLogo);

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
         <span class="sig-fallback" style="display:none;">NS Sohel Mahiniyaz</span>
       </div>`;

  const watermarkOpacity = cert.isGrandCertificate ? '0.075' : '0.04';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cert.title)} — ${escapeHtml(cert.studentName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600;1,700&display=swap" rel="stylesheet" />
  <style>
    @page { size: landscape; margin: 8mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #040509;
      font-family: 'Cormorant Garamond', Georgia, 'Times New Roman', serif;
      color: #f8fafc;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .cert-shell {
      width: 100%;
      max-width: 1120px;
      background: radial-gradient(circle at 50% 24%, ${glowRgba}, transparent 66%), linear-gradient(145deg, ${bgBase} 0%, ${bgEdge} 100%);
      border: 1.5px solid ${primaryHex};
      border-radius: 14px;
      padding: 22px;
      position: relative;
      box-shadow: 0 30px 80px rgba(0, 0, 0, 0.72);
      overflow: hidden;
    }
    .lattice-layer {
      position: absolute;
      inset: 7px;
      width: calc(100% - 14px);
      height: calc(100% - 14px);
      pointer-events: none;
      z-index: 1;
    }
    .inner-frame {
      position: relative;
      z-index: 2;
      border: 1.2px solid ${lightHex}77;
      border-radius: 6px;
      padding: 28px 44px 22px;
      text-align: center;
      background: radial-gradient(circle at 50% 28%, ${glowRgba}, transparent 64%);
      overflow: hidden;
    }
    .watermark {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 440px;
      height: 440px;
      opacity: ${watermarkOpacity};
      pointer-events: none;
    }
    .header-lockup {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      margin: 0 auto;
    }
    .logo-ring {
      width: 52px;
      height: 52px;
      border-radius: 999px;
      padding: 5px;
      border: 1.5px solid ${primaryHex};
      background: radial-gradient(circle, ${glowRgba} 0%, #090c14 75%);
      box-shadow: 0 0 18px ${glowRgba};
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .logo-ring img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 999px;
    }
    .header-text { text-align: left; }
    .issuer {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 13.5px;
      font-weight: 800;
      letter-spacing: 0.22em;
      color: ${lightHex};
      text-transform: uppercase;
    }
    .sub-issuer {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 9.5px;
      letter-spacing: 0.16em;
      color: #cbd5e1;
      text-transform: uppercase;
      margin-top: 4px;
    }
    h1 {
      font-family: 'Cinzel', 'Cormorant Garamond', Georgia, serif;
      font-variant-caps: small-caps;
      font-size: 40px;
      margin: 18px 0 12px;
      letter-spacing: 0.11em;
      font-weight: 800;
      line-height: 1.15;
      color: ${lightHex};
      background: linear-gradient(180deg, #ffffff 0%, ${lightHex} 48%, ${primaryHex} 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      text-shadow: 0 2px 14px ${glowRgba};
    }
    .ribbon-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      margin: 0 auto 18px;
      max-width: 680px;
    }
    .flourish-line {
      flex: 1;
      height: 1.5px;
      background: linear-gradient(90deg, transparent, ${primaryHex}, ${lightHex});
    }
    .flourish-line.right {
      background: linear-gradient(90deg, ${lightHex}, ${primaryHex}, transparent);
    }
    .ribbon-banner {
      position: relative;
      padding: 6px 28px;
      background: linear-gradient(90deg, ${foilMidHex}33, ${primaryHex}55, ${foilMidHex}33);
      border-top: 1.2px solid ${lightHex};
      border-bottom: 1.2px solid ${primaryHex};
      clip-path: polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%);
      font-family: 'Cinzel', ui-monospace, Menlo, monospace;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.22em;
      color: ${lightHex};
      text-transform: uppercase;
    }
    .presented {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.26em;
      color: #94a3b8;
      text-transform: uppercase;
    }
    .candidate-name {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 48px;
      font-style: italic;
      font-weight: 700;
      color: ${lightHex};
      margin: 6px 0 4px;
      border-bottom: 1.2px solid ${primaryHex}88;
      display: inline-block;
      padding: 0 36px 4px;
      line-height: 1.1;
    }
    .roll-line {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 12px;
      color: #cbd5e1;
      margin-top: 8px;
    }
    .citation {
      max-width: 740px;
      margin: 14px auto 0;
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 14.5px;
      line-height: 1.65;
      color: #e2e8f0;
    }
    .cred-strip {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: end;
      gap: 20px;
      margin-top: 22px;
      padding-top: 16px;
      border-top: 1px solid ${primaryHex}3a;
    }
    .cred-left { text-align: left; padding-bottom: 4px; }
    .cred-right { text-align: right; padding-bottom: 4px; }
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
      border-bottom: 1.2px solid ${primaryHex}aa;
      padding-bottom: 4px;
      min-width: 196px;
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
    .sig-fallback {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 26px;
      font-style: italic;
      font-weight: 700;
      color: ${lightHex};
    }
    .sig-person {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: ${lightHex};
      margin-top: 6px;
    }
    .sig-title {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10px;
      color: #cbd5e1;
      margin-top: 2px;
    }
    .verification-center {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid ${primaryHex}33;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10.5px;
      letter-spacing: 0.12em;
      color: #cbd5e1;
    }
    .bottom-motto-strip {
      position: relative;
      z-index: 3;
      margin-top: 4px;
      text-align: center;
    }
    .bottom-motto-pill {
      display: inline-block;
      padding: 2px 16px;
      background: ${bgBase};
      border: 1px solid ${primaryHex}77;
      border-radius: 999px;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 9.5px;
      letter-spacing: 0.1em;
      color: ${lightHex};
    }
    @media print {
      body { background: #040509; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .cert-shell { box-shadow: none; }
    }
  </style>
</head>
<body>
  <main class="cert-shell">
    <!-- Outer Diamond-Lattice Geometric Border SVG -->
    <svg class="lattice-layer" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="htmlDiamondLattice" width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M 0,7 L 7,0 L 14,7 L 7,14 Z" fill="none" stroke="${primaryHex}" stroke-width="0.95" stroke-opacity="0.72" />
          <circle cx="7" cy="7" r="1.15" fill="${lightHex}" fill-opacity="0.78" />
        </pattern>
        <mask id="htmlBorderMask">
          <rect x="0" y="0" width="1000" height="680" fill="white" />
          <rect x="16" y="16" width="968" height="648" fill="black" />
        </mask>
      </defs>
      <rect x="0" y="0" width="1000" height="680" fill="url(#htmlDiamondLattice)" mask="url(#htmlBorderMask)" />
      <rect x="1" y="1" width="998" height="678" fill="none" stroke="${lightHex}" stroke-width="1.2" stroke-opacity="0.72" />
      <rect x="15.5" y="15.5" width="969" height="649" fill="none" stroke="${primaryHex}" stroke-width="1.2" stroke-opacity="0.88" />
    </svg>

    <div class="inner-frame">
      <svg class="watermark" viewBox="0 0 400 400" aria-hidden="true">
        <circle cx="200" cy="200" r="190" fill="none" stroke="${primaryHex}" stroke-width="1.2" stroke-dasharray="6 4"/>
        <circle cx="200" cy="200" r="158" fill="none" stroke="${lightHex}" stroke-width="1"/>
        <circle cx="200" cy="200" r="126" fill="none" stroke="${primaryHex}" stroke-width="1.2" stroke-dasharray="3 5"/>
        <circle cx="200" cy="200" r="94" fill="none" stroke="${lightHex}" stroke-width="1"/>
      </svg>

      ${buildCornerFiligreeSvgMarkup('tl', primaryHex, lightHex)}
      ${buildCornerFiligreeSvgMarkup('tr', primaryHex, lightHex)}
      ${buildCornerFiligreeSvgMarkup('bl', primaryHex, lightHex)}
      ${buildCornerFiligreeSvgMarkup('br', primaryHex, lightHex)}

      <div class="header-lockup">
        <div class="logo-ring">
          <img src="${logoSrc}" alt="BharatIAS OpenDesk Logo" onerror="this.onerror=null;this.src='${escapeHtml(safeFallbackLogo)}';" />
        </div>
        <div class="header-text">
          <div class="issuer">${escapeHtml(COMPANY_NAME)}</div>
          <div class="sub-issuer">BHARATIAS OPENDESK · OFFICIAL ACADEMIC CREDENTIAL</div>
        </div>
      </div>

      <h1>${escapeHtml(heroTitle)}</h1>

      <div class="ribbon-row">
        <span class="flourish-line"></span>
        <span class="ribbon-banner">${escapeHtml(ribbonLabel)}</span>
        <span class="flourish-line right"></span>
      </div>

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

        <div>${buildScallopedRibbonSealSvgMarkup(primaryHex, foilMidHex, lightHex)}</div>

        <div class="cred-right">
          <div class="sig-wrap">
            ${sigMarkup}
            <div class="sig-person">NS Sohel Mahiniyaz</div>
            <div class="sig-title">Founder &amp; Academic Director, M.R.S.</div>
          </div>
        </div>
      </div>

      <div class="verification-center">
        Verification ID: <strong style="color:${lightHex};">${escapeHtml(cert.verificationId)}</strong>
      </div>
    </div>

    <div class="bottom-motto-strip">
      <span class="bottom-motto-pill">&ldquo;${escapeHtml(BRAND_TAGLINE)}&rdquo; · ${escapeHtml(BRAND_PHILOSOPHY)}</span>
    </div>
  </main>
</body>
</html>`;

  return { filename, html };
}

async function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const safePath = sanitizeAssetUrl(src);
  if (!safePath) return null;
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to load image: ${safePath}`));
      el.src = safePath;
    });
  } catch {
    return null;
  }
}

async function loadLogoImage(): Promise<HTMLImageElement | null> {
  const primary = await loadImageElement(PRIMARY_LOGO_PATH);
  if (primary) return primary;
  return loadImageElement(FALLBACK_LOGO_PATH);
}

async function loadEmbeddedLogoDataUrl(): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;
  const img = await loadLogoImage();
  if (!img) return undefined;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return undefined;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return undefined;
  octx.drawImage(img, 0, 0, w, h);
  try {
    return off.toDataURL('image/png');
  } catch {
    return undefined;
  }
}

export async function loadTintedSignatureCanvas(
  accentHex: string,
): Promise<HTMLCanvasElement | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const img = await loadImageElement(FOUNDER_SIGNATURE_PATH);
  if (!img) return null;

  try {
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
  const [sigCanvas, embeddedLogoDataUrl] = await Promise.all([
    loadTintedSignatureCanvas(cert.theme.lightHex),
    loadEmbeddedLogoDataUrl(),
  ]);
  const embeddedSignatureDataUrl = sigCanvas ? sigCanvas.toDataURL('image/png') : undefined;
  const { filename, html } = buildCertificateHtml(
    cert,
    embeddedSignatureDataUrl,
    embeddedLogoDataUrl,
  );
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

function drawDiamondLatticeBorder(
  ctx: CanvasRenderingContext2D,
  outerX: number,
  outerY: number,
  outerW: number,
  outerH: number,
  bandThickness: number,
  primaryHex: string,
  lightHex: string,
): void {
  const innerX = outerX + bandThickness;
  const innerY = outerY + bandThickness;
  const innerW = outerW - bandThickness * 2;
  const innerH = outerH - bandThickness * 2;

  // Outer hairline metallic frame
  ctx.save();
  ctx.strokeStyle = lightHex;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 2;
  ctx.strokeRect(outerX - 8, outerY - 8, outerW + 16, outerH + 16);
  ctx.restore();

  // Clip strictly to the perimeter ribbon band between outer and inner rectangles
  ctx.save();
  ctx.beginPath();
  ctx.rect(outerX, outerY, outerW, outerH);
  ctx.rect(innerX + innerW, innerY, -innerW, innerH);
  ctx.clip('evenodd');

  // Subtle metallic wash inside the ribbon band
  ctx.fillStyle = `${primaryHex}14`;
  ctx.fillRect(outerX, outerY, outerW, outerH);

  // Diagonal criss-cross diamond lattice across the perimeter frame
  const step = 22;
  ctx.strokeStyle = primaryHex;
  ctx.globalAlpha = 0.68;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const maxSpan = outerW + outerH;
  for (let d = -outerH; d <= maxSpan; d += step) {
    ctx.moveTo(outerX + d, outerY);
    ctx.lineTo(outerX + d - outerH, outerY + outerH);
    ctx.moveTo(outerX + d, outerY);
    ctx.lineTo(outerX + d + outerH, outerY + outerH);
  }
  ctx.stroke();

  // Central diamond jewel nodes along all 4 rails
  ctx.fillStyle = lightHex;
  ctx.globalAlpha = 0.78;
  const halfBand = bandThickness / 2;
  for (let x = outerX + halfBand; x < outerX + outerW; x += step) {
    ctx.beginPath();
    ctx.arc(x, outerY + halfBand, 2.1, 0, Math.PI * 2);
    ctx.arc(x, outerY + outerH - halfBand, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = outerY + halfBand; y < outerY + outerH; y += step) {
    ctx.beginPath();
    ctx.arc(outerX + halfBand, y, 2.1, 0, Math.PI * 2);
    ctx.arc(outerX + outerW - halfBand, y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Bounding lines around lattice band + inner hairline border
  ctx.save();
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(outerX, outerY, outerW, outerH);
  ctx.strokeRect(innerX, innerY, innerW, innerH);

  ctx.strokeStyle = `${lightHex}88`;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(innerX + 10, innerY + 10, innerW - 20, innerH - 20);
  ctx.restore();
}

function drawOrnateCornerFiligree(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  primaryHex: string,
  lightHex: string,
): void {
  const corners: Array<{ ox: number; oy: number; sx: number; sy: number }> = [
    { ox: boxX, oy: boxY, sx: 1, sy: 1 },
    { ox: boxX + boxW, oy: boxY, sx: -1, sy: 1 },
    { ox: boxX, oy: boxY + boxH, sx: 1, sy: -1 },
    { ox: boxX + boxW, oy: boxY + boxH, sx: -1, sy: -1 },
  ];

  for (const c of corners) {
    ctx.save();
    ctx.translate(c.ox, c.oy);
    ctx.scale(c.sx, c.sy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer double scroll stems
    ctx.strokeStyle = lightHex;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(6, 94);
    ctx.bezierCurveTo(6, 68, 18, 52, 34, 52);
    ctx.bezierCurveTo(45, 52, 52, 60, 52, 70);
    ctx.bezierCurveTo(52, 78, 43, 83, 35, 78);
    ctx.bezierCurveTo(29, 74, 30, 65, 37, 62);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(94, 6);
    ctx.bezierCurveTo(68, 6, 52, 18, 52, 34);
    ctx.bezierCurveTo(52, 45, 60, 52, 70, 52);
    ctx.bezierCurveTo(78, 52, 83, 43, 78, 35);
    ctx.bezierCurveTo(74, 29, 65, 30, 62, 37);
    ctx.stroke();

    // Inner floral acanthus flourish
    ctx.strokeStyle = primaryHex;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.quadraticCurveTo(48, 34, 72, 22);
    ctx.moveTo(16, 16);
    ctx.quadraticCurveTo(34, 48, 22, 72);
    ctx.moveTo(74, 9);
    ctx.quadraticCurveTo(92, 18, 108, 6);
    ctx.moveTo(9, 74);
    ctx.quadraticCurveTo(18, 92, 6, 108);
    ctx.stroke();

    // Jewel diamond + circle florets
    ctx.fillStyle = lightHex;
    ctx.beginPath();
    ctx.arc(18, 18, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = primaryHex;
    ctx.beginPath();
    ctx.moveTo(46, 46);
    ctx.lineTo(52, 40);
    ctx.lineTo(58, 46);
    ctx.lineTo(52, 52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawVectorMrsSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  primaryHex: string,
  foilMidHex: string,
  lightHex: string,
): void {
  ctx.save();

  // Two angled trailing ribbons underneath the rosette
  const drawTrailingRibbon = (dir: -1 | 1) => {
    const rGrad = ctx.createLinearGradient(cx, cy + 40, cx + dir * 70, cy + 148);
    rGrad.addColorStop(0, foilMidHex);
    rGrad.addColorStop(0.55, primaryHex);
    rGrad.addColorStop(1, '#1A1409');

    ctx.beginPath();
    ctx.moveTo(cx + dir * 10, cy + 46);
    ctx.lineTo(cx + dir * 68, cy + 146);
    ctx.lineTo(cx + dir * 42, cy + 128);
    ctx.lineTo(cx + dir * 24, cy + 150);
    ctx.lineTo(cx + dir * 3, cy + 58);
    ctx.closePath();
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.strokeStyle = lightHex;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  drawTrailingRibbon(-1);
  drawTrailingRibbon(1);

  // Notched scalloped rosette disc (28 notches)
  const notches = 28;
  const outerR = 82;
  const innerR = 74;
  ctx.beginPath();
  for (let i = 0; i < notches * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / notches;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const rosetteGrad = ctx.createRadialGradient(cx - 20, cy - 24, 8, cx, cy, outerR);
  rosetteGrad.addColorStop(0, lightHex);
  rosetteGrad.addColorStop(0.5, primaryHex);
  rosetteGrad.addColorStop(1, foilMidHex);
  ctx.fillStyle = rosetteGrad;
  ctx.fill();
  ctx.strokeStyle = lightHex;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Dark embossed inner medallion face
  const faceGrad = ctx.createRadialGradient(cx - 12, cy - 18, 6, cx, cy, 66);
  faceGrad.addColorStop(0, '#1B2438');
  faceGrad.addColorStop(1, '#070A12');
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Concentric dotted & hairline rings
  ctx.beginPath();
  ctx.setLineDash([4.5, 4.5]);
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.strokeStyle = lightHex;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.strokeStyle = `${primaryHex}BB`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Top 5-point crest star
  ctx.fillStyle = lightHex;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 10 : 4.2;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * r;
    const py = cy - 36 + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = lightHex;
  ctx.font = 'bold 20px "Cinzel", Georgia, serif';
  ctx.fillText('M.R.S.', cx, cy - 3);

  ctx.fillStyle = primaryHex;
  ctx.font = 'bold 10.5px ui-monospace, Menlo, monospace';
  ctx.fillText('OFFICIAL SEAL', cx, cy + 16);

  ctx.fillStyle = lightHex;
  ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
  ctx.fillText('VERIFIED', cx, cy + 33);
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
    await triggerCertificateHtmlDownload(cert);
    return;
  }

  const {
    bgBase,
    bgEdge,
    glowRgba,
    primaryHex,
    foilMidHex,
    lightHex,
    ribbonLabel,
    heroTitle,
  } = cert.theme;

  // Obsidian / Luxury background gradient + soft top-center foil glow
  const grad = ctx.createLinearGradient(0, 0, 1800, 1260);
  grad.addColorStop(0, bgBase);
  grad.addColorStop(1, bgEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1800, 1260);

  const glow = ctx.createRadialGradient(900, 340, 40, 900, 340, 820);
  glow.addColorStop(0, glowRgba);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1800, 1260);

  // Geometric guilloché watermark rings (stronger on Grand Scholar Apex)
  ctx.save();
  ctx.strokeStyle = primaryHex;
  ctx.globalAlpha = cert.isGrandCertificate ? 0.085 : 0.045;
  [210, 285, 360, 435].forEach((radius, idx) => {
    ctx.beginPath();
    if (idx % 2 === 0) ctx.setLineDash([10, 8]);
    else ctx.setLineDash([]);
    ctx.arc(900, 610, radius, 0, Math.PI * 2);
    ctx.lineWidth = 1.8;
    ctx.stroke();
  });
  ctx.restore();

  // Ornate Diamond-Lattice Geometric Border & Scroll Corner Filigree
  drawDiamondLatticeBorder(ctx, 36, 36, 1728, 1188, 34, primaryHex, lightHex);
  drawOrnateCornerFiligree(ctx, 84, 84, 1632, 1092, primaryHex, lightHex);

  // Preload website logo & real digital founder signature
  const [logoImg, sigCanvas] = await Promise.all([
    loadLogoImage(),
    loadTintedSignatureCanvas(lightHex),
  ]);

  // Top Header Lockup with Circular Framed Website Logo
  const companyLine = 'M.R.S.  ·  MINDS REIMAGINING SOCIETY';
  const deskLine = 'BHARATIAS OPENDESK  ·  OFFICIAL ACADEMIC CREDENTIAL';
  ctx.font = 'bold 22px "Cinzel", Georgia, serif';
  const companyWidth = ctx.measureText(companyLine).width;
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  const deskWidth = ctx.measureText(deskLine).width;
  const textBlockWidth = Math.max(companyWidth, deskWidth);
  const logoRadius = 38;
  const logoGap = 24;
  const totalHeaderWidth = logoRadius * 2 + logoGap + textBlockWidth;
  const headerStartX = Math.round((1800 - totalHeaderWidth) / 2);
  const logoCx = headerStartX + logoRadius;
  const logoCy = 154;

  // Draw circular obsidian + metallic ring for website logo
  ctx.save();
  const logoRingGrad = ctx.createRadialGradient(logoCx, logoCy, 4, logoCx, logoCy, logoRadius);
  logoRingGrad.addColorStop(0, glowRgba);
  logoRingGrad.addColorStop(1, '#080B12');
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoRadius, 0, Math.PI * 2);
  ctx.fillStyle = logoRingGrad;
  ctx.fill();
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoRadius - 5, 0, Math.PI * 2);
    ctx.clip();
    const imgSize = (logoRadius - 5) * 2;
    ctx.drawImage(
      logoImg,
      logoCx - (logoRadius - 5),
      logoCy - (logoRadius - 5),
      imgSize,
      imgSize,
    );
    ctx.restore();
  }
  ctx.restore();

  const headerTextX = logoCx + logoRadius + logoGap;
  ctx.textAlign = 'left';
  ctx.fillStyle = lightHex;
  ctx.font = 'bold 22px "Cinzel", Georgia, serif';
  ctx.fillText(companyLine, headerTextX, 146);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText(deskLine, headerTextX, 176);

  // Hero Small-Caps Foil Gradient Title
  ctx.textAlign = 'center';
  ctx.font = '800 58px "Cinzel", "Cormorant Garamond", Georgia, serif';
  const titleGrad = ctx.createLinearGradient(0, 224, 0, 294);
  titleGrad.addColorStop(0, '#FFFFFF');
  titleGrad.addColorStop(0.5, lightHex);
  titleGrad.addColorStop(1, primaryHex);
  ctx.fillStyle = titleGrad;
  ctx.fillText(heroTitle, 900, 286);

  // Tapered Metallic Ribbon Banner flanked by flourish lines
  ctx.font = 'bold 18px "Cinzel", ui-monospace, Menlo, monospace';
  const ribbonTextW = Math.max(320, ctx.measureText(ribbonLabel).width + 92);
  const ribL = 900 - ribbonTextW / 2;
  const ribR = 900 + ribbonTextW / 2;
  const ribTop = 314;
  const ribBot = 358;
  const ribMid = (ribTop + ribBot) / 2;

  // Flourish left & right horizontal lines + diamond finials
  const leftFlGrad = ctx.createLinearGradient(320, ribMid, ribL - 18, ribMid);
  leftFlGrad.addColorStop(0, 'transparent');
  leftFlGrad.addColorStop(1, lightHex);
  ctx.strokeStyle = leftFlGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, ribMid);
  ctx.lineTo(ribL - 18, ribMid);
  ctx.stroke();

  const rightFlGrad = ctx.createLinearGradient(ribR + 18, ribMid, 1480, ribMid);
  rightFlGrad.addColorStop(0, lightHex);
  rightFlGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = rightFlGrad;
  ctx.beginPath();
  ctx.moveTo(ribR + 18, ribMid);
  ctx.lineTo(1480, ribMid);
  ctx.stroke();

  // Tapered ribbon shape
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ribL + 18, ribTop);
  ctx.lineTo(ribR - 18, ribTop);
  ctx.lineTo(ribR, ribMid);
  ctx.lineTo(ribR - 18, ribBot);
  ctx.lineTo(ribL + 18, ribBot);
  ctx.lineTo(ribL, ribMid);
  ctx.closePath();
  const ribFill = ctx.createLinearGradient(ribL, ribTop, ribR, ribBot);
  ribFill.addColorStop(0, `${foilMidHex}38`);
  ribFill.addColorStop(0.5, `${primaryHex}55`);
  ribFill.addColorStop(1, `${foilMidHex}38`);
  ctx.fillStyle = ribFill;
  ctx.fill();
  ctx.strokeStyle = lightHex;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = lightHex;
  ctx.fillText(ribbonLabel, 900, 343);

  // Recipient Block
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('THIS IS PROUDLY PRESENTED TO', 900, 418);

  ctx.fillStyle = lightHex;
  ctx.font = 'italic bold 72px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(cert.studentName, 900, 504);

  const nameRuleGrad = ctx.createLinearGradient(440, 526, 1360, 526);
  nameRuleGrad.addColorStop(0, 'transparent');
  nameRuleGrad.addColorStop(0.2, primaryHex);
  nameRuleGrad.addColorStop(0.5, lightHex);
  nameRuleGrad.addColorStop(0.8, primaryHex);
  nameRuleGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = nameRuleGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(440, 526);
  ctx.lineTo(1360, 526);
  ctx.stroke();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 21px ui-monospace, Menlo, monospace';
  ctx.fillText(`Roll ID: ${cert.rollId}`, 900, 570);

  // Concise Citation
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '25px Georgia, "Times New Roman", serif';
  const citation = `For successfully completing ${cert.rankDisplay} (${cert.rangeLabel}), fulfilling all Deep 8-Part UPSC Notes, Prelims/Mains Quick Exam Checks, and ${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget} verified study units.`;
  wrapCanvasText(ctx, citation, 900, 638, 1280, 38);

  // Bottom Credential Strip Divider
  ctx.strokeStyle = `${primaryHex}44`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, 756);
  ctx.lineTo(1650, 756);
  ctx.stroke();

  // Left Column: Completion Date + Verified Progress
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText('COMPLETION DATE', 160, 828);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(cert.completionDateLabel, 160, 864);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText('VERIFIED PROGRESS', 160, 924);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${cert.completedLevels}/${cert.totalLevels} Levels · ${cert.totalTopicsCompleted} Topics`,
    160,
    960,
  );

  // Center Column: 3D Embossed Scalloped Official Seal with Trailing Ribbons
  drawVectorMrsSeal(ctx, 900, 892, primaryHex, foilMidHex, lightHex);

  // Right Column: Real Digital Founder Signature PNG + Name & Designation
  if (sigCanvas) {
    const maxW = 360;
    const maxH = 92;
    const scale = Math.min(maxW / sigCanvas.width, maxH / sigCanvas.height);
    const drawW = Math.round(sigCanvas.width * scale);
    const drawH = Math.round(sigCanvas.height * scale);
    const drawX = Math.round(1450 - drawW / 2);
    const drawY = Math.round(890 - drawH - 10);
    ctx.drawImage(sigCanvas, drawX, drawY, drawW, drawH);
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = lightHex;
    ctx.font = 'italic bold 36px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('NS Sohel Mahiniyaz', 1640, 874);
  }

  ctx.textAlign = 'right';
  ctx.strokeStyle = `${primaryHex}BB`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1230, 890);
  ctx.lineTo(1640, 890);
  ctx.stroke();

  ctx.fillStyle = lightHex;
  ctx.font = 'bold 20px "Cinzel", Georgia, serif';
  ctx.fillText('NS Sohel Mahiniyaz', 1640, 924);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('Founder & Academic Director, M.R.S.', 1640, 952);

  // Verification ID centered neatly above the bottom inner border
  ctx.strokeStyle = `${primaryHex}44`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(240, 1084);
  ctx.lineTo(1560, 1084);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = lightHex;
  ctx.font = 'bold 18px ui-monospace, Menlo, monospace';
  ctx.fillText(`Verification ID: ${cert.verificationId}`, 900, 1134);

  // Brand Tagline & Philosophy plaque centered cleanly over the bottom diamond-lattice band
  const mottoText = `"${BRAND_TAGLINE}"  ·  ${BRAND_PHILOSOPHY}`;
  ctx.font = 'bold 16px ui-monospace, Menlo, monospace';
  const mottoW = ctx.measureText(mottoText).width + 58;
  const mottoX = Math.round(900 - mottoW / 2);
  const mottoY = 1190;
  ctx.save();
  ctx.fillStyle = bgBase;
  ctx.fillRect(mottoX, mottoY, mottoW, 34);
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mottoX, mottoY, mottoW, 34);
  ctx.fillStyle = lightHex;
  ctx.fillText(mottoText, 900, mottoY + 23);
  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1),
  );
  if (!blob) {
    await triggerCertificateHtmlDownload(cert);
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
