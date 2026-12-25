export type GreetingAccentTone = 'gold' | 'emerald' | 'indigo';

export interface LevelGreeting {
  badgeTitle: string;
  headline: string;
  message: string;
  nextLevelHook: string;
  accentTone: GreetingAccentTone;
}

export interface LevelGreetingInput {
  completedLevel: number;
  nextLevel: number;
  scorePercent: number;
  isWeeklyBoss?: boolean;
  masterLevel?: number;
  streakCount?: number;
  nextLevelSubjects?: string;
}

export interface JustClearedCelebration {
  justClearedLevel: number;
  nextLevel: number;
  scorePercent: number;
  isWeeklyBoss: boolean;
  masterLevel?: number;
  streakCount: number;
  timestamp: number;
}

const JUST_CLEARED_STORAGE_KEY = 'bharatias_just_cleared_level_v1';

interface MilestoneSpec {
  badgeTitle: string;
  headline: string;
  tribute: string;
  nextHook: string;
  accentTone: GreetingAccentTone;
}

const MILESTONE_SPECS: Record<number, MilestoneSpec> = {
  10: {
    badgeTitle: "CADRE MILESTONE • PROBATIONER'S DISCIPLINE ESTABLISHED",
    headline: "Level 10 Cleared — Probationer's Discipline Established",
    tribute:
      'Ten consecutive administrative briefings cleared with institutional rigor. Punctuality of preparation is the quiet foundation of trustworthy public office.',
    nextHook:
      'Report to Level 11 Briefing to deepen your statutory and conceptual command.',
    accentTone: 'emerald',
  },
  25: {
    badgeTitle: 'CADRE MILESTONE • FIELD ATTACHMENT READINESS',
    headline: 'Level 25 Cleared — District Field Attachment Standard Verified',
    tribute:
      'Twenty-five topic-locked policy briefings mastered under timed examination conditions. Your analytical poise reflects genuine service commitment.',
    nextHook:
      'Advance to Level 26 Briefing to synthesize the next tranche of governance foundations.',
    accentTone: 'indigo',
  },
  50: {
    badgeTitle: 'CADRE BENCHMARK • SUB-DIVISIONAL READINESS (SDM)',
    headline: 'Level 50 Cleared — Sub-Divisional Readiness (SDM Benchmark)',
    tribute:
      'Fifty consecutive dossiers assessed and cleared. Like a Sub-Divisional Magistrate overseeing revenue and law-and-order, your command of foundational facts is decisive under pressure.',
    nextHook:
      'Proceed to Level 51 Briefing to build toward the LBSNAA Phase-I century mark.',
    accentTone: 'gold',
  },
  100: {
    badgeTitle: 'LBSNAA PHASE-I STANDARD • 100 GOVERNANCE BRIEFINGS',
    headline: 'Level 100 Cleared — Century of Governance Briefings (LBSNAA Phase-I Standard)',
    tribute:
      'One hundred policy and GS briefings cleared with sustained institutional discipline. This centennial benchmark distinguishes lifelong public servants from transient aspirants.',
    nextHook:
      'Report to Level 101 Briefing to continue Phase-I statutory and constitutional consolidation.',
    accentTone: 'gold',
  },
  180: {
    badgeTitle: 'PHASE I COMPLETE • CONSTITUTIONAL & STATUTORY FOUNDATION ★',
    headline: 'Level 180 Cleared — Phase I Complete: Constitutional & Statutory Foundation Mastered',
    tribute:
      'All 180 foundational briefings across Polity, Modern & Ancient History, Geography, Economy, and Science are formally secured in your officer dossier.',
    nextHook:
      'Proceed to Level 181 to assume Phase II: Core Reference Texts, Parliamentary Procedure & Policy Analysis.',
    accentTone: 'gold',
  },
  250: {
    badgeTitle: 'CADRE BENCHMARK • ADDITIONAL DISTRICT MAGISTRATE (ADM)',
    headline: 'Level 250 Cleared — Additional District Magistrate Command Benchmark',
    tribute:
      'Two hundred and fifty rigorous evaluations passed. Cross-sectoral precision across administration, fiscal architecture, and geography now anchors your executive judgment.',
    nextHook:
      'Advance to Level 251 Briefing to extend your policy mastery across standard texts.',
    accentTone: 'indigo',
  },
  300: {
    badgeTitle: 'EXECUTIVE CADRE • DISTRICT MAGISTRATE ANALYTICAL CALIBER',
    headline: 'Level 300 Cleared — District Magistrate Analytical Caliber Achieved',
    tribute:
      'Three hundred briefings cleared across India’s constitutional, economic, and developmental landscape—demonstrating the calm judgment expected of a District Collector.',
    nextHook:
      'Proceed to Level 301 Briefing with institutional authority and zero backlog.',
    accentTone: 'emerald',
  },
  420: {
    badgeTitle: 'PHASE II COMPLETE • CORE POLICY, ECONOMY & GOVERNANCE ★',
    headline: 'Level 420 Cleared — Phase II Complete: Core Policy, Economy & Governance Command',
    tribute:
      'Conquering all 420 briefings through Phase II—including the Week 60 Cabinet & Collectorate Simulation—confirms senior secretariat command of core UPSC disciplines.',
    nextHook:
      'Report to Level 421 to enter Phase III: Ethics, Public Probity, Internal Security & International Relations.',
    accentTone: 'gold',
  },
  500: {
    badgeTitle: 'SECRETARIAT BENCHMARK • JOINT SECRETARY POLICY COMMAND',
    headline: 'Level 500 Cleared — Joint Secretary Secretariat Benchmark (500 Briefings)',
    tribute:
      'Five hundred calibrated readings, administrative notes, and proctored assessments cleared—reflecting the analytical depth required at the Government of India secretariat.',
    nextHook:
      'Proceed to Level 501 Briefing to deepen your strategic governance and ethics dossier.',
    accentTone: 'gold',
  },
  570: {
    badgeTitle: 'PHASE III COMPLETE • ETHICS, SECURITY & DIPLOMACY ★',
    headline: 'Level 570 Cleared — Phase III Complete: Ethics, Integrity, Internal Security & IR',
    tribute:
      'All Phase III modules in Administrative Ethics, Constitutional Morality, Internal Security, Disaster Management, and Foreign Policy are now formally verified.',
    nextHook:
      'Report to Level 571 to commence Phase IV: Full-Spectrum Prelims Simulations, CSAT & Rapid Revision.',
    accentTone: 'gold',
  },
  700: {
    badgeTitle: 'CABINET SECRETARIAT REVIEW • 700 BRIEFINGS & WEEK 100 SIMULATION ★',
    headline: 'Level 700 Cleared — Cabinet Secretariat Final Review & Week 100 Endurance Passed',
    tribute:
      'Clearing the 700th briefing alongside the Week 100 250-question Cabinet & Collectorate Simulation places you on the final approach to complete UPSC readiness.',
    nextHook:
      'Proceed to Level 701 for the concluding 30-briefing consolidation toward LBSNAA readiness.',
    accentTone: 'gold',
  },
  730: {
    badgeTitle: 'LBSNAA OFFICER-READY DISTINCTION • 730-BRIEFING COMMAND ★',
    headline: 'Level 730 Cleared — LBSNAA Officer-Ready Distinction Achieved',
    tribute:
      'From Briefing 01 to Briefing 730, you have fulfilled every policy reading, micro-note, and full-spectrum simulation with the integrity and resolve of an All-India Services officer.',
    nextHook:
      'Maintain operational sharpness through the Level Map to audit weak policy concepts and re-run Cabinet Simulations prior to examination day.',
    accentTone: 'gold',
  },
};

