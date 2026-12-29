import { getCoupleRole, isCouplePortalPath } from '../couple/coupleAuth';

export type SpecialRole = 'admin' | 'partner' | 'none';

export type PartnerViewKey =
  | 'daily'
  | 'roadmap'
  | 'maps'
  | 'library'
  | 'research'
  | 'progress'
  | 'interview'
  | 'mains'
  | 'cases'
  | 'refer'
  | 'support'
  | 'about'
  | 'privacy';

export const PARTNER_VIEW_TITLES: Record<PartnerViewKey, string> = {
  daily: 'My Study Desk',
  roadmap: 'Our 730-Day Journey',
  maps: 'Visual Mindscapes',
  library: 'Our Quiet Library',
  research: 'Policy Corner',
  progress: 'Your Beautiful Progress',
  interview: 'Mock Interview Suite',
  mains: 'Mains Writing Desk',
  cases: 'Ethics & Case Stories',
  refer: 'Our Secret Link',
  support: 'Always Here For You',
  about: 'About Us',
  privacy: 'Our Sacred Promises',
};

export const PARTNER_ACTION_LABELS = {
  fullMock: 'Grand Mock Challenge',
  marksCard: 'Your Proud Scorecards',
  certificates: 'Your Honours & Badges',
  studyDeskSubtitle: 'One calm chapter at a time, my love',
  rightAnswerNote: 'So proud of you, my love — spot on!',
  wrongAnswerNote: "No rush at all, love — you'll nail this one next time.",
  breakWhisper: 'Take a sip of water & rest your eyes for 30 seconds, my love.',
  alwaysCheeringSeal: 'Always cheering for you · Mrs Naziya 💋',
} as const;

export const PARTNER_CELEBRATION_NOTES: readonly string[] = [
  'So proud of you, Mrs Naziya 💋 — one step closer!',
  'Look at that quiet grace — another unit conquered, my love!',
  'Every chapter you finish brings your IAS dream closer, sweetheart.',
  'Watching your steady focus fills my heart with pride today.',
];

export function getNextPartnerCelebrationNote(seed = 0): string {
  const index = Math.abs(seed) % PARTNER_CELEBRATION_NOTES.length;
  return PARTNER_CELEBRATION_NOTES[index];
}

export function getPartnerStreakMilestoneMessage(streakDays: number): {
  title: string;
  body: string;
} | null {
  if (streakDays >= 30) {
    return {
      title: `${streakDays}-Day Devotion Milestone`,
      body: 'Thirty plus days of showing up with quiet strength — your consistency is truly extraordinary, Mrs Naziya 💋.',
    };
  }
  if (streakDays >= 14) {
    return {
      title: `${streakDays}-Day Shining Streak`,
      body: 'Two full weeks of steady focus! Every day beside you makes me prouder of the officer you are becoming.',
    };
  }
  if (streakDays >= 7) {
    return {
      title: `${streakDays}-Day Blooming Streak`,
      body: 'A whole golden week of showing up for your dream — keep shining gently, my love.',
    };
  }
  if (streakDays >= 3) {
    return {
      title: `${streakDays}-Day Sweet Momentum`,
      body: 'Three lovely days in a row! Calm, steady steps build everything beautiful.',
    };
  }
  return null;
}

export function getPartnerScoreBanner(scorePercent: number, passed: boolean): string {
  if (scorePercent >= 85) {
    return 'Brilliant grace and razor-sharp mastery, Mrs Naziya 💋 — I am glowing with pride for you!';
  }
  if (passed) {
    return 'You cleared it with quiet strength, my love — another milestone won together!';
  }
  return "No rush at all, love — you're growing stronger with every question, and you'll nail the next one.";
}

export function getPartnerLoadingLabel(defaultLabel: string): string {
  const lower = defaultLabel.toLowerCase();
  if (lower.includes('map')) return 'Opening Visual Mindscapes for Mrs Naziya…';
  if (lower.includes('library')) return 'Opening Our Quiet Library, love…';
  if (lower.includes('policy') || lower.includes('research')) return 'Preparing Policy Corner for you…';
  if (lower.includes('progress')) return 'Gathering Your Beautiful Progress…';
  if (lower.includes('mains')) return 'Setting up your Mains Writing Desk…';
  if (lower.includes('case')) return 'Opening Ethics & Case Stories…';
  if (lower.includes('interview')) return 'Preparing your Mock Interview Suite…';
  if (lower.includes('mock')) return 'Preparing your Grand Mock Challenge, my love…';
  if (lower.includes('marks')) return 'Preparing Your Proud Scorecards…';
  if (lower.includes('certificate')) return 'Preparing Your Honours & Badges…';
  return 'Preparing your desk, Mrs Naziya…';
}

function normalizeEmail(raw: string | null | undefined): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function getSpecialRole(email: string | null | undefined): SpecialRole {
  const candidate = normalizeEmail(email);
  if (!candidate) return 'none';

  const adminEmail = normalizeEmail(import.meta.env.VITE_SPECIAL_ADMIN_EMAIL);
  const partnerEmail = normalizeEmail(import.meta.env.VITE_SPECIAL_PARTNER_EMAIL);

  if (adminEmail && candidate === adminEmail) {
    return 'admin';
  }
  if (partnerEmail && candidate === partnerEmail) {
    return 'partner';
  }
  return 'none';
}

export function isPartnerProfileAccount(
  email: string | null | undefined,
  emailVerified = true,
): boolean {
  if (!emailVerified) return false;
  if (getSpecialRole(email) === 'partner') return true;
  const coupleRole = getCoupleRole(email);
  if (coupleRole === 'partner') return true;
  if (isCouplePortalPath() && coupleRole === 'admin') return false;
  return false;
}
