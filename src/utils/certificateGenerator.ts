import {
  BRAND_PHILOSOPHY,
  COMPANY_NAME,
} from '../config/brandConfig';
import { MASTER_RANK_META, RANK_TIERS, RankTierId } from '../data/rankSystem';
import { AppUserState } from '../types/curriculum';
import { triggerHtmlDownload } from './downloadNotes';
import { sanitizeAssetUrl } from './security';

export const FOUNDER_SIGNATURE_PATH = '/assets/founder-signature.png';
export const PRIMARY_LOGO_PATH = '/ias-opendesk-logo.png';

export const SOVEREIGN_NAVY = '#0F1F3A';
export const ANTIQUE_GOLD = '#9A7B3C';
export const ARCHIVAL_IVORY = '#FCFBF7';
export const ARCHIVAL_VIGNETTE = '#F5F2E9';
export const HAIRLINE_IVORY = '#E5DFD0';
export const SLATE_MUTED = '#475569';

export type CertificateTierId = RankTierId | 'grand';

export interface CertificateVisualTheme {
  cardAccentHex: string;
  ivoryBase: string;
  ivoryVignette: string;
  navyHex: string;
  goldHex: string;
  pillLabel: string;
  heroTitle: 'CERTIFICATE OF MERIT' | 'GRAND SCHOLAR CERTIFICATE';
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
    cardAccentHex: '#9A7B3C',
    ivoryBase: ARCHIVAL_IVORY,
    ivoryVignette: ARCHIVAL_VIGNETTE,
    navyHex: SOVEREIGN_NAVY,
    goldHex: ANTIQUE_GOLD,
    pillLabel: 'GOLD RANK · LEVELS 1–180',
    heroTitle: 'CERTIFICATE OF MERIT',
  },
  platinum: {
    cardAccentHex: '#4B5563',
    ivoryBase: ARCHIVAL_IVORY,
    ivoryVignette: ARCHIVAL_VIGNETTE,
    navyHex: SOVEREIGN_NAVY,
    goldHex: ANTIQUE_GOLD,
    pillLabel: 'PLATINUM RANK · LEVELS 181–420',
    heroTitle: 'CERTIFICATE OF MERIT',
  },
  diamond: {
    cardAccentHex: '#1E3A8A',
    ivoryBase: ARCHIVAL_IVORY,
    ivoryVignette: ARCHIVAL_VIGNETTE,
    navyHex: SOVEREIGN_NAVY,
    goldHex: ANTIQUE_GOLD,
    pillLabel: 'DIAMOND RANK · LEVELS 421–570',
    heroTitle: 'CERTIFICATE OF MERIT',
  },
  heroic: {
    cardAccentHex: '#7C4A21',
    ivoryBase: ARCHIVAL_IVORY,
    ivoryVignette: ARCHIVAL_VIGNETTE,
    navyHex: SOVEREIGN_NAVY,
    goldHex: ANTIQUE_GOLD,
    pillLabel: 'HEROIC RANK · LEVELS 571–730',
    heroTitle: 'CERTIFICATE OF MERIT',
  },
  master: {
    cardAccentHex: '#6B1D2A',
    ivoryBase: ARCHIVAL_IVORY,
    ivoryVignette: ARCHIVAL_VIGNETTE,
    navyHex: SOVEREIGN_NAVY,
    goldHex: ANTIQUE_GOLD,
    pillLabel: 'MASTER RANK · MASTER 1–5',
    heroTitle: 'CERTIFICATE OF MERIT',
  },
  grand: {
    cardAccentHex: ANTIQUE_GOLD,
    ivoryBase: ARCHIVAL_IVORY,
    ivoryVignette: ARCHIVAL_VIGNETTE,
    navyHex: SOVEREIGN_NAVY,
    goldHex: ANTIQUE_GOLD,
    pillLabel: 'ALL-INDIA GRAND SCHOLAR · 735 LEVELS',
    heroTitle: 'GRAND SCHOLAR CERTIFICATE',
  },
};

/** Builds scalloped/notched rosette star polygon points for SVG & Canvas seals */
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
      accentHex: theme.cardAccentHex,
      secondaryHex: theme.navyHex,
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
    accentHex: masterTheme.cardAccentHex,
    secondaryHex: masterTheme.navyHex,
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
    accentHex: grandTheme.cardAccentHex,
    secondaryHex: grandTheme.navyHex,
    badgeText: grandTheme.pillLabel,
    theme: grandTheme,
  });

  return results;
}