const ROTATING_GREETINGS: Array<{ headline: string; reflection: string; directivePrefix: string }> = [
  {
    headline: 'Constitutional Morality Upheld in Assessment',
    reflection:
      'An administrator anchors every policy choice in constitutional text and institutional precedent rather than conjecture.',
    directivePrefix: 'Proceed to',
  },
  {
    headline: 'Evidence-Based Policy Precision Verified',
    reflection:
      'Discerning verified statutory provisions from plausible distractors mirrors how Secretaries audit cabinet notes.',
    directivePrefix: 'Report to',
  },
  {
    headline: 'Collectorate Composure Under Strict Time Constraints',
    reflection:
      'Measured judgment under a strict clock protects administrative integrity when district crises demand rapid clarity.',
    directivePrefix: 'Advance to',
  },
  {
    headline: 'Antyodaya Focus — Governance Grounded in Public Welfare',
    reflection:
      'Every economic indicator and welfare statute mastered today translates into sharper empathy for the last citizen in the queue.',
    directivePrefix: 'Carry this public-service clarity into',
  },
  {
    headline: 'Administrative Foresight & Statutory Accuracy',
    reflection:
      'Precision in reading exceptions and provisos separates decisive governance from procedural ambiguity.',
    directivePrefix: 'Transition cleanly to',
  },
  {
    headline: 'Institutional Accountability — Zero Pending Dossiers',
    reflection:
      'Clearing your scheduled briefing without backlog builds the daily reliability citizens expect from the district administration.',
    directivePrefix: 'Open your next file at',
  },
  {
    headline: 'Cooperative Federalism & Inter-Departmental Clarity',
    reflection:
      'Synthesizing polity, geography, and fiscal linkages strengthens the whole-of-government lens required at LBSNAA.',
    directivePrefix: 'Expand that synthesis in',
  },
  {
    headline: 'Crisis Composure & Objective Decision-Making',
    reflection:
      'Steadiness across thirty timed policy items reflects the calm temperament vital during disaster response and public order duty.',
    directivePrefix: 'Bring the same poise to',
  },
  {
    headline: 'Rule of Law & Procedural Propriety Verified',
    reflection:
      'Sound public administration rests on knowing exact institutional mandates before exercising executive authority.',
    directivePrefix: 'Continue your cadre briefing at',
  },
  {
    headline: 'Grassroots Empathy Paired With Analytical Rigor',
    reflection:
      'Data and constitutional articles serve people best when paired with deep awareness of rural and urban realities.',
    directivePrefix: 'Review the next field dossier in',
  },
  {
    headline: 'Secretariat-Grade File Discipline Demonstrated',
    reflection:
      'Thorough verification of every reading unit eliminates blind spots before critical policy debates begin.',
    directivePrefix: 'Assume charge of',
  },
  {
    headline: 'Nation-Building Through Quiet Institutional Consistency',
    reflection:
      'Sovereign institutions endure not through occasional bursts of effort, but through daily, principled execution.',
    directivePrefix: 'Sustained duty awaits at',
  },
  {
    headline: 'Prudent Risk Assessment & Elimination Judgment',
    reflection:
      'Knowing when to commit and when to withhold prevents costly administrative missteps under negative-marking conditions.',
    directivePrefix: 'Apply that judgment next in',
  },
  {
    headline: 'Executive Clarity Across Multi-Sectoral Domains',
    reflection:
      'Transitioning seamlessly across three distinct governance subjects mirrors a District Magistrate’s daily review docket.',
    directivePrefix: 'Inspect the next multi-subject docket in',
  },
  {
    headline: 'Public Probity & Intellectual Honesty Confirmed',
    reflection:
      'Rigorous self-assessment after focused study honors the highest standards of the Indian Administrative Service.',
    directivePrefix: 'Step forward into',
  },
  {
    headline: 'Sustainable Development & Fiscal Stewardship',
    reflection:
      'Understanding ecological limits alongside macroeconomic policy prepares officers for long-horizon district planning.',
    directivePrefix: 'Advance your strategic brief to',
  },
  {
    headline: 'Methodical Briefing Completion — Zero Shortcuts',
    reflection:
      'Deep comprehension of five to seven structured pages produces lasting recall across Parliament, courts, and ministries.',
    directivePrefix: 'Commence the next curated briefing at',
  },
  {
    headline: 'Impartiality & Objectivity Under Pressure',
    reflection:
      'A civil servant evaluates facts strictly on merit, unaffected by haste or fatigue—today’s score reflects that poise.',
    directivePrefix: 'Maintain that discipline as you enter',
  },
  {
    headline: 'Policy Implementation Lens Sharpened',
    reflection:
      'Bridging statutory theory with real-world governance machinery prepares you for both UPSC Prelims and Mains.',
    directivePrefix: 'Continue building executive readiness in',
  },
  {
    headline: 'Administrative Continuity & Cumulative Retention',
    reflection:
      'Each cleared briefing fortifies the institutional memory required to lead complex departments with confidence.',
    directivePrefix: 'Take command of',
  },
  {
    headline: 'Ethical Temperament & Citizen-Centric Focus',
    reflection:
      'Mastery of foundational texts gains true purpose when directed toward transparent, accountable public service.',
    directivePrefix: 'Proceed with resolve into',
  },
  {
    headline: 'Vigilant Preparation for Constitutional Duty',
    reflection:
      'Every nuance verified today strengthens your readiness to uphold the Constitution in letter and spirit.',
    directivePrefix: 'Unlock your next briefing dossier at',
  },
  {
    headline: 'Strategic Patience & High-Yield Consolidation',
    reflection:
      'True administrative leadership matures through steady, unhurried mastery of each successive assignment.',
    directivePrefix: 'Move cleanly onward to',
  },
  {
    headline: 'Service Before Self — Another Day of Duty Fulfilled',
    reflection:
      'Yogah Karmasu Kaushalam: excellence in daily action remains the hallmark of India’s premier civil service.',
    directivePrefix: 'Report with readiness to',
  },
];

