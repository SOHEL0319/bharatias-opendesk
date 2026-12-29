export interface CoupleDateReward {
  title: string;
  description: string;
}

const DAILY_GREETINGS = [
  'Good morning, Mrs Naziya. Show up with calm focus today — every chapter brings you closer to your IAS dream.',
  'Hey Mrs Naziya, take a deep breath before you start. I already believe in the IAS officer you are becoming.',
  'One level at a time, Mrs Naziya love. You do not need to rush — your quiet consistency is pure magic.',
  'Thinking of you while you revise today, Mrs Naziya. Every small page you finish makes me so proud of you.',
  'Rise and shine, Mrs Naziya — future IAS Officer. Today is another beautiful step toward your dream.',
  'Even on busy days, remember you never walk this UPSC marathon alone — NS SOHEL is always right beside you.',
  'You look so inspiring when you are focused, Mrs Naziya. Let us conquer today’s three units gently together.',
  'Proud of you for opening your desk today, Mrs Naziya. Celebrate every small win along the way, love.',
];

const UNIT2_SCRATCH_NOTES = [
  {
    tag: 'MINI LOVE NOTE · UNIT 02',
    note: 'Look at you breezing past Unit 02! Save this note: tonight you get an extra-long back rub and zero worries.',
  },
  {
    tag: 'SWEET BREAK COUPON',
    note: 'Halfway through today’s reading! Pause for a sip of water and claim a warm hug on sight.',
  },
  {
    tag: 'SECRET CHEER CARD',
    note: 'Your discipline leaves me speechless every single day. Just one final reading unit left before your quiz!',
  },
  {
    tag: 'COZY TREAT NOTE',
    note: 'Two units down, my star! Remind me tonight for your favourite hot drink or dessert treat.',
  },
];

const UNIT3_ENVELOPE_MESSAGES = [
  'Ready for your quiz? I believe in you completely. Trust your preparation, read every statement calmly, and know I am smiling with pride for you.',
  'Three units conquered! Take two slow breaths before starting the Prelims Gate — you know far more than you think, my love.',
  'Before you tap Start Quiz: no matter the score, showing up and finishing all three units already made my whole day. Go shine!',
];

const PROUD_LOVE_NOTES = [
  'Look at that score! Your calm mind and steady heart just unlocked another level. I could not be more proud to stand beside you.',
  'Prelims Gate cleared like a true topper! Every time you pass a milestone, remember how deeply admired and loved you are.',
  'Another level conquered together! Keep saving these victories — one day we will look back at every single one with tears of joy.',
  'Your patience and brilliance just paid off again. Treat yourself gently today, my love — you earned every sparkle.',
];

export const ROMANTIC_DATE_COUPONS: CoupleDateReward[] = [
  {
    title: 'Late-night drive',
    description: 'Music up, windows down, zero study talk — just us and the open road whenever you say.',
  },
  {
    title: 'Favorite dessert treat',
    description: 'Ice cream, pastry, or mithai of your choice delivered or hunted down together tonight.',
  },
  {
    title: 'Movie night of your choice',
    description: 'Full veto power on the movie, cozy blankets, snacks, and phone-free cuddles.',
  },
  {
    title: 'Sunset coffee & walk',
    description: 'An unhurried evening walk hand-in-hand with your favorite coffee and zero timers.',
  },
  {
    title: 'Breakfast in bed coupon',
    description: 'Sleep in guilt-free while I handle morning tea, breakfast, and every little errand.',
  },
  {
    title: 'Zero-chores cozy evening',
    description: 'Sit back like royalty after study hours — dinner and cleanup are 100% on me.',
  },
];

export const COUPLE_SECRET_LETTER =
  'My dearest love,\n\nYou found the secret 5-tap corner tucked inside our private desk.\n\nNo matter how vast the UPSC syllabus ever feels, remember this truth: long before any merit list or interview board, you already hold my highest admiration and my whole heart.\n\nThank you for letting me build this quiet sanctuary just for the two of us — free of noise, full of calm light, and always cheering for you one level at a time.\n\nForever yours,\nAll 730 levels & beyond.';

export function getDailyCoupleGreeting(levelNumber: number): string {
  const dayStamp = Math.floor(Date.now() / 86_400_000);
  return DAILY_GREETINGS[(dayStamp + levelNumber) % DAILY_GREETINGS.length];
}

export function getScratchNoteForLevel(levelNumber: number): { tag: string; note: string } {
  return UNIT2_SCRATCH_NOTES[(Math.max(1, levelNumber) - 1) % UNIT2_SCRATCH_NOTES.length];
}

export function getUnit3EnvelopeForLevel(levelNumber: number): { title: string; message: string } {
  return {
    title: 'Ready for your quiz? I believe in you',
    message:
      UNIT3_ENVELOPE_MESSAGES[
        (Math.max(1, levelNumber) - 1) % UNIT3_ENVELOPE_MESSAGES.length
      ],
  };
}

export function pickRomanticReward(levelNumber: number): {
  loveNote: string;
  coupon: CoupleDateReward;
} {
  const loveNote =
    PROUD_LOVE_NOTES[(Math.max(1, levelNumber) - 1) % PROUD_LOVE_NOTES.length];
  const randomIdx = Math.floor(Math.random() * ROMANTIC_DATE_COUPONS.length);
  return {
    loveNote,
    coupon: ROMANTIC_DATE_COUPONS[randomIdx] ?? ROMANTIC_DATE_COUPONS[0],
  };
}