export function buildAchievementShareText(cert: RankCertificateRecord): string {
  return `Proud to earn the ${cert.rankDisplay} (${cert.rangeLabel}) credential on BharatIAS OpenDesk by ${COMPANY_NAME}! Completed ${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget} UPSC curriculum units with Deep 8-Part Notes & Exam Checks. Certificate ID: ${cert.verificationId} — https://bharatias-opendesk.vercel.app`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSovereignSealSvgMarkup(): string {
  return `<svg viewBox="0 0 132 132" width="102" height="102" aria-hidden="true">
    <defs>
      <path id="htmlCertTopArc" d="M 18,66 A 48,48 0 1,1 114,66" />
      <path id="htmlCertBotArc" d="M 114,66 A 48,48 0 1,1 18,66" />
    </defs>
    <circle cx="66" cy="66" r="61" fill="#FCFBF7" stroke="#0F1F3A" stroke-width="2" />
    <circle cx="66" cy="66" r="56.5" fill="none" stroke="#9A7B3C" stroke-width="1" />
    <circle cx="66" cy="66" r="39.5" fill="none" stroke="#9A7B3C" stroke-width="1.2" />
    <circle cx="66" cy="66" r="35" fill="#0F1F3A" stroke="#9A7B3C" stroke-width="1" />
    <text fill="#0F1F3A" font-family="ui-monospace, Menlo, monospace" font-size="6.4" font-weight="800" letter-spacing="1.45">
      <textPath href="#htmlCertTopArc" startOffset="50%" text-anchor="middle">M.R.S. · OFFICIAL ACADEMIC SEAL ·</textPath>
    </text>
    <text fill="#9A7B3C" font-family="ui-monospace, Menlo, monospace" font-size="6.1" font-weight="800" letter-spacing="1.35">
      <textPath href="#htmlCertBotArc" startOffset="50%" text-anchor="middle">BHARATIAS OPENDESK</textPath>
    </text>
    <text x="66" y="61" text-anchor="middle" fill="#FCFBF7" font-family="Cinzel, Georgia, serif" font-size="11.5" font-weight="800" letter-spacing="1.5">M.R.S.</text>
    <text x="66" y="75" text-anchor="middle" fill="#E6D2A2" font-family="ui-monospace, Menlo, monospace" font-size="6.4" font-weight="800" letter-spacing="1.2">VERIFIED</text>
  </svg>`;
}

export function buildCertificateHtml(
  cert: RankCertificateRecord,
  embeddedSignatureDataUrl?: string,
  embeddedLogoDataUrl?: string,
  signatureMissing = false,
): {
  filename: string;
  html: string;
} {
  const slug = cert.id === 'grand' ? 'Grand-Scholar-Apex' : cert.id.toUpperCase();
  const filename = `BharatIAS-Certificate-${slug}-${cert.rollId.replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  const { cardAccentHex, pillLabel, heroTitle } = cert.theme;

  const safePrimaryLogo = sanitizeAssetUrl(PRIMARY_LOGO_PATH) ?? PRIMARY_LOGO_PATH;
  const logoSrc = embeddedLogoDataUrl || escapeHtml(safePrimaryLogo);

  const safeAssetSig = sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH) ?? FOUNDER_SIGNATURE_PATH;
  const sigMarkup = embeddedSignatureDataUrl
    ? `<div class="sig-rule"><img src="${embeddedSignatureDataUrl}" alt="NS Sohel Mahiniyaz signature" class="sig-img" /></div>
       <div class="sig-person">NS Sohel Mahiniyaz</div>
       <div class="sig-title">Founder &amp; Academic Director, M.R.S.</div>`
    : signatureMissing
      ? `<div class="sig-rule"><span class="sig-fallback">NS Sohel Mahiniyaz</span></div>
         <div class="sig-title">Founder &amp; Academic Director, M.R.S.</div>`
      : `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;" aria-hidden="true">
           <defs>
             <filter id="htmlNavySigTint">
               <feFlood flood-color="#0F1F3A" result="flood" />
               <feComposite in="flood" in2="SourceAlpha" operator="in" />
             </filter>
           </defs>
         </svg>
         <div class="sig-rule">
           <img src="${escapeHtml(safeAssetSig)}" alt="NS Sohel Mahiniyaz signature" class="sig-img" style="filter:url(#htmlNavySigTint);" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-block';var n=this.parentElement.parentElement.querySelector('.sig-person-toggle');if(n)n.style.display='none';" />
           <span class="sig-fallback" style="display:none;">NS Sohel Mahiniyaz</span>
         </div>
         <div class="sig-person sig-person-toggle">NS Sohel Mahiniyaz</div>
         <div class="sig-title">Founder &amp; Academic Director, M.R.S.</div>`;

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
    @page { size: landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #E9E4D8;
      font-family: 'Cormorant Garamond', Georgia, 'Times New Roman', serif;
      color: #0F1F3A;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .cert-outer {
      width: 100%;
      max-width: 1080px;
      background: radial-gradient(circle at 50% 45%, #FCFBF7 45%, #F5F2E9 100%);
      border: 4px solid #0F1F3A;
      padding: 14px;
      position: relative;
      box-shadow: 0 22px 54px rgba(15, 31, 58, 0.14);
    }
    .cert-inner {
      border: 1.25px solid #9A7B3C;
      padding: 32px 46px 26px;
      text-align: center;
      position: relative;
    }
    .sq {
      position: absolute;
      width: 12px;
      height: 12px;
      border: 1.5px solid #9A7B3C;
      background: #FCFBF7;
    }
    .sq-tl { top: 8px; left: 8px; }
    .sq-tr { top: 8px; right: 8px; }
    .sq-bl { bottom: 8px; left: 8px; }
    .sq-br { bottom: 8px; right: 8px; }
    .logo-center {
      width: 64px;
      height: 64px;
      margin: 0 auto 8px;
      object-fit: contain;
      mix-blend-mode: multiply;
      display: block;
    }
    .desk-name {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 16px;
      font-weight: 800;
      letter-spacing: 0.24em;
      color: #0F1F3A;
      text-transform: uppercase;
    }
    .org-line {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.15em;
      color: #475569;
      text-transform: uppercase;
      margin-top: 4px;
    }
    .tier-chip {
      display: inline-block;
      margin-top: 14px;
      padding: 4px 14px;
      border-top: 1.5px solid ${cardAccentHex};
      border-bottom: 1px solid #E5DFD0;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.16em;
      color: ${cardAccentHex};
      text-transform: uppercase;
    }
    h1 {
      font-family: 'Cinzel', 'Cormorant Garamond', Georgia, serif;
      font-size: 38px;
      margin: 14px 0 8px;
      letter-spacing: 0.1em;
      font-weight: 700;
      color: #0F1F3A;
    }
    .gold-rule {
      width: 240px;
      height: 1.5px;
      margin: 0 auto 18px;
      background: linear-gradient(90deg, transparent, #9A7B3C, transparent);
    }
    .presented {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.24em;
      color: #475569;
      text-transform: uppercase;
    }
    .candidate-name {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 46px;
      font-weight: 700;
      color: #0F1F3A;
      margin: 8px 0 4px;
      border-bottom: 1.25px solid #9A7B3C;
      display: inline-block;
      padding: 0 36px 4px;
      line-height: 1.1;
    }
    .roll-line {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 11.5px;
      color: #475569;
      margin-top: 8px;
    }
    .citation {
      max-width: 720px;
      margin: 16px auto 0;
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 14.5px;
      line-height: 1.7;
      color: #1E293B;
    }
    .cred-strip {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 20px;
      margin-top: 26px;
      padding-top: 18px;
      border-top: 1px solid #E5DFD0;
    }
    .cred-left { text-align: left; }
    .cred-right { text-align: right; }
    .cred-label {
      font-family: ui-monospace, Menlo, monospace;
      font-size: 9.5px;
      letter-spacing: 0.14em;
      color: #64748B;
      text-transform: uppercase;
      font-weight: 700;
    }
    .cred-value {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 700;
      color: #0F1F3A;
      margin-top: 3px;
    }
    .sig-wrap {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .sig-rule {
      border-bottom: 1.2px solid #0F1F3A;
      padding-bottom: 4px;
      min-width: 190px;
      display: inline-flex;
      justify-content: flex-end;
      align-items: flex-end;
    }
    .sig-img {
      height: 48px;
      width: auto;
      max-width: 210px;
      object-fit: contain;
      display: block;
    }
    .sig-fallback {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 24px;
      font-style: italic;
      font-weight: 700;
      color: #0F1F3A;
    }
    .sig-person {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #0F1F3A;
      margin-top: 6px;
    }
    .sig-title {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 10px;
      color: #475569;
      margin-top: 2px;
    }
    .footer-rule {
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px solid #9A7B3C;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 10px;
      color: #475569;
    }
    @media print {
      body { background: #FCFBF7; padding: 0; }
      .cert-outer { box-shadow: none; }
    }
  </style>
</head>
<body>
  <main class="cert-outer">
    <div class="cert-inner">
      <span class="sq sq-tl"></span>
      <span class="sq sq-tr"></span>
      <span class="sq sq-bl"></span>
      <span class="sq sq-br"></span>

      <img src="${logoSrc}" alt="BharatIAS OpenDesk" class="logo-center" onerror="this.style.display='none';" />
      <div class="desk-name">BHARATIAS OPENDESK</div>
      <div class="org-line">AN ACADEMIC INITIATIVE OF ${escapeHtml(COMPANY_NAME)}</div>

      <div class="tier-chip">${escapeHtml(pillLabel)}</div>
      <h1>${escapeHtml(heroTitle)}</h1>
      <div class="gold-rule"></div>

      <div class="presented">THIS IS TO CERTIFY THAT</div>
      <div class="candidate-name">${escapeHtml(cert.studentName)}</div>
      <div class="roll-line">Roll ID: <strong>${escapeHtml(cert.rollId)}</strong></div>

      <p class="citation">
        Has duly fulfilled the institutional curriculum requirements for <strong>${escapeHtml(cert.rankDisplay)}</strong>
        (${escapeHtml(cert.rangeLabel)}), completing <strong>${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget}</strong>
        verified study units, Deep 8-Part UPSC Notes, and prescribed Prelims &amp; Mains assessments.
      </p>

      <div class="cred-strip">
        <div class="cred-left">
          <div class="cred-label">Date of Issue</div>
          <div class="cred-value">${escapeHtml(cert.unlocked ? cert.completionDateLabel : 'Pending Completion')}</div>
          <div class="cred-label" style="margin-top:10px;">Curriculum Record</div>
          <div class="cred-value">${cert.completedLevels} / ${cert.totalLevels} Levels · ${cert.totalTopicsCompleted} Units</div>
        </div>

        <div>${buildSovereignSealSvgMarkup()}</div>

        <div class="cred-right">
          <div class="sig-wrap">
            ${sigMarkup}
          </div>
        </div>
      </div>

      <div class="footer-rule">
        <span>Certificate ID: <strong style="color:#0F1F3A;">${escapeHtml(cert.verificationId)}</strong></span>
        <span style="color:#9A7B3C;font-weight:700;">&ldquo;${escapeHtml(BRAND_PHILOSOPHY)}&rdquo;</span>
      </div>
    </div>
  </main>
</body>
</html>`;

  return { filename, html };
}

export async function loadImageElement(src: string): Promise<HTMLImageElement | null> {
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

export async function loadPrimaryLogoImage(): Promise<HTMLImageElement | null> {
  return loadImageElement(PRIMARY_LOGO_PATH);
}

export async function loadPrimaryLogoDataUrl(): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;
  const img = await loadPrimaryLogoImage();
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
    loadTintedSignatureCanvas(SOVEREIGN_NAVY),
    loadPrimaryLogoDataUrl(),
  ]);
  const embeddedSignatureDataUrl = sigCanvas ? sigCanvas.toDataURL('image/png') : undefined;
  const { filename, html } = buildCertificateHtml(
    cert,
    embeddedSignatureDataUrl,
    embeddedLogoDataUrl,
    !embeddedSignatureDataUrl,
  );
  triggerHtmlDownload(filename, html);
}