function getScoreTierLabel(scorePercent: number): string {
  if (scorePercent >= 85) return 'Exemplary Officer Distinction';
  if (scorePercent >= 75) return 'Commanding Policy Precision';
  return 'Cadre Standard Cleared';
}

export function getLevelCompletionGreeting({
  completedLevel,
  nextLevel,
  scorePercent,
  isWeeklyBoss = false,
  masterLevel,
  streakCount = 1,
  nextLevelSubjects,
}: LevelGreetingInput): LevelGreeting {
  const safeScore = Math.round(scorePercent);
  const tier = getScoreTierLabel(safeScore);
  const streakNote = streakCount >= 2 ? ` • ${streakCount}-Day Unbroken Duty Streak` : '';
  const subjectsLabel = nextLevelSubjects || 'Constitutional & Governance Foundations';

  if (masterLevel && masterLevel >= 1 && masterLevel <= 5) {
    return {
      badgeTitle: `MASTER RANK • LEVEL ${masterLevel} OF 5 CLEARED ★`,
      headline:
        masterLevel === 5
          ? 'Master Level 5 Conquered — Apex IAS Ranker Readiness Verified!'
          : `Master Level ${masterLevel} Cleared — Full-Syllabus Mastery Advanced`,
      message: `You passed full-syllabus Complexity ${masterLevel} simulation with ${safeScore}% (${tier}${streakNote}). Cross-disciplinary speed and elimination accuracy match Cabinet-grade UPSC calibre.`,
      nextLevelHook:
        masterLevel < 5
          ? `Report to Master Level ${masterLevel + 1} to engage the next tier of full-syllabus IAS difficulty.`
          : 'All 730 Curriculum Levels and Master Levels 1–5 are conquered. Maintain peak recall from your Rank Roadmap.',
      accentTone: 'gold',
    };
  }

  if (completedLevel === 1) {
    return {
      badgeTitle: 'CADRE INDUCTION • BRIEFING 01 CLEARED',
      headline: "First Administrative Briefing Cleared — The Officer's Standard Begins Today",
      message: `You have demonstrated the analytical clarity and institutional discipline expected of an All-India Services probationer (Score: ${safeScore}% • ${tier}${streakNote}). Every district collectorate and secretariat rests on daily mastery of fundamentals before decisions reach the field.`,
      nextLevelHook: `Proceed to Level 2 Briefing: Constitutional & Governance Foundations (${subjectsLabel}) await your review.`,
      accentTone: 'gold',
    };
  }

  const milestone = MILESTONE_SPECS[completedLevel];
  if (milestone) {
    return {
      badgeTitle: milestone.badgeTitle,
      headline: milestone.headline,
      message: `${milestone.tribute} (Score: ${safeScore}% • ${tier}${streakNote}).`,
      nextLevelHook:
        completedLevel >= 730
          ? milestone.nextHook
          : `${milestone.nextHook}${nextLevelSubjects ? ` Next docket: ${nextLevelSubjects}.` : ''}`,
      accentTone: milestone.accentTone,
    };
  }

  if (isWeeklyBoss || completedLevel % 7 === 0) {
    const weekNum = Math.max(1, Math.round(completedLevel / 7));
    return {
      badgeTitle: `WEEK ${weekNum} CABINET & COLLECTORATE SIMULATION CLEARED`,
      headline: `Week ${weekNum} Full-Spectrum Assessment Passed — 250-Question Policy Endurance Verified`,
      message: `Mastering 250 cross-disciplinary questions across Polity, Economy, Geography, Environment, Science, and Ethics mirrors the composure required during high-stakes administrative decision-making (Score: ${safeScore}% • ${tier}${streakNote}).`,
      nextLevelHook: `Report to Level ${nextLevel} to initiate the next 7-day administrative cycle${nextLevelSubjects ? ` (${nextLevelSubjects})` : ''}.`,
      accentTone: 'gold',
    };
  }

  const bankIdx = Math.abs(completedLevel - 2) % ROTATING_GREETINGS.length;
  const tpl = ROTATING_GREETINGS[bankIdx];
  const tone: GreetingAccentTone = safeScore >= 85 ? 'gold' : safeScore >= 75 ? 'emerald' : 'indigo';

  return {
    badgeTitle: `BRIEFING ${completedLevel} CLEARED • ${tier.toUpperCase()}`,
    headline: `Level ${completedLevel} Cleared — ${tpl.headline}`,
    message: `Assessment Standing: ${safeScore}% (${tier}${streakNote}). ${tpl.reflection}`,
    nextLevelHook: `${tpl.directivePrefix} Level ${nextLevel} Briefing${nextLevelSubjects ? `: ${nextLevelSubjects}` : ''}.`,
    accentTone: tone,
  };
}