/** Draws curved uppercase text along a circular arc radius for Canvas seals */
export function drawCanvasArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centerAngleRad: number,
  clockwise: boolean,
  stepRad: number,
): void {
  const chars = text.split('');
  const totalSpan = stepRad * Math.max(0, chars.length - 1);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  chars.forEach((ch, idx) => {
    const offset = -totalSpan / 2 + idx * stepRad;
    const angle = clockwise ? centerAngleRad + offset : centerAngleRad - offset;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(clockwise ? angle + Math.PI / 2 : angle - Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
  ctx.restore();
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

function drawSovereignOfficialSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  // Outer ivory medallion & navy perimeter
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.fillStyle = ARCHIVAL_IVORY;
  ctx.fill();
  ctx.strokeStyle = SOVEREIGN_NAVY;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 79, 0, Math.PI * 2);
  ctx.strokeStyle = ANTIQUE_GOLD;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Inner antique gold ring & solid sovereign navy core
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.strokeStyle = ANTIQUE_GOLD;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 50, 0, Math.PI * 2);
  ctx.fillStyle = SOVEREIGN_NAVY;
  ctx.fill();

  // Arc lettering
  ctx.fillStyle = SOVEREIGN_NAVY;
  ctx.font = 'bold 10.5px ui-monospace, Menlo, monospace';
  drawCanvasArcText(ctx, 'M.R.S. · OFFICIAL ACADEMIC SEAL ·', cx, cy, 67, -Math.PI / 2, true, 0.088);

  ctx.fillStyle = ANTIQUE_GOLD;
  ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
  drawCanvasArcText(ctx, 'BHARATIAS OPENDESK', cx, cy, 67, Math.PI / 2, false, 0.095);

  ctx.textAlign = 'center';
  ctx.fillStyle = ARCHIVAL_IVORY;
  ctx.font = 'bold 18px "Cinzel", Georgia, serif';
  ctx.fillText('M.R.S.', cx, cy - 4);

  ctx.fillStyle = '#E6D2A2';
  ctx.font = 'bold 10.5px ui-monospace, Menlo, monospace';
  ctx.fillText('VERIFIED', cx, cy + 18);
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

  const { cardAccentHex, pillLabel, heroTitle } = cert.theme;

  // Archival cotton ivory with soft radial edge vignette
  const bgGrad = ctx.createRadialGradient(900, 580, 120, 900, 630, 1080);
  bgGrad.addColorStop(0, ARCHIVAL_IVORY);
  bgGrad.addColorStop(1, ARCHIVAL_VIGNETTE);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1800, 1260);

  // Outer Sovereign Navy border & inner Antique Gold hairline rule
  ctx.strokeStyle = SOVEREIGN_NAVY;
  ctx.lineWidth = 7;
  ctx.strokeRect(42, 42, 1716, 1176);

  ctx.strokeStyle = ANTIQUE_GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 66, 1668, 1128);

  // Minimal square corner accents
  const sqSize = 18;
  const corners: Array<[number, number]> = [
    [57, 57],
    [1743 - sqSize, 57],
    [57, 1203 - sqSize],
    [1743 - sqSize, 1203 - sqSize],
  ];
  corners.forEach(([sx, sy]) => {
    ctx.fillStyle = ARCHIVAL_IVORY;
    ctx.fillRect(sx, sy, sqSize, sqSize);
    ctx.strokeStyle = ANTIQUE_GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, sy, sqSize, sqSize);
  });

  const [logoImg, sigCanvas] = await Promise.all([
    loadPrimaryLogoImage(),
    loadTintedSignatureCanvas(SOVEREIGN_NAVY),
  ]);

  // Single Website Logo centered & blended cleanly on ivory
  if (logoImg) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(logoImg, 846, 98, 108, 108);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = SOVEREIGN_NAVY;
  ctx.font = 'bold 25px "Cinzel", Georgia, serif';
  ctx.fillText('BHARATIAS OPENDESK', 900, 240);

  ctx.fillStyle = SLATE_MUTED;
  ctx.font = 'bold 16px ui-monospace, Menlo, monospace';
  ctx.fillText(`AN ACADEMIC INITIATIVE OF ${COMPANY_NAME}`, 900, 272);

  // Tier Badge rule
  ctx.strokeStyle = cardAccentHex;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(690, 304);
  ctx.lineTo(1110, 304);
  ctx.stroke();

  ctx.fillStyle = cardAccentHex;
  ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
  ctx.fillText(pillLabel, 900, 336);

  // Formal Sovereign Serif Heading
  ctx.fillStyle = SOVEREIGN_NAVY;
  ctx.font = 'bold 58px "Cinzel", "Cormorant Garamond", Georgia, serif';
  ctx.fillText(heroTitle, 900, 412);

  const ruleGrad = ctx.createLinearGradient(580, 438, 1220, 438);
  ruleGrad.addColorStop(0, 'transparent');
  ruleGrad.addColorStop(0.5, ANTIQUE_GOLD);
  ruleGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = ruleGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(580, 438);
  ctx.lineTo(1220, 438);
  ctx.stroke();

  // Candidate Attribution
  ctx.fillStyle = SLATE_MUTED;
  ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('THIS IS TO CERTIFY THAT', 900, 492);

  ctx.fillStyle = SOVEREIGN_NAVY;
  ctx.font = 'bold 68px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(cert.studentName, 900, 574);

  ctx.strokeStyle = ANTIQUE_GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(460, 598);
  ctx.lineTo(1340, 598);
  ctx.stroke();

  ctx.fillStyle = SLATE_MUTED;
  ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
  ctx.fillText(`Roll ID: ${cert.rollId}`, 900, 636);

  // Dignified 2–3 line citation
  ctx.fillStyle = '#1E293B';
  ctx.font = '25px Georgia, "Times New Roman", serif';
  const citation = `Has duly fulfilled the institutional curriculum requirements for ${cert.rankDisplay} (${cert.rangeLabel}), completing ${cert.totalTopicsCompleted} / ${cert.totalTopicsTarget} verified study units, Deep 8-Part UPSC Notes, and prescribed Prelims & Mains assessments.`;
  wrapCanvasText(ctx, citation, 900, 694, 1260, 38);

  // 3-Column Official Footer Divider
  ctx.strokeStyle = HAIRLINE_IVORY;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140, 816);
  ctx.lineTo(1660, 816);
  ctx.stroke();

  // Left: Date of Issue & Curriculum Record
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText('DATE OF ISSUE', 150, 876);
  ctx.fillStyle = SOVEREIGN_NAVY;
  ctx.font = 'bold 25px system-ui, -apple-system, sans-serif';
  ctx.fillText(cert.unlocked ? cert.completionDateLabel : 'Pending Completion', 150, 912);

  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText('CURRICULUM RECORD', 150, 968);
  ctx.fillStyle = SOVEREIGN_NAVY;
  ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${cert.completedLevels} / ${cert.totalLevels} Levels · ${cert.totalTopicsCompleted} Units`,
    150,
    1004,
  );

  // Center: Restrained Official Academic Seal
  drawSovereignOfficialSeal(ctx, 900, 946);

  // Right: Real Navy-Tinted Signature PNG (zero duplicate name on fallback)
  ctx.textAlign = 'right';
  if (sigCanvas) {
    const maxW = 340;
    const maxH = 88;
    const scale = Math.min(maxW / sigCanvas.width, maxH / sigCanvas.height);
    const drawW = Math.round(sigCanvas.width * scale);
    const drawH = Math.round(sigCanvas.height * scale);
    const drawX = Math.round(1640 - drawW);
    const drawY = Math.round(944 - drawH - 10);
    ctx.drawImage(sigCanvas, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = SOVEREIGN_NAVY;
    ctx.font = 'italic bold 36px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('NS Sohel Mahiniyaz', 1640, 926);
  }

  ctx.strokeStyle = SOVEREIGN_NAVY;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1250, 944);
  ctx.lineTo(1640, 944);
  ctx.stroke();

  if (sigCanvas) {
    ctx.fillStyle = SOVEREIGN_NAVY;
    ctx.font = 'bold 19px "Cinzel", Georgia, serif';
    ctx.fillText('NS Sohel Mahiniyaz', 1640, 976);
    ctx.fillStyle = SLATE_MUTED;
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Founder & Academic Director, M.R.S.', 1640, 1004);
  } else {
    ctx.fillStyle = SLATE_MUTED;
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Founder & Academic Director, M.R.S.', 1640, 976);
  }

  // Bottom Verification Rule
  ctx.strokeStyle = ANTIQUE_GOLD;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(130, 1094);
  ctx.lineTo(1670, 1094);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = SLATE_MUTED;
  ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
  ctx.fillText(`Certificate ID: ${cert.verificationId}`, 140, 1142);

  ctx.textAlign = 'right';
  ctx.fillStyle = ANTIQUE_GOLD;
  ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
  ctx.fillText(`"${BRAND_PHILOSOPHY}"`, 1660, 1142);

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