export function saveJustClearedCelebration(data: JustClearedCelebration): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(JUST_CLEARED_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function readJustClearedCelebration(): JustClearedCelebration | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(JUST_CLEARED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as JustClearedCelebration;
    if (
      typeof parsed?.justClearedLevel === 'number' &&
      typeof parsed?.nextLevel === 'number' &&
      typeof parsed?.scorePercent === 'number'
    ) {
      return parsed;
    }
  } catch {
    // ignore parse errors
  }
  return null;
}

export function clearJustClearedCelebration(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(JUST_CLEARED_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export interface TransitionGreetingOverlayData {
  badgeLabel: string;
  headline: string;
  subline: string;
  fromLabel: string;
  toLabel: string;
  ctaLabel: string;
  scoreLabel: string;
  streakLabel: string;
}

const TIER_GRADUATION_COPY: Record<number, { fromTier: string; toTier: string }> = {
  180: { fromTier: 'Gold Tier', toTier: 'Platinum Tier' },
  420: { fromTier: 'Platinum Tier', toTier: 'Diamond Tier' },
  570: { fromTier: 'Diamond Tier', toTier: 'Heroic Tier' },
  730: { fromTier: 'Heroic Tier', toTier: 'Master Rank' },
};

export function buildTransitionGreetingOverlayData(params: {
  completedLevel: number;
  nextLevel: number;
  scorePercent: number;
  streakCount?: number;
  nextLevelTheme?: string;
  masterLevel?: number;
}): TransitionGreetingOverlayData {
  const safeScore = Math.max(0, Math.min(100, Math.round(params.scorePercent)));
  const streak = Math.max(1, params.streakCount ?? 1);
  const scoreLabel = `Score: ${safeScore}%`;
  const streakLabel = `Streak: ${streak} ${streak === 1 ? 'Day' : 'Days'}`;
  const cleanTheme = params.nextLevelTheme?.trim() || 'Core Civil Services Briefing';

  if (params.masterLevel && params.masterLevel >= 1 && params.masterLevel <= 5) {
    const nextMaster = Math.min(5, params.masterLevel + 1);
    return {
      badgeLabel: 'MASTER RANK PROMOTION',
      headline: `Master Level ${params.masterLevel} Cleared — Momentum Builds Mastery.`,
      subline: `Welcome to Master Level ${nextMaster}: ${cleanTheme}.`,
      fromLabel: `Master ${params.masterLevel}`,
      toLabel: `Master ${nextMaster}`,
      ctaLabel: `Continue to Master ${nextMaster} →`,
      scoreLabel,
      streakLabel,
    };
  }

  const grad = TIER_GRADUATION_COPY[params.completedLevel];
  if (grad) {
    return {
      badgeLabel: 'TIER GRADUATION',
      headline: `${grad.fromTier} Complete! Advancing to ${grad.toTier} — Stay disciplined.`,
      subline:
        params.nextLevel > 730
          ? `Welcome to Master Level 1: ${cleanTheme}.`
          : `Welcome to Level ${params.nextLevel}: ${cleanTheme}.`,
      fromLabel: `Level ${params.completedLevel}`,
      toLabel: params.nextLevel > 730 ? 'Master 1' : `Level ${params.nextLevel}`,
      ctaLabel:
        params.nextLevel > 730
          ? 'Continue to Master 1 →'
          : `Continue to Level ${params.nextLevel} →`,
      scoreLabel,
      streakLabel,
    };
  }

  if (params.completedLevel > 0 && params.completedLevel % 10 === 0) {
    return {
      badgeLabel: `${params.completedLevel}-LEVEL MILESTONE`,
      headline: `Milestone Achieved: ${params.completedLevel} Levels Complete. Consistency separates aspirants from officers.`,
      subline: `Welcome to Level ${params.nextLevel}: ${cleanTheme}.`,
      fromLabel: `Level ${params.completedLevel}`,
      toLabel: `Level ${params.nextLevel}`,
      ctaLabel: `Continue to Level ${params.nextLevel} →`,
      scoreLabel,
      streakLabel,
    };
  }

  return {
    badgeLabel: 'LEVEL CLEARED',
    headline: `Level ${params.completedLevel} Cleared — Momentum Builds Mastery.`,
    subline: `Welcome to Level ${params.nextLevel}: ${cleanTheme}.`,
    fromLabel: `Level ${params.completedLevel}`,
    toLabel: `Level ${params.nextLevel}`,
    ctaLabel: `Continue to Level ${params.nextLevel} →`,
    scoreLabel,
    streakLabel,
  };
}
