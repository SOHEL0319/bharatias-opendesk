import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  Award,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Edit3,
  FileText,
  GraduationCap,
  History,
  Landmark,
  LoaderCircle,
  Lock,
  Maximize2,
  MessageSquareText,
  Mic,
  MicOff,
  Minimize2,
  RotateCcw,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Unlock,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { auth, db, saveInterviewReportToCloud, StudentProfile } from '../lib/firebase';
import { generateGeminiText } from '../services/geminiFreeTier';
import { isLiveGeminiAvailable, USER_GEMINI_KEY_STORAGE } from '../services/mainsExaminerAgent';
import { buildInterviewCoachingReportHtml, triggerHtmlDownload } from '../utils/downloadNotes';

const INTERVIEW_REPORTS_STORAGE_PREFIX = 'bharatias_interview_reports_v1';
const INTERVIEW_SESSION_STORAGE_PREFIX = 'bharatias_interview_session_v1';
const USER_GROQ_KEY_STORAGE = 'bharatias_user_groq_key';

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  readonly isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike | undefined;
  };
}

interface SpeechRecognitionErrorEventLike {
  readonly error?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeechAndAudio extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
  webkitAudioContext?: typeof AudioContext;
}

interface DocumentWithWebkitFullscreen extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface ElementWithWebkitFullscreen extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export function getScopedInterviewSessionKey(uid?: string | null): string {
  const clean = typeof uid === 'string' ? uid.trim().replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  return `${INTERVIEW_SESSION_STORAGE_PREFIX}_${clean || 'local'}`;
}

function getStoredGroqKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(USER_GROQ_KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

function getStoredGeminiUserKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(USER_GEMINI_KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

async function generateInterviewAiJson(prompt: string): Promise<{ text: string; model: string }> {
  try {
    const res = await generateGeminiText(prompt, { jsonResponse: true });
    return { text: res.text, model: res.model };
  } catch (geminiErr) {
    const groqKey = getStoredGroqKey();
    if (!groqKey || groqKey.length < 16) {
      throw geminiErr;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 14_000);
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.35,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: 'You are a UPSC Personality Test evaluator. Respond strictly in valid JSON.',
            },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!response.ok) {
        throw new Error(`Groq HTTP ${response.status}`);
      }
      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content?.trim();
      if (!content) throw new Error('Empty response from Groq');
      return { text: content, model: 'groq/llama-3.3-70b-versatile' };
    } finally {
      window.clearTimeout(timer);
    }
  }
}

function triggerTxtDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function getScopedInterviewReportsKey(uid?: string | null): string {
  const clean = typeof uid === 'string' ? uid.trim() : '';
  return clean ? `${INTERVIEW_REPORTS_STORAGE_PREFIX}_${clean}` : `${INTERVIEW_REPORTS_STORAGE_PREFIX}_local`;
}

function migrateLegacyInterviewReportsForUid(uid?: string | null): void {
  if (typeof window === 'undefined') return;
  const cleanUid = typeof uid === 'string' ? uid.trim() : '';
  if (!cleanUid) return;
  try {
    const legacyRaw = window.localStorage.getItem(INTERVIEW_REPORTS_STORAGE_PREFIX);
    if (!legacyRaw) return;
    const legacyList: unknown = JSON.parse(legacyRaw);
    if (Array.isArray(legacyList) && legacyList.length > 0) {
      const scopedKey = getScopedInterviewReportsKey(cleanUid);
      const scopedRaw = window.localStorage.getItem(scopedKey);
      const scopedList: unknown[] = scopedRaw ? (JSON.parse(scopedRaw) as unknown[]) : [];
      const seenIds = new Set(
        scopedList
          .map((item) => (item as { reportId?: string })?.reportId)
          .filter((id): id is string => typeof id === 'string'),
      );
      const merged = [
        ...scopedList,
        ...legacyList.filter((item) => {
          const id = (item as { reportId?: string })?.reportId;
          return !id || !seenIds.has(id);
        }),
      ].slice(0, 20);
      window.localStorage.setItem(scopedKey, JSON.stringify(merged));
    }
    window.localStorage.removeItem(INTERVIEW_REPORTS_STORAGE_PREFIX);
  } catch {
    // Ignore storage migration errors cleanly
  }
}

interface DafProfile {
  aspirantName: string;
  rollId: string;
  cadreLabel: string;
  homeState: string;
  district: string;
  streamOrClass: string;
  institutionName: string;
  optionalSubject: string;
  careerGoalNote: string;
  examMedium: string;
  targetAttemptYear: string;
}

const CADRE_STAGE_DISPLAY: Record<string, string> = {
  'class-10-12': 'Class 10–12 (Foundation Cadre)',
  'ug-early': 'UG Years 1–2 (Core Cadre)',
  'ug-final': 'UG Final / Graduate (Final Cadre)',
};

interface BoardAssessment {
  clarity: number;
  constitutionalNeutrality: number;
  administrativeTemperament: number;
  dafPolicyDepth?: number;
  composure?: number;
  strengths?: string;
  corrections?: string;
  modelAnswer?: string;
  feedback: string;
}

interface TurnTelemetry {
  durationSec: number;
  wordCount: number;
  wpm: number;
  fillerCount: number;
  clarityScore: number;
  lowClarityCount: number;
}

interface SpokenWordToken {
  id: string;
  text: string;
  confidence: number;
  lowClarity: boolean;
  isFiller: boolean;
  alternatives?: string[];
}

interface BoardTurn {
  questioner: string;
  question: string;
  answer: string;
  answeredAtIso?: string;
  assessment: BoardAssessment;
  telemetry: TurnTelemetry;
  tokens?: SpokenWordToken[];
}

interface PersistedInterviewSession {
  uid: string;
  started: boolean;
  difficultyId: InterviewDifficultyId;
  interviewMode: InterviewMode;
  turns: BoardTurn[];
  questioner: string;
  question: string;
  answer: string;
  spokenTokens: SpokenWordToken[];
  turnSeconds: number;
  sessionSeconds: number;
  currentReportId: string;
  boardMode: 'live_ai' | 'offline_rubric';
  updatedAt: number;
}

interface SavedInterviewHistoryEntry {
  reportId: string;
  trackTitle: string;
  overallScore100: number;
  upscScale10: number;
  upscMarks275: number;
  passed: boolean;
  avgWpm: number;
  executiveSummary: string;
  createdAt: string;
  turnBreakdowns?: TurnCoachingBreakdown[];
}

interface FlaggedPronunciationWord {
  word: string;
  syllables: string;
  heardAs: string;
  confidencePercent: number;
}

interface TurnCoachingBreakdown {
  turnNumber: number;
  questioner: string;
  question: string;
  whatYouSaid: string;
  whatWentWell: string;
  whatWentWrong: string;
  howToImproveNextTime: string;
  modelAnswer: string;
  wpm: number;
  clarityScore: number;
  answeredAtIso?: string;
}

interface InterviewPayload {
  questioner?: string;
  question?: string;
  assessment?: BoardAssessment;
}

type InterviewMode = 'live_av' | 'text_only';
type InterviewDifficultyId = 'easy' | 'mid' | 'hard' | 'graduation';

interface DifficultyConfig {
  id: InterviewDifficultyId;
  badge: string;
  title: 'Easy' | 'Mid' | 'Hard' | 'Main Official Final Interview Board';
  subtitleTag: string;
  description: string;
  turnsCount: number;
  focusAreas: string;
  personaInstruction: string;
  rubricDirective: string;
  requiresFull730?: boolean;
}

const INTERVIEW_DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    badge: 'Easy · Foundation & Confidence',
    title: 'Easy',
    subtitleTag: 'Foundation & Confidence · 3 Turns',
    description:
      'Warm, encouraging panel; focuses on self-introduction, clear communication, basic current affairs, and overcoming stage hesitation.',
    turnsCount: 3,
    focusAreas: 'Self-introduction, clarity of thought, basic current affairs & calm delivery',
    personaInstruction:
      'DIFFICULTY = EASY (Foundation & Confidence, 3 Turns). Adopt a warm, supportive, encouraging UPSC mentor/panelist tone that helps the candidate overcome stage hesitation. Keep questions accessible and conversational across 3 turns: (1) crisp self-introduction, motivation, and home-region pride; (2) explaining one core concept from their academic stream or optional subject simply; (3) one foundational current affairs or civic-awareness question with encouraging follow-up.',
    rubricDirective:
      'Grade encouragingly while reinforcing clear 3-point structure, steady pacing, and confidence.',
  },
  {
    id: 'mid',
    badge: 'Mid · Analytical & Policy Board',
    title: 'Mid',
    subtitleTag: 'Analytical & Policy Board · 5 Turns',
    description:
      'Balanced UPSC board tone; focuses on structured 3-point policy arguments, DAF background questions, optional subject basics, and ethical dilemmas.',
    turnsCount: 5,
    focusAreas: 'Structured 3-point policy arguments, DAF background, optional basics & ethical dilemmas',
    personaInstruction:
      'DIFFICULTY = MID (Analytical & Policy Board, 5 Turns). Conduct a balanced, probing Dholpur House UPSC interview across 5 turns covering: (1) home-state / district governance priority and solution framing; (2) connecting their academic stream & institution background to public administration; (3) optional subject core fundamentals applied to policy; (4) ethical dilemma testing constitutional neutrality and empathy; (5) balanced 3-point national policy view handling a polite counter-perspective.',
    rubricDirective:
      'Expect structured 3-point policy reasoning, practical administrative balance, and specific DAF linkage.',
  },
  {
    id: 'hard',
    badge: 'Hard · Dholpur House Stress & Final Board',
    title: 'Hard',
    subtitleTag: 'Dholpur House Stress & Final Board · 7 Turns',
    description:
      'Rigorous, high-pressure UPSC interview simulation; deep cross-questioning on DAF, constitutional neutrality, administrative crisis handling, and counter-arguments.',
    turnsCount: 7,
    focusAreas: 'Deep DAF interrogation, constitutional neutrality, crisis handling & stress counter-arguments',
    personaInstruction:
      'DIFFICULTY = HARD (Dholpur House Stress & Final Board, 7 Turns). Act as the senior UPSC Chairperson & Board Members at Dholpur House conducting a rigorous, high-pressure 7-turn Final Personality Test. Directly probe weaknesses or generalizations in the candidate’s previous answers across 7 turns: (1) tough structural & fiscal governance scrutiny on their home state/district; (2) high-stakes District Collector crisis with political pressure & statutory limits; (3) rigorous academic stream interrogation; (4) optional subject theoretical-to-field cross-examination; (5) ethical integrity & career-goal accountability; (6) national security / federalism / foreign policy analytical trap; (7) rapid-fire stress counter-argument testing composure.',
    rubricDirective:
      'Apply strict UPSC Dholpur House standards: challenge vague answers, verify constitutional precision, and evaluate stress composure rigorously.',
  },
  {
    id: 'graduation',
    badge: 'Main Official Final Interview Board · Dholpur House',
    title: 'Main Official Final Interview Board',
    subtitleTag: 'Main UPSC Personality Test · 9 Turns · Level 730 + Master 1–5',
    description:
      'The complete Dholpur House Final Interview Board unlocked after completing all 730 curriculum levels (Levels 1–730 + Master 1–5). 9-turn multi-member panel testing constitutional vision, crisis command, and service readiness.',
    turnsCount: 9,
    focusAreas: 'Capstone DAF audit, Constitutional jurisprudence, national/global strategy, ethics & service verdict',
    personaInstruction:
      'DIFFICULTY = MAIN OFFICIAL FINAL INTERVIEW BOARD (Main UPSC Personality Test, 9 Turns). You are the full 5-member UPSC Interview Board chaired at Dholpur House evaluating a candidate who has completed Levels 1–730 and Master 1–5. Conduct a thorough, dignified, high-stakes 9-turn Personality Test across: (1) DAF home state, district & academic synthesis; (2) foundational Constitutional morality & institutional balance; (3) optional subject policy mastery; (4) macro-economic & fiscal federalism priority; (5) real-world District Magistrate ethics & law-and-order pressure; (6) internal security, digital sovereignty & strategic affairs; (7) welfare delivery & social audit reform; (8) polite rapid counter-argument testing intellectual humility; (9) final closing reflection on lifelong public-service integrity.',
    rubricDirective:
      'Evaluate at full Final UPSC Board (275-mark) standard: test Constitutional fidelity, balanced temperament, crisp synthesis, and executive poise across all 9 turns.',
    requiresFull730: true,
  },
];

function normalizeStateName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const corrections: Record<string, string> = {
    'andhra predash': 'Andhra Pradesh',
    'andhra pradesh': 'Andhra Pradesh',
    telengana: 'Telangana',
    maharastra: 'Maharashtra',
    chattisgarh: 'Chhattisgarh',
    uttranchal: 'Uttarakhand',
    orissa: 'Odisha',
  };
  const key = trimmed.toLowerCase();
  return corrections[key] ?? trimmed;
}

function parseInterviewPayload(raw: string): InterviewPayload {
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  return JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned) as InterviewPayload;
}

const SINGLE_WORD_FILLER_RE = /^(um+|uh+|like|basically|actually)$/i;
const MULTI_WORD_FILLER_PAIR_RE = /^(you know|sort of|kind of)$/i;

const UPSC_SYLLABLE_DICTIONARY: Record<string, string> = {
  administrative: 'Ad-min-is-tra-tive',
  constitutional: 'Con-sti-tu-tion-al',
  accountability: 'Ac-count-a-bil-i-ty',
  decentralization: 'De-cen-tral-i-za-tion',
  decentralisation: 'De-cen-tral-i-sa-tion',
  sustainability: 'Sus-tain-a-bil-i-ty',
  transparency: 'Trans-par-en-cy',
  jurisprudence: 'Ju-ris-pru-dence',
  sovereignty: 'Sov-er-eign-ty',
  federalism: 'Fed-er-al-ism',
  governance: 'Gov-er-nance',
  bureaucracy: 'Bu-reau-cra-cy',
  implementation: 'Im-ple-men-ta-tion',
  infrastructure: 'In-fra-struc-ture',
  entrepreneurship: 'En-tre-pre-neur-ship',
  secularism: 'Sec-u-lar-ism',
  proportionality: 'Pro-por-tion-al-i-ty',
  environmental: 'En-vi-ron-men-tal',
  participation: 'Par-tic-i-pa-tion',
  vulnerability: 'Vul-ner-a-bil-i-ty',
  parliamentary: 'Par-lia-men-ta-ry',
  socioeconomic: 'So-ci-o-ec-o-nom-ic',
  municipality: 'Mu-nic-i-pal-i-ty',
  rehabilitation: 'Re-ha-bil-i-ta-tion',
  subsidiarity: 'Sub-sid-i-ar-i-ty',
};

function toPhoneticSyllables(rawWord: string): string {
  const clean = rawWord.replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, '');
  if (!clean) return rawWord;
  const known = UPSC_SYLLABLE_DICTIONARY[clean.toLowerCase()];
  if (known) return known;
  if (clean.length <= 4) return clean;
  const split = clean
    .replace(/([^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?)/gi, '$1-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return split.includes('-') ? split : clean;
}

function buildWordTokensFromChunk(
  chunkText: string,
  confidence: number,
  seedPrefix: string,
  alternatives: string[] = [],
): SpokenWordToken[] {
  const rawWords = chunkText.trim().split(/\s+/).filter(Boolean);
  const lowClarity = confidence > 0 && confidence < 0.85;
  return rawWords.map((word, index) => {
    const normalized = word.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').toLowerCase();
    const prevNormalized =
      index > 0
        ? rawWords[index - 1].replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').toLowerCase()
        : '';
    const nextNormalized =
      index + 1 < rawWords.length
        ? rawWords[index + 1].replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').toLowerCase()
        : '';
    const pairPrev = prevNormalized ? `${prevNormalized} ${normalized}` : '';
    const pairNext = nextNormalized ? `${normalized} ${nextNormalized}` : '';
    const isFiller =
      SINGLE_WORD_FILLER_RE.test(normalized) ||
      MULTI_WORD_FILLER_PAIR_RE.test(pairPrev) ||
      MULTI_WORD_FILLER_PAIR_RE.test(pairNext);

    return {
      id: `${seedPrefix}-${index}`,
      text: word,
      confidence,
      lowClarity,
      isFiller,
      ...(lowClarity && alternatives.length > 0 ? { alternatives } : {}),
    };
  });
}

function analyzeSpeechTelemetry(
  answerText: string,
  durationSec: number,
  tokens: SpokenWordToken[] = [],
): TurnTelemetry {
  const clean = answerText.trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const safeDuration = Math.max(1, durationSec);
  const wpm = wordCount > 0 ? Math.round((wordCount / safeDuration) * 60) : 0;
  const fillerMatches = clean.match(/\b(um+|uh+|like|basically|actually|you know|sort of|kind of)\b/gi);
  const fillerCount = fillerMatches ? fillerMatches.length : 0;
  const lowClarityCount = tokens.filter((t) => t.lowClarity).length;

  const confTokens = tokens.filter((t) => t.confidence > 0);
  let clarityScore = 100;
  if (confTokens.length > 0) {
    const avgConf = confTokens.reduce((s, t) => s + t.confidence, 0) / confTokens.length;
    clarityScore = Math.max(
      45,
      Math.min(100, Math.round(avgConf * 100 - Math.min(18, fillerCount * 3))),
    );
  } else if (wordCount > 0) {
    const fillerRatioPenalty = Math.round((fillerCount / wordCount) * 60);
    const pacePenalty = wpm > 175 ? 8 : wpm > 0 && wpm < 75 ? 6 : 0;
    clarityScore = Math.max(55, Math.min(98, 96 - fillerRatioPenalty - pacePenalty));
  }

  return {
    durationSec: safeDuration,
    wordCount,
    wpm,
    fillerCount,
    clarityScore,
    lowClarityCount,
  };
}

function buildOfflineDifficultyQuestion(
  difficulty: InterviewDifficultyId,
  turnNumber: number,
  profile: DafProfile,
  previousAnswer?: string,
): { questioner: string; question: string } {
  const name = profile.aspirantName.trim() || 'Candidate';
  const state = normalizeStateName(profile.homeState) || 'India';
  const locationLabel = profile.district ? `${profile.district}, ${state}` : state;
  const stream = profile.streamOrClass.trim() || 'your academic discipline';
  const institution = profile.institutionName.trim();
  const streamWithInst = institution ? `${stream} (${institution})` : stream;
  const optional = profile.optionalSubject.trim() || 'General Studies';
  const goal = profile.careerGoalNote.trim() || 'civil services leadership';

  const followUpCue =
    previousAnswer && previousAnswer.trim().length > 20
      ? 'Building on what you just outlined, '
      : '';

  if (difficulty === 'easy') {
    const easyPrompts: Array<{ questioner: string; question: string }> = [
      {
        questioner: 'Chairperson · Warm Opening',
        question: `Welcome to the board, ${name}. Please introduce yourself briefly, tell us about your academic journey in ${streamWithInst}, and share what inspires your goal of ${goal}.`,
      },
      {
        questioner: 'Board Member 1 · Core Concept',
        question: `${followUpCue}explain one fundamental concept from ${stream} or ${optional} in simple, everyday language as if briefing citizens at a district gram sabha.`,
      },
      {
        questioner: 'Board Member 2 · Home State & Current Affairs',
        question: `Looking at ${locationLabel}, what is one positive development initiative or civic awareness issue in the news recently, and why does it matter to young citizens?`,
      },
    ];
    return easyPrompts[Math.max(0, Math.min(easyPrompts.length - 1, turnNumber - 1))];
  }

  if (difficulty === 'mid') {
    const midPrompts: Array<{ questioner: string; question: string }> = [
      {
        questioner: 'Chairperson · DAF & Regional Governance',
        question: `Welcome, ${name}. Drawing on your familiarity with ${locationLabel}, identify one key public-service or livelihood priority there and present a structured three-point policy roadmap.`,
      },
      {
        questioner: 'Board Member 1 · Academic & Optional Link',
        question: `${followUpCue}how can analytical principles from ${stream} and ${optional} improve evidence-based district planning without neglecting citizen empathy?`,
      },
      {
        questioner: 'Board Member 2 · Ethical Dilemma',
        question: `Suppose an eligible citizen approaches your office late in the evening without complete digital documentation for an urgent welfare benefit. How do you balance procedural rules with compassionate administration?`,
      },
      {
        questioner: 'Board Member 3 · Counter-Perspective',
        question: `A critique suggests that digital public infrastructure sometimes excludes elderly or rural citizens. How do you defend technological modernization while safeguarding last-mile inclusion?`,
      },
      {
        questioner: 'Chairperson · Administrative Vision',
        question: `With your target set on ${goal}, outline three personal administrative values you will uphold consistently over the next decade of public service.`,
      },
    ];
    return midPrompts[Math.max(0, Math.min(midPrompts.length - 1, turnNumber - 1))];
  }

  if (difficulty === 'graduation') {
    const graduationPrompts: Array<{ questioner: string; question: string }> = [
      {
        questioner: 'UPSC Chairperson · DAF & Identity Synthesis',
        question: `Welcome to Dholpur House, ${name}. Having completed the full 730-level preparation cycle, reflect on your journey from ${locationLabel} through ${streamWithInst}: what defining administrative insight separates textbook knowledge from public leadership?`,
      },
      {
        questioner: 'Board Member 1 · Constitutional Morality',
        question: `${followUpCue}when majoritarian public sentiment clashes directly with Fundamental Rights under Articles 14, 19, and 21, how should civil servants uphold Constitutional morality without losing public trust?`,
      },
      {
        questioner: 'Board Member 2 · Optional Subject Mastery',
        question: `Take one foundational framework from ${optional} and demonstrate how a District Magistrate can apply it to resolve a stubborn inter-departmental delivery failure in ${state}.`,
      },
      {
        questioner: 'Board Member 3 · Fiscal Federalism & Economy',
        question: `With sub-national debt pressures rising alongside infrastructure ambitions, what practical balance should India strike between fiscal prudence, capex multipliers, and targeted social welfare?`,
      },
      {
        questioner: 'Board Member 4 · High-Stakes DM Dilemma',
        question: `During a tense communal flare-up in your district, social media rumours trigger a flash crowd near a sensitive site while senior politicians advise against strict curfew. Walk us through your exact statutory steps in the first two hours.`,
      },
      {
        questioner: 'Board Member 1 · Digital Governance & Inclusion',
        question: `AI and Digital Public Infrastructure are transforming Indian governance rapidly. Where must human administrative discretion remain irreplaceable to protect vulnerable citizens?`,
      },
      {
        questioner: 'Board Member 2 · Strategic & Global Posture',
        question: `How does India balance strategic autonomy across Indo-Pacific partnerships, Global South leadership, and resilient domestic supply chains in a multipolar decade?`,
      },
      {
        questioner: 'Board Member 3 · Rapid Counter-Argument',
        question: `A harsh critic remarks that Indian civil servants often prefer procedural safety over measurable citizen outcomes. Defend or critique this view objectively in 45 seconds.`,
      },
      {
        questioner: 'UPSC Chairperson · Capstone Closing Reflection',
        question: `Finally, ${name}, looking ahead at a 30-year career pursuing ${goal}, what single ethical guardrail will never be negotiable for you even under severe career cost?`,
      },
    ];
    return graduationPrompts[Math.max(0, Math.min(graduationPrompts.length - 1, turnNumber - 1))];
  }

  const hardPrompts: Array<{ questioner: string; question: string }> = [
    {
      questioner: 'Chairperson · DAF Structural Scrutiny',
      question: `Welcome to the Final Board, ${name}. In ${locationLabel}, what persistent structural bottleneck—fiscal, ecological, or institutional—holds back outcomes despite high headline spending, and what hard trade-off would you recommend?`,
    },
    {
      questioner: 'Board Member 1 · Crisis & Political Pressure',
      question: `${followUpCue}if an influential elected representative demands that you as District Magistrate prioritize non-verified beneficiaries during flood relief, cite your exact constitutional duty, statutory authority, and immediate 24-hour action.`,
    },
    {
      questioner: 'Board Member 2 · Stream Under Pressure',
      question: `Critics argue specialists from ${streamWithInst} often over-rely on rigid models when facing messy human realities on the ground. Why shouldn’t the board consider your training too theoretical for grassroots administration?`,
    },
    {
      questioner: 'Board Member 3 · Optional Subject Cross-Exam',
      question: `Take one contested debate inside ${optional} and justify both sides dispassionately—then defend which administrative stance best aligns with Constitutional morality.`,
    },
    {
      questioner: 'Board Member 4 · Federalism & National Policy',
      question: `When state priorities diverge from Centrally Sponsored Scheme guidelines on fiscal devolution or environmental clearances, how should an All-India Service officer maintain cooperative federalism without friction?`,
    },
    {
      questioner: 'Board Member 5 · Social Audit Accountability',
      question: `A flagship scheme reports 96% fund utilization on paper, yet independent social audits show severe delivery gaps. What concrete institutional accountability steps will you execute in 30 days?`,
    },
    {
      questioner: 'Chairperson · Final Stress Cross-Examination',
      question: `Finally, ${name}, if both lower bureaucracy and vested local groups resist your reform simultaneously—and media scrutiny intensifies—how do you sustain reform while remaining strictly within statutory bounds?`,
    },
  ];

  return hardPrompts[Math.max(0, Math.min(hardPrompts.length - 1, turnNumber - 1))];
}

function buildOfflineDifficultyAssessment(
  difficulty: InterviewDifficultyId,
  answerText: string,
  question: string,
  profile: DafProfile,
): BoardAssessment {
  const clean = answerText.trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
  const lower = clean.toLowerCase();
  const name = profile.aspirantName.trim() || 'Candidate';
  const state = normalizeStateName(profile.homeState) || 'India';
  const stream = profile.streamOrClass.trim() || 'my academic field';

  const hasStructureCue = /\b(first|second|third|step|point|three|finally|conclusion|summary|one|two)\b/.test(
    lower,
  );
  const hasConstitutionalCue = /\b(constitution|law|rule|neutral|impartial|transparent|citizen|article|equity|accountability|audit|sop|inclusive|ethics|statutory)\b/.test(
    lower,
  );

  const rigorPenalty = difficulty === 'hard' || difficulty === 'graduation' ? 1 : 0;
  const clarity = Math.min(9, Math.max(4, Math.round(5 + Math.min(words / 22, 2.5) + (hasStructureCue ? 1.5 : 0) - rigorPenalty)));
  const constitutionalNeutrality = Math.min(
    9,
    Math.max(4, Math.round(5.5 + (hasConstitutionalCue ? 2.5 : 1) + Math.min(words / 45, 1) - rigorPenalty)),
  );
  const administrativeTemperament = Math.min(
    9,
    Math.max(4, Math.round(5 + (hasStructureCue ? 2 : 0.8) + (words >= 25 ? 1.2 : 0) - rigorPenalty)),
  );
  const dafPolicyDepth = Math.min(9, Math.max(4, Math.round(5 + Math.min(words / 28, 3) - rigorPenalty)));
  const composure = Math.min(9, Math.max(4, Math.round(5.5 + (hasStructureCue ? 2 : 1.2) - rigorPenalty)));

  const strengths = hasStructureCue
    ? 'Clear, organized flow with good boardroom readability and calm pacing.'
    : 'Direct and earnest delivery that stays focused on the core question.';

  const corrections =
    words < 25
      ? `Your answer was too brief for a ${difficulty.toUpperCase()} board round. Use the 3-Part Formula: (1) Opening constitutional/policy principle, (2) Two concrete supporting points, and (3) A decisive closing takeaway.`
      : !hasStructureCue
        ? 'Signpost your points aloud ("First… Second… Finally…") so the board immediately tracks your reasoning.'
        : 'Anchor your argument with one concrete institutional mechanism, statutory article, or field example.';

  let modelAnswer = '';
  if (difficulty === 'easy') {
    modelAnswer = `"Good morning, Sir/Madam. I am ${name} from ${state}, currently focusing on ${stream}. My core strength lies in explaining ideas clearly and bridging academic concepts with public service. Whenever I address a question, I follow three habits: stating the core principle first, giving a practical illustration, and staying calm while listening carefully. Thank you."`;
  } else if (difficulty === 'mid') {
    modelAnswer = `"Thank you, Sir/Madam. While digital innovation accelerates service delivery across ${state}, genuine impact requires last-mile inclusion. I approach this through three pillars: first, retaining assisted offline touchpoints for vulnerable citizens; second, training local panchayat functionaries for grassroots adoption; and third, auditing outcomes by citizen grievance resolution rather than portal numbers alone."`;
  } else {
    const isFloodQuestion = /flood|beneficiary|representative/i.test(question);
    modelAnswer = isFloodQuestion
      ? `"Sir/Madam, in disaster relief, impartiality and speed are both constitutional obligations. First, I would politely explain to the representative that relief allocation is governed strictly by notified SDRF/NDMA criteria and verified lists. Second, I would log any recommended names into a documented 24-hour field verification queue. Third, I would publish verified lists transparently so genuine distress is addressed without compromising statutory neutrality."`
      : `"Sir/Madam, drawing from ${state}, sustainable reform requires aligning institutional coordination with statutory accountability. First, I would diagnose implementation gaps using block-level outcome audits. Second, I would anchor inter-departmental convergence on written timelines under existing rules. Finally, I would institutionalize public social audits so policy delivery withstands both vested pressure and administrative inertia."`;
  }

  return {
    clarity,
    constitutionalNeutrality,
    administrativeTemperament,
    dafPolicyDepth,
    composure,
    strengths,
    corrections,
    modelAnswer,
    feedback: `${strengths} ${corrections}`,
  };
}

export interface InterviewBoardSimulatorProps {
  unlocked?: boolean;
  completedLevelsCount?: number;
  completedMasterLevelsCount?: number;
  unlockedUpToDay?: number;
  isAdmin?: boolean;
  studentProfile?: StudentProfile | null;
  onOpenProfile?: () => void;
}

export function InterviewBoardSimulator({
  unlocked = false,
  completedLevelsCount = 0,
  completedMasterLevelsCount = 0,
  unlockedUpToDay = 1,
  isAdmin = false,
  studentProfile,
  onOpenProfile,
}: InterviewBoardSimulatorProps) {
  const progressCount = Math.min(
    730,
    Math.max(completedLevelsCount, unlocked || unlockedUpToDay > 730 ? 730 : 0),
  );
  const masterCompletedCount = Math.min(5, Math.max(0, completedMasterLevelsCount));
  const baseGraduationUnlocked = Boolean(
    unlocked || (progressCount >= 730 && masterCompletedCount >= 5),
  );
  const [adminPreviewGraduation, setAdminPreviewGraduation] = useState(false);
  const graduationUnlocked = Boolean(
    baseGraduationUnlocked || (isAdmin && adminPreviewGraduation),
  );

  const activeSessionUid = studentProfile?.uid || auth?.currentUser?.uid || 'local';

  const initialSessionSnapshot = useMemo<PersistedInterviewSession | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const storageKey = getScopedInterviewSessionKey(activeSessionUid);
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<PersistedInterviewSession>;
      if (!parsed.started) return null;
      if (parsed.uid && parsed.uid !== activeSessionUid) {
        return null;
      }
      if (typeof parsed.updatedAt === 'number' && Date.now() - parsed.updatedAt > 7 * 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(storageKey);
        return null;
      }
      return {
        uid: parsed.uid || activeSessionUid,
        started: true,
        difficultyId: parsed.difficultyId || 'easy',
        interviewMode: parsed.interviewMode || 'live_av',
        turns: Array.isArray(parsed.turns) ? parsed.turns : [],
        questioner: parsed.questioner || 'Board Chairperson',
        question: parsed.question || '',
        answer: parsed.answer || '',
        spokenTokens: Array.isArray(parsed.spokenTokens) ? parsed.spokenTokens : [],
        turnSeconds: typeof parsed.turnSeconds === 'number' ? parsed.turnSeconds : 0,
        sessionSeconds: typeof parsed.sessionSeconds === 'number' ? parsed.sessionSeconds : 0,
        currentReportId: parsed.currentReportId || `interview_${Date.now()}`,
        boardMode: parsed.boardMode === 'live_ai' ? 'live_ai' : 'offline_rubric',
        updatedAt: Date.now(),
      };
    } catch {
      return null;
    }
  }, [studentProfile?.uid]);

  const [selectedDifficultyId, setSelectedDifficultyId] = useState<InterviewDifficultyId>(
    () => initialSessionSnapshot?.difficultyId ?? 'easy',
  );
  const [interviewMode, setInterviewMode] = useState<InterviewMode>(
    () => initialSessionSnapshot?.interviewMode ?? 'live_av',
  );
  const [firestoreCadreFallback, setFirestoreCadreFallback] = useState<Partial<DafProfile> | null>(null);
  const [dafInlineOverrides, setDafInlineOverrides] = useState<Partial<DafProfile>>({});
  const [inlineEditingDaf, setInlineEditingDaf] = useState(false);

  const [started, setStarted] = useState(() => Boolean(initialSessionSnapshot?.started));
  const [question, setQuestion] = useState(() => initialSessionSnapshot?.question ?? '');
  const [questioner, setQuestioner] = useState(
    () => initialSessionSnapshot?.questioner ?? 'Board Chairperson',
  );
  const [answer, setAnswer] = useState(() => initialSessionSnapshot?.answer ?? '');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [spokenTokens, setSpokenTokens] = useState<SpokenWordToken[]>(
    () => initialSessionSnapshot?.spokenTokens ?? [],
  );
  const [turns, setTurns] = useState<BoardTurn[]>(
    () => initialSessionSnapshot?.turns ?? [],
  );
  const [busy, setBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(() =>
    initialSessionSnapshot
      ? `Session restored at Turn ${initialSessionSnapshot.turns.length + (initialSessionSnapshot.question ? 1 : 0)} — previous spoken transcripts preserved.`
      : null,
  );
  const [boardMode, setBoardMode] = useState<'live_ai' | 'offline_rubric'>(() =>
    initialSessionSnapshot?.boardMode ??
    (isLiveGeminiAvailable() || Boolean(getStoredGroqKey()) ? 'live_ai' : 'offline_rubric'),
  );

  // BYOK Free API Key Settings & Saved History
  const [showAiSettings, setShowAiSettings] = useState(false);
  const [userGeminiKey, setUserGeminiKey] = useState(() => getStoredGeminiUserKey());
  const [userGroqKey, setUserGroqKey] = useState(() => getStoredGroqKey());
  const [savedHistory, setSavedHistory] = useState<SavedInterviewHistoryEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const activeUid = studentProfile?.uid || auth?.currentUser?.uid || null;
      const raw = window.localStorage.getItem(getScopedInterviewReportsKey(activeUid));
      const parsed = raw ? (JSON.parse(raw) as SavedInterviewHistoryEntry[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const activeUid = studentProfile?.uid || auth?.currentUser?.uid || null;
      const raw = window.localStorage.getItem(getScopedInterviewReportsKey(activeUid));
      const parsed = raw ? (JSON.parse(raw) as SavedInterviewHistoryEntry[]) : [];
      setSavedHistory(Array.isArray(parsed) ? parsed : []);
    } catch {
      setSavedHistory([]);
    }
  }, [studentProfile?.uid]);

  // Audio / Video / Speech states
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [cameraAvailable, setCameraAvailable] = useState(true);
  const [aiVoiceEnabled, setAiVoiceEnabled] = useState(true);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [autoSendOnPause, setAutoSendOnPause] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(
    () => initialSessionSnapshot?.sessionSeconds ?? 0,
  );
  const [turnSeconds, setTurnSeconds] = useState(
    () => initialSessionSnapshot?.turnSeconds ?? 0,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentReportId, setCurrentReportId] = useState(
    () => initialSessionSnapshot?.currentReportId ?? `interview_${Date.now()}`,
  );
  const [reportSaveStatus, setReportSaveStatus] = useState<
    'idle' | 'saving' | 'saved_cloud' | 'saved_local'
  >('idle');
  const [aiReportEnrichment, setAiReportEnrichment] = useState<{
    executiveSummary?: string;
    topActionSteps?: string[];
    turnDiagnoses?: Array<{
      whatWentWell?: string;
      whatWentWrong?: string;
      howToImproveNextTime?: string;
      modelAnswer?: string;
    }>;
  } | null>(null);
  const savedReportIdRef = useRef<string | null>(null);

  // Fallback read from Firestore users/{uid}/profile/main only if studentProfile prop wasn't passed
  useEffect(() => {
    if (studentProfile || !db || !auth?.currentUser?.uid) return;
    let active = true;
    const uid = auth.currentUser.uid;
    getDoc(doc(db, 'users', uid, 'profile', 'main'))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const data = snap.data();
        setFirestoreCadreFallback({
          aspirantName: typeof data.displayName === 'string' ? data.displayName : '',
          rollId:
            (typeof data.aspirantRollId === 'string' && data.aspirantRollId) ||
            (typeof data.rollId === 'string' && data.rollId) ||
            '',
          cadreLabel:
            typeof data.academicStage === 'string' && data.academicStage in CADRE_STAGE_DISPLAY
              ? CADRE_STAGE_DISPLAY[data.academicStage]
              : '',
          homeState: typeof data.homeState === 'string' ? data.homeState : '',
          district: typeof data.district === 'string' ? data.district : '',
          streamOrClass: typeof data.streamOrClass === 'string' ? data.streamOrClass : '',
          institutionName: typeof data.institutionName === 'string' ? data.institutionName : '',
          optionalSubject: typeof data.optionalSubject === 'string' ? data.optionalSubject : '',
          careerGoalNote: typeof data.careerGoalNote === 'string' ? data.careerGoalNote : '',
          examMedium: typeof data.examMedium === 'string' ? data.examMedium : '',
          targetAttemptYear: typeof data.targetAttemptYear === 'string' ? data.targetAttemptYear : '',
        });
      })
      .catch(() => {
        // Graceful fallback to auth.currentUser and defaults
      });
    return () => {
      active = false;
    };
  }, [studentProfile]);

  const linkedDafProfile = useMemo<DafProfile>(() => {
    const cadre = studentProfile?.cadre;
    const authUser = auth?.currentUser;
    const fallbackName =
      authUser?.displayName?.trim() ||
      authUser?.email?.split('@')[0] ||
      'UPSC Aspirant';

    const rawName =
      cadre?.displayName?.trim() ||
      studentProfile?.displayName?.trim() ||
      firestoreCadreFallback?.aspirantName?.trim() ||
      fallbackName;

    const rawState =
      dafInlineOverrides.homeState ??
      (cadre?.homeState?.trim() ||
        firestoreCadreFallback?.homeState?.trim() ||
        '');

    const baseCadreLabel =
      (cadre?.academicStage && CADRE_STAGE_DISPLAY[cadre.academicStage]) ||
      firestoreCadreFallback?.cadreLabel ||
      CADRE_STAGE_DISPLAY['ug-early'];

    return {
      aspirantName: dafInlineOverrides.aspirantName ?? rawName,
      rollId:
        dafInlineOverrides.rollId ??
        (studentProfile?.aspirantRollId?.trim() ||
          firestoreCadreFallback?.rollId?.trim() ||
          'IAS-2026-CADRE'),
      cadreLabel: dafInlineOverrides.cadreLabel ?? baseCadreLabel,
      homeState: normalizeStateName(rawState),
      district: dafInlineOverrides.district ?? (cadre?.district?.trim() || firestoreCadreFallback?.district?.trim() || ''),
      streamOrClass: dafInlineOverrides.streamOrClass ?? (cadre?.streamOrClass?.trim() || firestoreCadreFallback?.streamOrClass?.trim() || ''),
      institutionName: dafInlineOverrides.institutionName ?? (cadre?.institutionName?.trim() || firestoreCadreFallback?.institutionName?.trim() || ''),
      optionalSubject: dafInlineOverrides.optionalSubject ?? (cadre?.optionalSubject?.trim() || firestoreCadreFallback?.optionalSubject?.trim() || ''),
      careerGoalNote: dafInlineOverrides.careerGoalNote ?? (cadre?.careerGoalNote?.trim() || firestoreCadreFallback?.careerGoalNote?.trim() || ''),
      examMedium: dafInlineOverrides.examMedium ?? (cadre?.examMedium?.trim() || firestoreCadreFallback?.examMedium?.trim() || 'English'),
      targetAttemptYear: dafInlineOverrides.targetAttemptYear ?? (cadre?.targetAttemptYear?.trim() || firestoreCadreFallback?.targetAttemptYear?.trim() || '2027'),
    };
  }, [studentProfile, firestoreCadreFallback, dafInlineOverrides]);

  const hasIncompleteDafFields =
    !linkedDafProfile.homeState ||
    !linkedDafProfile.streamOrClass ||
    !linkedDafProfile.optionalSubject;

  const activeDifficulty = useMemo(
    () => INTERVIEW_DIFFICULTIES.find((d) => d.id === selectedDifficultyId) ?? INTERVIEW_DIFFICULTIES[0],
    [selectedDifficultyId],
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const hardwareSessionTokenRef = useRef(0);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isListeningRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const autoSendTimerRef = useRef<number | null>(null);
  const speechAutoListenTimerRef = useRef<number | null>(null);
  const startListeningRef = useRef<() => void>(() => { });
  const requestBoardTurnRef = useRef<
    (answeredTurn?: {
      question: string;
      questioner: string;
      answer: string;
      durationSec: number;
      tokens?: SpokenWordToken[];
    }) => Promise<void>
  >(async () => {});
  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);
  const latestAnswerRef = useRef('');
  const latestSpokenTokensRef = useRef<SpokenWordToken[]>([]);
  const latestQuestionRef = useRef('');
  const latestQuestionerRef = useRef('Board Chairperson');
  const busyRef = useRef(false);
  const turnSecondsRef = useRef(0);

  latestAnswerRef.current = answer;
  latestSpokenTokensRef.current = spokenTokens;
  latestQuestionRef.current = question;
  latestQuestionerRef.current = questioner;
  busyRef.current = busy;
  turnSecondsRef.current = turnSeconds;

  useEffect(() => {
    if (selectedDifficultyId === 'graduation' && !graduationUnlocked) {
      setSelectedDifficultyId('easy');
    }
  }, [selectedDifficultyId, graduationUnlocked]);

  useEffect(() => {
    if (videoRef.current && mediaStreamRef.current && cameraEnabled) {
      videoRef.current.srcObject = mediaStreamRef.current;
      videoRef.current.play().catch(() => { });
    }
  }, [started, cameraEnabled, interviewMode]);

  useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTop = transcriptScrollRef.current.scrollHeight;
    }
  }, [answer, interimTranscript, spokenTokens.length]);

  const stopAllHardware = useCallback(() => {
    hardwareSessionTokenRef.current += 1;
    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (autoSendTimerRef.current) {
      window.clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    if (speechAutoListenTimerRef.current) {
      window.clearTimeout(speechAutoListenTimerRef.current);
      speechAutoListenTimerRef.current = null;
    }
    if (animFrameRef.current) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        isListeningRef.current = false;
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
    setMicLevel(0);

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => { });
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAiSpeaking(false);
  }, []);

  useEffect(() => {
    const win = window as WindowWithSpeechAndAudio;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
    return () => {
      stopAllHardware();
    };
  }, [stopAllHardware]);

  // Lock background page scroll while full-screen session or scorecard overlay is open
  useEffect(() => {
    if (!started || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [started]);

  // Keep Full Screen toggle synced with browser fullscreen state (graceful fallback on iOS Safari)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncFullscreen = () => {
      const docExt = document as DocumentWithWebkitFullscreen;
      const fsElement = document.fullscreenElement || docExt.webkitFullscreenElement;
      setIsFullscreen(Boolean(fsElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const toggleBrowserFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      const docExt = document as DocumentWithWebkitFullscreen;
      const rootExt = document.documentElement as ElementWithWebkitFullscreen;
      const fsElement = document.fullscreenElement || docExt.webkitFullscreenElement;
      if (fsElement) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (docExt.webkitExitFullscreen) {
          await docExt.webkitExitFullscreen();
        }
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (rootExt.webkitRequestFullscreen) {
        await rootExt.webkitRequestFullscreen();
      } else {
        setStatusNotice('Fullscreen mode is handled natively by your mobile browser — scroll inside this board overlay.');
      }
    } catch {
      setStatusNotice('Browser prevented fullscreen expansion; active overlay remains pinned full-viewport.');
    }
  }, []);

  // Session & turn clocks
  useEffect(() => {
    if (!started || (!question && turns.length >= activeDifficulty.turnsCount)) return;
    const id = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
      setTurnSeconds((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, question, turns.length, activeDifficulty.turnsCount]);

  const speakText = useCallback(
    (text: string, options?: { autoListenOnEnd?: boolean; rate?: number }) => {
      if (speechAutoListenTimerRef.current) {
        window.clearTimeout(speechAutoListenTimerRef.current);
        speechAutoListenTimerRef.current = null;
      }

      const scheduleAutoListen = () => {
        if (
          options?.autoListenOnEnd &&
          speechSupported &&
          !busyRef.current &&
          Boolean(latestQuestionRef.current) &&
          !isListeningRef.current
        ) {
          speechAutoListenTimerRef.current = window.setTimeout(() => {
            if (!busyRef.current && Boolean(latestQuestionRef.current) && !isListeningRef.current) {
              startListeningRef.current();
            }
          }, 220);
        }
      };

      if (!aiVoiceEnabled || !text.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setAiSpeaking(false);
        scheduleAutoListen();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice =
        voices.find((v) => /en-IN/i.test(v.lang)) ||
        voices.find((v) => /en-GB/i.test(v.lang)) ||
        voices.find((v) => /en/i.test(v.lang));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      utterance.rate = options?.rate ?? 0.96;
      utterance.pitch = 0.96;

      let settled = false;
      const finishUtterance = () => {
        if (settled) return;
        settled = true;
        if (speechAutoListenTimerRef.current) {
          window.clearTimeout(speechAutoListenTimerRef.current);
          speechAutoListenTimerRef.current = null;
        }
        setAiSpeaking(false);
        scheduleAutoListen();
      };

      utterance.onstart = () => setAiSpeaking(true);
      utterance.onend = finishUtterance;
      utterance.onerror = finishUtterance;

      window.speechSynthesis.speak(utterance);

      if (options?.autoListenOnEnd) {
        const approxSpeechMs = Math.min(18000, Math.max(3500, text.split(/\s+/).length * 460));
        speechAutoListenTimerRef.current = window.setTimeout(() => {
          finishUtterance();
        }, approxSpeechMs);
      }
    },
    [aiVoiceEnabled, speechSupported],
  );

  const speakWordPronunciation = useCallback((word: string) => {
    if (!word.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word.trim());
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => /en-IN/i.test(v.lang)) ||
      voices.find((v) => /en-GB/i.test(v.lang)) ||
      voices.find((v) => /en/i.test(v.lang));
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.rate = 0.82;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }, []);

  // Speak each new question automatically and auto-arm live microphone on completion
  useEffect(() => {
    if (started && question) {
      const timer = window.setTimeout(() => {
        if (aiVoiceEnabled) {
          speakText(`${questioner} asks: ${question}`, { autoListenOnEnd: true });
        } else if (speechSupported && !isListeningRef.current && !busyRef.current) {
          startListeningRef.current();
        }
      }, 220);
      return () => {
        window.clearTimeout(timer);
        if (speechAutoListenTimerRef.current) {
          window.clearTimeout(speechAutoListenTimerRef.current);
          speechAutoListenTimerRef.current = null;
        }
      };
    }
  }, [started, question, questioner, aiVoiceEnabled, speechSupported, speakText]);

  const startCameraAndMicMeter = useCallback(async (withVideo: boolean) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraAvailable(false);
      return;
    }
    const token = ++hardwareSessionTokenRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: withVideo ? { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: 'user' } : false,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      if (token !== hardwareSessionTokenRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStreamRef.current = stream;
      const hasVideoTrack = stream.getVideoTracks().length > 0;
      setCameraAvailable(hasVideoTrack);
      setCameraEnabled(hasVideoTrack);

      if (videoRef.current && hasVideoTrack) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => { });
      }

      const win = window as WindowWithSpeechAndAudio;
      const AudioCtx = window.AudioContext || win.webkitAudioContext;
      if (AudioCtx && stream.getAudioTracks().length > 0) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 85;
        highpass.Q.value = 0.7;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 7500;
        lowpass.Q.value = 0.7;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) sum += data[i];
          const avg = sum / data.length;
          setMicLevel(Math.min(100, Math.round((avg / 140) * 100)));
          animFrameRef.current = window.requestAnimationFrame(updateMeter);
        };
        updateMeter();
      }
    } catch {
      setCameraAvailable(false);
      setCameraEnabled(false);
    }
  }, []);

  const toggleCameraTrack = () => {
    const stream = mediaStreamRef.current;
    if (!stream) return;
    const videoTracks = stream.getVideoTracks();
    if (videoTracks.length === 0) return;
    const next = !cameraEnabled;
    videoTracks.forEach((t) => {
      t.enabled = next;
    });
    setCameraEnabled(next);
  };

  const stopListening = useCallback(() => {
    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (autoSendTimerRef.current) {
      window.clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    if (speechAutoListenTimerRef.current) {
      window.clearTimeout(speechAutoListenTimerRef.current);
      speechAutoListenTimerRef.current = null;
    }
    isListeningRef.current = false;
    setIsListening(false);
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }
  }, []);

  const submitTurnProgrammatically = useCallback(
    async (textToSubmit: string) => {
      const cleaned = textToSubmit.trim();
      if (!cleaned || busyRef.current || !latestQuestionRef.current) return;
      stopListening();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      await requestBoardTurnRef.current({
        question: latestQuestionRef.current,
        questioner: latestQuestionerRef.current,
        answer: cleaned,
        durationSec: turnSecondsRef.current,
        tokens: latestSpokenTokensRef.current,
      });
    },
    [stopListening],
  );

  const startListening = useCallback(() => {
    const win = window as WindowWithSpeechAndAudio;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setStatusNotice('Live Speech-to-Text is not supported in this browser; please type your response below.');
      return;
    }

    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setAiSpeaking(false);
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort?.();
      } catch {
        // Ignore previous instance abort
      }
    }

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognition.lang = 'en-IN';

    recognition.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalChunk = '';
      let interimChunk = '';
      const newTokens: SpokenWordToken[] = [];

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (!res) continue;
        const alt = res[0];
        const rawText = typeof alt?.transcript === 'string' ? alt.transcript : '';
        if (res.isFinal) {
          const trimmedSeg = rawText.trim();
          if (trimmedSeg) {
            finalChunk += `${trimmedSeg} `;
            const segConfidence = typeof alt?.confidence === 'number' ? alt.confidence : 0;
            const altTexts: string[] = [];
            for (let k = 1; k < Math.min(3, res.length ?? 1); k += 1) {
              const candidate = res?.[k]?.transcript;
              if (
                typeof candidate === 'string' &&
                candidate.trim() &&
                candidate.trim().toLowerCase() !== trimmedSeg.toLowerCase()
              ) {
                altTexts.push(candidate.trim());
              }
            }
            newTokens.push(
              ...buildWordTokensFromChunk(trimmedSeg, segConfidence, `${Date.now()}-${i}`, altTexts),
            );
          }
        } else {
          interimChunk += rawText;
        }
      }

      if (finalChunk.trim()) {
        setAnswer((prev) => {
          const base = prev.trim();
          const updated = base ? `${base} ${finalChunk.trim()}` : finalChunk.trim();
          latestAnswerRef.current = updated;
          return updated;
        });
        if (newTokens.length > 0) {
          setSpokenTokens((prev) => {
            const nextTokens = [...prev, ...newTokens];
            latestSpokenTokensRef.current = nextTokens;
            return nextTokens;
          });
        }
      }
      setInterimTranscript(interimChunk);

      if (autoSendTimerRef.current) {
        window.clearTimeout(autoSendTimerRef.current);
      }
      if (autoSendOnPause && (finalChunk || latestAnswerRef.current.trim().length > 15)) {
        autoSendTimerRef.current = window.setTimeout(() => {
          if (latestAnswerRef.current.trim().length > 10) {
            void submitTurnProgrammatically(latestAnswerRef.current);
          }
        }, 3500);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatusNotice('Microphone access was blocked by the browser. Allow mic permission or type your answer.');
        isListeningRef.current = false;
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      setInterimTranscript('');
      if (isListeningRef.current) {
        restartTimerRef.current = window.setTimeout(() => {
          if (!isListeningRef.current) return;
          try {
            recognition.start();
          } catch {
            setIsListening(false);
            isListeningRef.current = false;
          }
        }, 120);
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [autoSendOnPause, submitTurnProgrammatically]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Persist active interview session continuously in localStorage so reloads resume mid-turn
  useEffect(() => {
    if (typeof window === 'undefined' || !started) return;
    try {
      const payload: PersistedInterviewSession = {
        uid: activeSessionUid,
        started,
        difficultyId: selectedDifficultyId,
        interviewMode,
        turns,
        questioner,
        question,
        answer,
        spokenTokens,
        turnSeconds,
        sessionSeconds,
        currentReportId,
        boardMode,
        updatedAt: Date.now(),
      };
      window.localStorage.setItem(getScopedInterviewSessionKey(activeSessionUid), JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    started,
    selectedDifficultyId,
    interviewMode,
    turns,
    questioner,
    question,
    answer,
    spokenTokens,
    turnSeconds,
    sessionSeconds,
    currentReportId,
    boardMode,
    activeSessionUid,
  ]);

  // Re-initialize noise-filtered audio/camera stream when resuming an active A/V session after reload
  const resumedHardwareInitRef = useRef(false);
  useEffect(() => {
    if (
      resumedHardwareInitRef.current ||
      !started ||
      !question ||
      interviewMode !== 'live_av' ||
      mediaStreamRef.current
    ) {
      return;
    }
    resumedHardwareInitRef.current = true;
    void startCameraAndMicMeter(true);
  }, [started, question, interviewMode, startCameraAndMicMeter]);

  const requestBoardTurn = async (answeredTurn?: {
    question: string;
    questioner: string;
    answer: string;
    durationSec: number;
    tokens?: SpokenWordToken[];
  }) => {
    setBusy(true);
    setStatusNotice(null);
    const totalTurns = activeDifficulty.turnsCount;
    const completedTurnCount = turns.length + (answeredTurn ? 1 : 0);
    const nextTurnNumber = answeredTurn ? completedTurnCount + 1 : 1;

    const effectiveProfile: DafProfile = {
      ...linkedDafProfile,
      homeState: normalizeStateName(linkedDafProfile.homeState) || 'India',
      streamOrClass: linkedDafProfile.streamOrClass || 'General Studies Foundation',
      optionalSubject: linkedDafProfile.optionalSubject || 'General Studies',
      careerGoalNote: linkedDafProfile.careerGoalNote || 'Indian Administrative Service (IAS)',
    };

    try {
      const transcript = turns.map((turn, index) => ({
        turn: index + 1,
        speaker: turn.questioner,
        question: turn.question,
        studentResponse: turn.answer,
        assessment: turn.assessment,
      }));
      if (answeredTurn) {
        transcript.push({
          turn: turns.length + 1,
          speaker: answeredTurn.questioner,
          question: answeredTurn.question,
          studentResponse: answeredTurn.answer,
          assessment: {
            clarity: 0,
            constitutionalNeutrality: 0,
            administrativeTemperament: 0,
            feedback: '',
          },
        });
      }

      const prompt = `${activeDifficulty.personaInstruction}
Selected Difficulty: ${activeDifficulty.title.toUpperCase()} — ${activeDifficulty.subtitleTag}.
Evaluation Rubric Focus: ${activeDifficulty.rubricDirective}
Candidate Linked DAF Profile: ${JSON.stringify(effectiveProfile)}
Session history: ${JSON.stringify(transcript)}
Turn to ask next: ${nextTurnNumber} of ${totalTurns}.
Rules:
1. Ask exactly one clear, spoken-friendly question calibrated to "${activeDifficulty.title}" difficulty.
2. From turn 2 onward, reference a specific point from the candidate's previous answer so the board interaction feels authentic and dynamic.
3. ${answeredTurn ? `Evaluate this latest response thoroughly under ${activeDifficulty.title} board standards: "${answeredTurn.answer}"` : 'Start the session and ask turn 1.'}
Return ONLY valid JSON with shape:
{
  "questioner": "Panelist / Chairperson role",
  "question": "one crisp spoken question (empty string if completedTurnCount == ${totalTurns})",
  "assessment": null for opening turn OR {
    "clarity": 0-10,
    "constitutionalNeutrality": 0-10,
    "administrativeTemperament": 0-10,
    "dafPolicyDepth": 0-10,
    "composure": 0-10,
    "strengths": "1-2 concise sentences on what worked well",
    "corrections": "specific delivery, structure, or content improvements",
    "modelAnswer": "a polished 45-75 second board-ready model response showing exact phrasing to use",
    "feedback": "concise overall coaching note"
  }
}`;

      const result = await generateInterviewAiJson(prompt);
      const payload = parseInterviewPayload(result.text);
      if (answeredTurn && !payload.assessment) {
        throw new Error('The board response did not include a scorecard.');
      }
      if (!answeredTurn && !payload.question) {
        throw new Error('The board did not return an opening question.');
      }

      setBoardMode('live_ai');
      if (answeredTurn && payload.assessment) {
        const telemetry = analyzeSpeechTelemetry(
          answeredTurn.answer,
          answeredTurn.durationSec,
          answeredTurn.tokens ?? spokenTokens,
        );
        setTurns((previous) => [
          ...previous,
          {
            question: answeredTurn.question,
            questioner: answeredTurn.questioner,
            answer: answeredTurn.answer,
            answeredAtIso: new Date().toISOString(),
            assessment: payload.assessment!,
            telemetry,
            tokens: answeredTurn.tokens ?? spokenTokens,
          },
        ]);
      }

      if (payload.question && completedTurnCount < totalTurns) {
        setQuestioner(payload.questioner || 'Board Chairperson');
        setQuestion(payload.question);
        setAnswer('');
        setInterimTranscript('');
        setSpokenTokens([]);
        latestSpokenTokensRef.current = [];
        setTurnSeconds(0);
      } else {
        setQuestion('');
        stopAllHardware();
      }
    } catch (requestError) {
      setBoardMode('offline_rubric');
      const reason =
        requestError instanceof Error ? requestError.message : 'Live Gemini unavailable';
      setStatusNotice(`Offline Coaching Mode active (${reason}). Voice, camera & post-session answer rewrites remain active.`);

      if (answeredTurn) {
        const offlineAssessment = buildOfflineDifficultyAssessment(
          selectedDifficultyId,
          answeredTurn.answer,
          answeredTurn.question,
          effectiveProfile,
        );
        const telemetry = analyzeSpeechTelemetry(
          answeredTurn.answer,
          answeredTurn.durationSec,
          answeredTurn.tokens ?? spokenTokens,
        );
        setTurns((previous) => [
          ...previous,
          {
            question: answeredTurn.question,
            questioner: answeredTurn.questioner,
            answer: answeredTurn.answer,
            answeredAtIso: new Date().toISOString(),
            assessment: offlineAssessment,
            telemetry,
            tokens: answeredTurn.tokens ?? spokenTokens,
          },
        ]);
      }

      if (completedTurnCount < totalTurns) {
        const nextPrompt = buildOfflineDifficultyQuestion(
          selectedDifficultyId,
          nextTurnNumber,
          effectiveProfile,
          answeredTurn?.answer,
        );
        setQuestioner(nextPrompt.questioner);
        setQuestion(nextPrompt.question);
        setAnswer('');
        setInterimTranscript('');
        setSpokenTokens([]);
        latestSpokenTokensRef.current = [];
        setTurnSeconds(0);
      } else {
        setQuestion('');
        stopAllHardware();
      }
    } finally {
      setBusy(false);
    }
  };
  requestBoardTurnRef.current = requestBoardTurn;

  const startInterview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedDifficultyId === 'graduation' && !graduationUnlocked) {
      setStatusNotice(
        `Complete all 730 curriculum levels to unlock the Official Final Graduation Board (current progress: ${progressCount} / 730).`,
      );
      return;
    }
    setStarted(true);
    setTurns([]);
    setSpokenTokens([]);
    latestSpokenTokensRef.current = [];
    setSessionSeconds(0);
    setTurnSeconds(0);
    setCurrentReportId(`interview_${Date.now()}`);
    setReportSaveStatus('idle');
    setAiReportEnrichment(null);
    savedReportIdRef.current = null;

    if (interviewMode === 'live_av') {
      await startCameraAndMicMeter(true);
    }
    await requestBoardTurn();
  };

  const submitInterviewAnswer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const combined = `${answer} ${interimTranscript}`.trim();
    if (!combined || busy) return;
    stopListening();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    await requestBoardTurn({
      question,
      questioner,
      answer: combined,
      durationSec: turnSeconds,
      tokens: spokenTokens,
    });
  };

  const resetBoardroom = () => {
    stopAllHardware();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(getScopedInterviewSessionKey(activeSessionUid));
        window.localStorage.removeItem(INTERVIEW_SESSION_STORAGE_PREFIX);
      } catch {
        // ignore storage errors
      }
    }
    resumedHardwareInitRef.current = false;
    if (typeof document !== 'undefined') {
      try {
        const docExt = document as DocumentWithWebkitFullscreen;
        if (document.fullscreenElement && document.exitFullscreen) {
          void document.exitFullscreen().catch(() => { });
        } else if (docExt.webkitFullscreenElement && docExt.webkitExitFullscreen) {
          docExt.webkitExitFullscreen();
        }
      } catch {
        // Ignore fullscreen exit errors on mobile browsers
      }
    }
    setStarted(false);
    setQuestion('');
    setAnswer('');
    setInterimTranscript('');
    setSpokenTokens([]);
    latestSpokenTokensRef.current = [];
    setTurns([]);
    setSessionSeconds(0);
    setTurnSeconds(0);
    setStatusNotice(null);
    setReportSaveStatus('idle');
    setAiReportEnrichment(null);
    savedReportIdRef.current = null;
  };

  const finalReport = useMemo(() => {
    if (turns.length === 0) return null;
    const count = turns.length;
    const avgClarity = turns.reduce((s, t) => s + t.assessment.clarity, 0) / count;
    const avgNeutrality = turns.reduce((s, t) => s + t.assessment.constitutionalNeutrality, 0) / count;
    const avgTemperament = turns.reduce((s, t) => s + t.assessment.administrativeTemperament, 0) / count;
    const avgDepth =
      turns.reduce((s, t) => s + (t.assessment.dafPolicyDepth ?? t.assessment.clarity), 0) / count;
    const avgComposure =
      turns.reduce((s, t) => s + (t.assessment.composure ?? t.assessment.constitutionalNeutrality), 0) /
      count;

    const totalWords = turns.reduce((s, t) => s + t.telemetry.wordCount, 0);
    const totalSeconds = turns.reduce((s, t) => s + t.telemetry.durationSec, 0);
    const totalFillers = turns.reduce((s, t) => s + t.telemetry.fillerCount, 0);
    const avgWpm = totalSeconds > 0 ? Math.round((totalWords / totalSeconds) * 60) : 0;
    const avgSpeechClarity =
      turns.reduce((s, t) => s + t.telemetry.clarityScore, 0) / count;

    // 4 UPSC Pillars (/25 each = 100)
    const contentDepth = Math.min(
      25,
      Math.max(8, Math.round(((avgNeutrality + avgDepth + avgTemperament) / 30) * 25)),
    );
    const pacePenalty =
      avgWpm > 155 || (avgWpm > 0 && avgWpm < 95) ? 2 : 0;
    const fillerPenalty = Math.min(4, Math.floor(totalFillers / 2));
    const pronunciationClarity = Math.min(
      25,
      Math.max(8, Math.round((avgSpeechClarity / 100) * 25) - pacePenalty - fillerPenalty),
    );
    const confidenceStructure = Math.min(
      25,
      Math.max(8, Math.round(((avgComposure + avgClarity) / 20) * 25)),
    );
    const dafAlignment = Math.min(
      25,
      Math.max(8, Math.round(((avgDepth + avgNeutrality) / 20) * 25)),
    );

    const overallScore100 =
      contentDepth + pronunciationClarity + confidenceStructure + dafAlignment;
    const upscScale10 = Number((overallScore100 / 10).toFixed(1));
    const confidencePercent = overallScore100;
    const passed = overallScore100 >= 65;
    const upscScore275 = Math.round(105 + (overallScore100 / 100) * 130);

    // Deduplicated flagged low-confidence pronunciation words (< 0.85 confidence)
    const wordMap = new Map<string, FlaggedPronunciationWord>();
    for (const turn of turns) {
      for (const tok of turn.tokens ?? []) {
        if (!tok.lowClarity) continue;
        const cleaned = tok.text.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '');
        if (!cleaned || cleaned.length < 2) continue;
        const key = cleaned.toLowerCase();
        const confPct = Math.round(tok.confidence * 100);
        const existing = wordMap.get(key);
        if (!existing || confPct < existing.confidencePercent) {
          wordMap.set(key, {
            word: cleaned,
            syllables: toPhoneticSyllables(cleaned),
            heardAs:
              tok.alternatives && tok.alternatives.length > 0
                ? `Engine also heard: ${tok.alternatives.join(' / ')}`
                : 'Enunciate each syllable crisply',
            confidencePercent: confPct,
          });
        }
      }
    }
    const flaggedWords = Array.from(wordMap.values())
      .sort((a, b) => a.confidencePercent - b.confidencePercent)
      .slice(0, 12);

    const turnBreakdowns: TurnCoachingBreakdown[] = turns.map((turn, idx) => {
      const paceDiagnostic =
        turn.telemetry.wpm > 145
          ? `Rushed pace (${turn.telemetry.wpm} WPM vs. ideal 115–145 WPM). `
          : turn.telemetry.wpm > 0 && turn.telemetry.wpm < 95
            ? `Hesitant pace (${turn.telemetry.wpm} WPM); sustain steady forward flow. `
            : '';
      const clarityDiagnostic =
        turn.telemetry.lowClarityCount > 0
          ? `${turn.telemetry.lowClarityCount} word(s) had <85% speech clarity. `
          : '';
      const fillerDiagnostic =
        turn.telemetry.fillerCount > 0
          ? `${turn.telemetry.fillerCount} filler word(s) weakened authority. `
          : '';
      const briefDiagnostic =
        turn.telemetry.wordCount < 25
          ? 'Answer was too brief for full administrative reasoning. '
          : '';

      const baseWrong = `${paceDiagnostic}${clarityDiagnostic}${fillerDiagnostic}${briefDiagnostic}${turn.assessment.corrections || turn.assessment.feedback}`.trim();
      const baseWell =
        turn.assessment.strengths?.trim() ||
        'Maintained composed tone while engaging with the core administrative prompt.';
      const baseNext = `Anchor your next response into 3 numbered pillars referencing ${linkedDafProfile.homeState || 'field governance'} and statutory safeguards clearly.`;
      const aiTurn = aiReportEnrichment?.turnDiagnoses?.[idx];

      return {
        turnNumber: idx + 1,
        questioner: turn.questioner,
        question: turn.question,
        whatYouSaid: turn.answer,
        whatWentWell: aiTurn?.whatWentWell?.trim() || baseWell,
        whatWentWrong: aiTurn?.whatWentWrong?.trim() || baseWrong,
        howToImproveNextTime: aiTurn?.howToImproveNextTime?.trim() || baseNext,
        modelAnswer:
          aiTurn?.modelAnswer?.trim() ||
          turn.assessment.modelAnswer ||
          `"Sir/Madam, drawing from ${linkedDafProfile.streamOrClass || 'my academic background'} and ${linkedDafProfile.homeState || 'India'}, I approach this in three steps: constitutional legality, measurable citizen outcomes, and transparent accountability."`,
        wpm: turn.telemetry.wpm,
        clarityScore: turn.telemetry.clarityScore,
        answeredAtIso: turn.answeredAtIso,
      };
    });

    const deterministicTopActions: string[] = [
      avgWpm > 145
        ? `Reduce speaking pace from ${avgWpm} WPM into the ideal 115–145 WPM range using 1-second silent pauses between pillars.`
        : avgWpm > 0 && avgWpm < 95
          ? `Build vocal momentum from ${avgWpm} WPM toward 115–145 WPM with brisker 3-point opening sentences.`
          : 'Maintain crisp 3-point structural signposting ("First… Second… Finally…") on every policy answer.',
      totalFillers > 0
        ? `Eliminate the ${totalFillers} filler word(s) detected in your transcript by pausing silently instead of saying "um", "like", or "actually".`
        : 'Deepen answers with explicit statutory/constitutional references (Articles, Acts, Finance Commission / district execution metrics).',
      flaggedWords.length > 0
        ? `Practice enunciation of ${flaggedWords.slice(0, 3).map((w) => w.word).join(', ')} using the Pronunciation Clinic audio playback below.`
        : `Prepare 2 concrete administrative examples from ${linkedDafProfile.homeState || 'your home state'} & ${linkedDafProfile.optionalSubject || 'your optional'} for follow-up probing.`,
    ];

    const fallbackExecSummary = passed
      ? `Board-Ready Performance (${overallScore100}/100): You demonstrated composed structure, constitutional neutrality, and clear articulation suitable for UPSC Dholpur House standards.`
      : `Targeted Improvement Needed (${overallScore100}/100): Strengthen 3-point signposting, ground arguments in institutional/constitutional anchors, and aim for 115–145 WPM with fewer fillers.`;

    return {
      overallScore100,
      upscScale10,
      passed,
      confidencePercent,
      upscScore275,
      pillars: {
        contentDepth,
        pronunciationClarity,
        confidenceStructure,
        dafAlignment,
      },
      avgClarity: Number(avgClarity.toFixed(1)),
      avgNeutrality: Number(avgNeutrality.toFixed(1)),
      avgTemperament: Number(avgTemperament.toFixed(1)),
      avgDepth: Number(avgDepth.toFixed(1)),
      avgComposure: Number(avgComposure.toFixed(1)),
      totalWords,
      totalFillers,
      avgWpm,
      avgSpeechClarity: Math.round(avgSpeechClarity),
      flaggedWords,
      turnBreakdowns,
      topActionSteps:
        Array.isArray(aiReportEnrichment?.topActionSteps) &&
          aiReportEnrichment.topActionSteps.length >= 3
          ? aiReportEnrichment.topActionSteps.slice(0, 3)
          : deterministicTopActions,
      executiveSummary: aiReportEnrichment?.executiveSummary?.trim() || fallbackExecSummary,
    };
  }, [turns, linkedDafProfile.homeState, linkedDafProfile.streamOrClass, aiReportEnrichment]);

  const isCompleted = started && !question && turns.length > 0;

  // Persist finished coaching report to Firestore users/{uid}/interview_reports + localStorage,
  // and optionally enrich with one consolidated AI coaching synthesis pass.
  useEffect(() => {
    if (!isCompleted || !finalReport) return;
    if (savedReportIdRef.current === currentReportId) return;
    savedReportIdRef.current = currentReportId;
    let active = true;

    const persistReport = async (reportToSave: typeof finalReport, sourceMode: 'live_ai' | 'offline_rubric') => {
      const payload = {
        reportId: currentReportId,
        trackId: activeDifficulty.id,
        trackTitle: activeDifficulty.title,
        overallScore100: reportToSave.overallScore100,
        upscScale10: reportToSave.upscScale10,
        upscMarks275: reportToSave.upscScore275,
        passed: reportToSave.passed,
        pillars: reportToSave.pillars,
        avgWpm: reportToSave.avgWpm,
        totalWords: reportToSave.totalWords,
        totalFillers: reportToSave.totalFillers,
        flaggedWords: reportToSave.flaggedWords,
        turnBreakdowns: reportToSave.turnBreakdowns.map((tb) => ({
          turnNumber: tb.turnNumber,
          questioner: tb.questioner,
          question: tb.question,
          whatYouSaid: tb.whatYouSaid,
          whatWentWell: tb.whatWentWell,
          whatWentWrong: tb.whatWentWrong,
          howToImproveNextTime: tb.howToImproveNextTime,
          modelAnswer: tb.modelAnswer,
          wpm: tb.wpm,
          clarityScore: tb.clarityScore,
        })),
        executiveSummary: reportToSave.executiveSummary,
        sourceMode,
      };

      try {
        const activeUid = studentProfile?.uid || auth?.currentUser?.uid || null;
        migrateLegacyInterviewReportsForUid(activeUid);
        const scopedStorageKey = getScopedInterviewReportsKey(activeUid);
        const existingRaw = window.localStorage.getItem(scopedStorageKey);
        const existingList = existingRaw ? (JSON.parse(existingRaw) as SavedInterviewHistoryEntry[]) : [];
        const updatedList = [
          { ...payload, createdAt: new Date().toISOString() },
          ...existingList.filter((item) => item?.reportId !== currentReportId),
        ].slice(0, 20);
        window.localStorage.setItem(scopedStorageKey, JSON.stringify(updatedList));
        if (active) setSavedHistory(updatedList);
      } catch {
        // Ignore storage quota errors
      }

      const uid = auth?.currentUser?.uid;
      if (uid && db) {
        try {
          if (active) setReportSaveStatus('saving');
          await saveInterviewReportToCloud(uid, payload);
          if (active) setReportSaveStatus('saved_cloud');
        } catch {
          if (active) setReportSaveStatus('saved_local');
        }
      } else if (active) {
        setReportSaveStatus('saved_local');
      }
    };

    void persistReport(finalReport, boardMode);

    if (isLiveGeminiAvailable() || Boolean(getStoredGroqKey())) {
      const compactTurns = finalReport.turnBreakdowns.map((tb) => ({
        turn: tb.turnNumber,
        q: tb.question,
        a: tb.whatYouSaid,
        wpm: tb.wpm,
        clarityPct: tb.clarityScore,
      }));
      const synthesisPrompt = `You are the Senior UPSC Dholpur House Personality Test Mentor.
Candidate DAF: Name=${linkedDafProfile.aspirantName}, State=${linkedDafProfile.homeState || 'India'}, Stream=${linkedDafProfile.streamOrClass || 'GS'}, Optional=${linkedDafProfile.optionalSubject || 'GS'}.
Score=${finalReport.overallScore100}/100, Pace=${finalReport.avgWpm} WPM, Fillers=${finalReport.totalFillers}, FlaggedWords=${finalReport.flaggedWords.map((w) => w.word).join(', ') || 'None'}.
Turns=${JSON.stringify(compactTurns)}
Return ONLY valid JSON:
{
  "executiveSummary": "2-sentence authoritative Chairperson evaluation covering substance, balance, and spoken delivery",
  "topActionSteps": [
    "Action Step 1 before next mock",
    "Action Step 2 before next mock",
    "Action Step 3 before next mock"
  ],
  "turnDiagnoses": [
    {
      "whatWentWell": "1 concrete strength in candidate answer",
      "whatWentWrong": "1 specific critique per turn on substance or delivery",
      "howToImproveNextTime": "1 concrete actionable improvement for the next attempt",
      "modelAnswer": "45-65 second polished top-scorer answer tailored to candidate's DAF"
    }
  ]
}`;

      generateInterviewAiJson(synthesisPrompt)
        .then((res) => {
          if (!active) return;
          const cleaned = res.text
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
          const start = cleaned.indexOf('{');
          const end = cleaned.lastIndexOf('}');
          const parsed = JSON.parse(
            start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned,
          ) as {
            executiveSummary?: unknown;
            topActionSteps?: unknown[];
            turnDiagnoses?: Array<{
              whatWentWell?: unknown;
              whatWentWrong?: unknown;
              howToImproveNextTime?: unknown;
              modelAnswer?: unknown;
            }>;
          };
          const cleanSteps = Array.isArray(parsed.topActionSteps)
            ? parsed.topActionSteps
                .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
                .map((s) => s.trim())
            : [];
          const cleanSummary =
            typeof parsed.executiveSummary === 'string' && parsed.executiveSummary.trim()
              ? parsed.executiveSummary.trim()
              : undefined;
          setAiReportEnrichment({
            executiveSummary: cleanSummary,
            topActionSteps: cleanSteps.length > 0 ? cleanSteps : undefined,
          });
          const enrichedReport = {
            ...finalReport,
            executiveSummary: cleanSummary || finalReport.executiveSummary,
            topActionSteps: cleanSteps.length >= 3 ? cleanSteps.slice(0, 3) : finalReport.topActionSteps,
            turnBreakdowns: finalReport.turnBreakdowns.map((tb, idx) => {
              const td = Array.isArray(parsed.turnDiagnoses) ? parsed.turnDiagnoses[idx] : undefined;
              const safeStr = (val: unknown, fallback: string) =>
                typeof val === 'string' && val.trim() ? val.trim() : fallback;
              return {
                ...tb,
                whatWentWell: safeStr(td?.whatWentWell, tb.whatWentWell),
                whatWentWrong: safeStr(td?.whatWentWrong, tb.whatWentWrong),
                howToImproveNextTime: safeStr(td?.howToImproveNextTime, tb.howToImproveNextTime),
                modelAnswer: safeStr(td?.modelAnswer, tb.modelAnswer),
              };
            }),
          };
          void persistReport(enrichedReport, 'live_ai');
        })
        .catch(() => {
          // Deterministic report already saved cleanly
        });
    }

    return () => {
      active = false;
    };
  }, [isCompleted, currentReportId, activeDifficulty.id, activeDifficulty.title, boardMode, finalReport, linkedDafProfile.aspirantName, linkedDafProfile.homeState, linkedDafProfile.optionalSubject, linkedDafProfile.streamOrClass]);
  const formatClock = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const rem = (sec % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const handleDownloadTranscriptTxt = () => {
    if (!finalReport) return;
    const lines = [
      'BHARATIAS OPENDESK — UPSC PERSONALITY TEST TRANSCRIPT & CORRECTION REPORT',
      `Candidate: ${linkedDafProfile.aspirantName} (${linkedDafProfile.rollId})`,
      `State: ${linkedDafProfile.homeState || 'India'} | Optional: ${linkedDafProfile.optionalSubject || 'General Studies'}`,
      `Track: ${activeDifficulty.title} | Session Time: ${formatClock(sessionSeconds)}`,
      `Overall Score: ${finalReport.overallScore100}/100 (${finalReport.upscScale10}/10 UPSC · Est. ${finalReport.upscScore275}/275)`,
      '',
      '4-PILLAR BREAKDOWN:',
      `- Clarity & Delivery: ${finalReport.pillars.pronunciationClarity}/25`,
      `- Content Depth: ${finalReport.pillars.contentDepth}/25`,
      `- Administrative Maturity: ${finalReport.pillars.dafAlignment}/25`,
      `- Communication Pace (${finalReport.avgWpm} WPM): ${finalReport.pillars.confidenceStructure}/25`,
      '',
      `CHAIRPERSON SUMMARY: ${finalReport.executiveSummary}`,
      '',
      'TOP 3 ACTION STEPS FOR NEXT ATTEMPT:',
      ...finalReport.topActionSteps.map((step, i) => `${i + 1}. ${step}`),
      '',
      'TURN-BY-TURN SPOKEN TRANSCRIPT & CORRECTION:',
      ...finalReport.turnBreakdowns.flatMap((tb) => [
        '------------------------------------------------------------------------',
        `Turn ${tb.turnNumber} (${tb.questioner}) [Pace: ${tb.wpm} WPM | Clarity: ${tb.clarityScore}%]`,
        `Question: ${tb.question}`,
        `Your Spoken Answer: ${tb.whatYouSaid}`,
        `What Went Well: ${tb.whatWentWell}`,
        `Specific Mistake / Gap: ${tb.whatWentWrong}`,
        `Actionable Tip: ${tb.howToImproveNextTime}`,
        `Model Improved Answer: ${tb.modelAnswer}`,
      ]),
    ];
    triggerTxtDownload(
      `bharatias-interview-transcript-${linkedDafProfile.rollId || 'report'}.txt`,
      lines.join('\n'),
    );
  };

  const handleSaveAiKeys = () => {
    try {
      const cleanGemini = userGeminiKey.trim();
      const cleanGroq = userGroqKey.trim();
      if (cleanGemini) window.localStorage.setItem(USER_GEMINI_KEY_STORAGE, cleanGemini);
      else window.localStorage.removeItem(USER_GEMINI_KEY_STORAGE);

      if (cleanGroq) window.localStorage.setItem(USER_GROQ_KEY_STORAGE, cleanGroq);
      else window.localStorage.removeItem(USER_GROQ_KEY_STORAGE);

      if (cleanGemini || cleanGroq) {
        setBoardMode('live_ai');
        setStatusNotice('Saved local AI key(s). Live AI Board panelist is armed.');
      } else {
        setStatusNotice('Custom AI keys cleared.');
      }
      setShowAiSettings(false);
    } catch {
      setStatusNotice('Unable to persist keys to browser localStorage.');
    }
  };

  const handleDownloadCoachingReport = () => {
    if (!finalReport) return;
    const { filename, html } = buildInterviewCoachingReportHtml({
      candidateName: linkedDafProfile.aspirantName,
      rollId: linkedDafProfile.rollId,
      homeState: linkedDafProfile.homeState || 'India',
      optionalSubject: linkedDafProfile.optionalSubject || 'General Studies',
      trackTitle: activeDifficulty.title,
      overallScore100: finalReport.overallScore100,
      upscScale10: finalReport.upscScale10,
      upscMarks275: finalReport.upscScore275,
      passed: finalReport.passed,
      pillars: finalReport.pillars,
      avgWpm: finalReport.avgWpm,
      totalWords: finalReport.totalWords,
      totalFillers: finalReport.totalFillers,
      sessionTimeFormatted: formatClock(sessionSeconds),
      executiveSummary: finalReport.executiveSummary,
      flaggedWords: finalReport.flaggedWords,
      turnBreakdowns: finalReport.turnBreakdowns,
    });
    triggerHtmlDownload(filename, html);
  };

  const isHardBoard = selectedDifficultyId === 'hard';
  const isGraduationBoard = selectedDifficultyId === 'graduation';
  const nextDifficultyAfterCurrent =
    selectedDifficultyId === 'easy'
      ? INTERVIEW_DIFFICULTIES[1]
      : selectedDifficultyId === 'mid'
        ? INTERVIEW_DIFFICULTIES[2]
        : selectedDifficultyId === 'hard' && graduationUnlocked
          ? INTERVIEW_DIFFICULTIES[3]
          : null;

  const liveDeliveryMetrics = useMemo(() => {
    const combinedLive = `${answer} ${interimTranscript}`.trim();
    const liveTelemetry = analyzeSpeechTelemetry(
      combinedLive,
      Math.max(1, turnSeconds),
      spokenTokens,
    );

    let coachingHint = 'Click "Speak Answer" or begin speaking for live clarity feedback';
    if (liveTelemetry.wordCount > 0) {
      if (liveTelemetry.lowClarityCount > 0) {
        coachingHint = 'Check amber-underlined words for crisper pronunciation';
      } else if (liveTelemetry.fillerCount >= 2) {
        coachingHint = 'Pause briefly instead of filler words ("um", "like", "actually")';
      } else if (turnSeconds >= 4 && liveTelemetry.wpm > 145) {
        coachingHint = 'Slow down slightly for crisp articulation (ideal 115–145 WPM)';
      } else if (turnSeconds >= 5 && liveTelemetry.wpm > 0 && liveTelemetry.wpm < 95) {
        coachingHint = 'Speak a little more briskly to reach 115–145 WPM';
      } else {
        coachingHint = 'Clear pronunciation & steady UPSC pace';
      }
    } else if (isListening) {
      coachingHint = 'LISTENING LIVE — speak naturally at 115–145 WPM';
    }

    return {
      ...liveTelemetry,
      coachingHint,
    };
  }, [answer, interimTranscript, turnSeconds, spokenTokens, isListening]);

  const displayLocation =
    linkedDafProfile.district && linkedDafProfile.homeState
      ? `${linkedDafProfile.district}, ${linkedDafProfile.homeState}`
      : linkedDafProfile.homeState || linkedDafProfile.district || 'India (Set State in Profile)';

  const displayStream =
    linkedDafProfile.streamOrClass && linkedDafProfile.institutionName
      ? `${linkedDafProfile.streamOrClass} · ${linkedDafProfile.institutionName}`
      : linkedDafProfile.streamOrClass || linkedDafProfile.institutionName || 'General Studies Foundation';

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              UPSC Personality Test Simulator
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${boardMode === 'live_ai'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
            >
              {boardMode === 'live_ai' ? (
                <>
                  <Sparkles className="h-3 w-3" />
                  <span>Live AI Panelist</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" />
                  <span>Offline Coaching Mode</span>
                </>
              )}
            </span>
          </div>
          <h2 className="font-editorial mt-1.5 text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
            AI Interview Board &amp; Practice Tracks
          </h2>
          <p className="mt-1 max-w-3xl break-words text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Your Student Cadre Dossier links automatically. Practice anytime across Easy, Mid, or Hard, and unlock the 9-turn Final Official Board after completing Levels 1–730 and Master 1–5.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAiSettings((s) => !s)}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-semibold transition active:scale-[0.98] ${showAiSettings
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>AI Settings</span>
          </button>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono-code text-[11px] font-bold ${graduationUnlocked
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
          >
            {graduationUnlocked ? <Unlock className="h-3.5 w-3.5" /> : <Award className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />}
            <span>
              {graduationUnlocked
                ? 'Final Board Unlocked'
                : `${progressCount}/730 • M${masterCompletedCount}/5`}
            </span>
          </span>
          {isAdmin && !baseGraduationUnlocked && (
            <button
              type="button"
              onClick={() => setAdminPreviewGraduation((prev) => !prev)}
              className={`inline-flex min-h-8 items-center gap-1 rounded-xl border px-3 py-1 text-[11px] font-semibold transition active:scale-[0.98] ${adminPreviewGraduation
                ? 'border-emerald-500 bg-emerald-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{adminPreviewGraduation ? 'Admin Preview: On' : 'Preview Unlock'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Collapsible AI Settings Popover (Free Gemini AI Studio / Groq API Keys) */}
      {showAiSettings && (
        <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-500/30 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Optional Free Backup AI Quota (Stored Locally)
              </p>
              <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                AI Settings — Gemini Free Tier / Groq Key
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowAiSettings(false)}
              aria-label="Close AI Settings"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Google AI Studio Free Key (Gemini)
              <input
                type="password"
                value={userGeminiKey}
                onChange={(e) => setUserGeminiKey(e.target.value)}
                placeholder="AIza..."
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Groq Free API Key (Fallback Llama 3.3 70B)
              <input
                type="password"
                value={userGroqKey}
                onChange={(e) => setUserGroqKey(e.target.value)}
                placeholder="gsk_..."
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Signed-in students use the built-in server proxy first. Custom keys stay strictly in browser localStorage.
            </p>
            <button
              type="button"
              onClick={handleSaveAiKeys}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Save AI Keys</span>
            </button>
          </div>
        </section>
      )}

      {!started ? (
        /* PRE-INTERVIEW 4-TRACK SELECTOR & LINKED PROFILE CARD */
        <form
          onSubmit={startInterview}
          className="space-y-6 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Step 1: Balanced 4-Track Cards (Easy / Mid / Hard / Official Final Board) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                1. Select Interview Difficulty Track
              </p>
              <span className="font-mono-code text-xs font-medium text-slate-500 dark:text-slate-400">
                Campaign Progress: {progressCount} / 730
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {INTERVIEW_DIFFICULTIES.map((diff) => {
                const isGradCard = diff.id === 'graduation';
                const isCardLocked = Boolean(diff.requiresFull730 && !graduationUnlocked);
                const isSelected = diff.id === selectedDifficultyId && !isCardLocked;
                const DiffIcon =
                  diff.id === 'easy'
                    ? Sparkles
                    : diff.id === 'mid'
                      ? GraduationCap
                      : diff.id === 'hard'
                        ? Landmark
                        : Crown;
                const trackSubtitle =
                  diff.id === 'easy'
                    ? 'Foundation & Confidence'
                    : diff.id === 'mid'
                      ? 'Analytical & Policy Board'
                      : diff.id === 'hard'
                        ? 'Dholpur House Stress Board'
                        : 'UPSC Final Personality Test';
                const iconToneClass = isCardLocked
                  ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                  : isSelected
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : diff.id === 'easy'
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                      : diff.id === 'mid'
                        ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                        : diff.id === 'hard'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          : 'bg-amber-50 text-[#B45309] dark:bg-amber-950/50 dark:text-[#C9A962]';
                const gradProgressPercent = Math.min(
                  100,
                  Math.round(((progressCount + masterCompletedCount * 20) / 830) * 100),
                );

                return (
                  <button
                    key={diff.id}
                    type="button"
                    disabled={isCardLocked}
                    onClick={() => {
                      if (!isCardLocked) {
                        setSelectedDifficultyId(diff.id);
                      }
                    }}
                    className={`flex h-full min-w-0 flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 sm:p-5 ${isCardLocked
                      ? 'cursor-not-allowed border-slate-200/70 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60'
                      : isSelected
                        ? 'border-indigo-500 bg-indigo-50/40 shadow-md ring-2 ring-indigo-500/20 hover:-translate-y-0.5 active:scale-[0.98] dark:border-indigo-400 dark:bg-indigo-950/25'
                        : 'border-slate-200/70 bg-white shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                      }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconToneClass}`}
                        >
                          {isCardLocked ? (
                            <Lock className="h-4 w-4" />
                          ) : (
                            <DiffIcon className="h-4 w-4" />
                          )}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-semibold ${isSelected
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                        >
                          {diff.turnsCount} Turns
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-base font-bold leading-snug text-[#0F172A] dark:text-white">
                        {diff.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {trackSubtitle}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {diff.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {isGradCard ? (
                        isCardLocked ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              <span>Unlock Progress</span>
                              <span>
                                {progressCount}/730 · M{masterCompletedCount}/5
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-amber-500 transition-[width] duration-500 ease-out"
                                style={{ width: `${Math.max(4, gradProgressPercent)}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            <Crown className="h-3.5 w-3.5" />
                            <span>Main Final Board Unlocked</span>
                          </span>
                        )
                      ) : (
                        <p className="truncate font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                          {diff.focusAreas}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Candidate DAF Profile Linked + Mode Toggle */}
          <div className="space-y-3 border-t border-slate-200/80 pt-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  2. Linked Candidate DAF Profile
                </h3>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Auto-Synced
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInterviewMode('live_av')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${interviewMode === 'live_av'
                    ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                >
                  <Mic className="h-3.5 w-3.5" /> Live Voice + Camera
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewMode('text_only')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${interviewMode === 'text_only'
                    ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-amber-500 dark:bg-amber-600'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                >
                  <MessageSquareText className="h-3.5 w-3.5" /> Text Mode
                </button>
              </div>
            </div>

            {/* Auto-Synced Linked Profile Summary Card + Inline Edit Option */}
            <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              {inlineEditingDaf ? (
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block">
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Student / Aspirant Name
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={linkedDafProfile.aspirantName}
                      onChange={(e) =>
                        setDafInlineOverrides((prev) => ({ ...prev, aspirantName: e.target.value }))
                      }
                      className="mt-1 min-h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Stream / Degree
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={linkedDafProfile.streamOrClass}
                      onChange={(e) =>
                        setDafInlineOverrides((prev) => ({ ...prev, streamOrClass: e.target.value }))
                      }
                      placeholder="e.g., B.Tech / B.A. / Class 12"
                      className="mt-1 min-h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Home State
                    </span>
                    <input
                      type="text"
                      maxLength={60}
                      value={linkedDafProfile.homeState}
                      onChange={(e) =>
                        setDafInlineOverrides((prev) => ({ ...prev, homeState: e.target.value }))
                      }
                      placeholder="e.g., Andhra Pradesh"
                      className="mt-1 min-h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      City / District
                    </span>
                    <input
                      type="text"
                      maxLength={60}
                      value={linkedDafProfile.district}
                      onChange={(e) =>
                        setDafInlineOverrides((prev) => ({ ...prev, district: e.target.value }))
                      }
                      placeholder="e.g., Hyderabad"
                      className="mt-1 min-h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Target UPSC Attempt Year
                    </span>
                    <select
                      value={linkedDafProfile.targetAttemptYear}
                      onChange={(e) =>
                        setDafInlineOverrides((prev) => ({ ...prev, targetAttemptYear: e.target.value }))
                      }
                      className="mt-1 min-h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      {['2027', '2028', '2029', '2030', '2031', '2032'].map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Optional Subject
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={linkedDafProfile.optionalSubject}
                      onChange={(e) =>
                        setDafInlineOverrides((prev) => ({ ...prev, optionalSubject: e.target.value }))
                      }
                      placeholder="e.g., PSIR / Sociology / Geography"
                      className="mt-1 min-h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Candidate Name · Roll ID
                    </span>
                    <p className="mt-0.5 font-bold text-[#0F172A] dark:text-white">
                      {linkedDafProfile.aspirantName}
                    </p>
                    <p className="mt-0.5 font-mono-code text-[10px] font-bold text-[#B45309] dark:text-amber-300">
                      {linkedDafProfile.rollId}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Cadre · Stream / Degree
                    </span>
                    <p className="mt-0.5 font-bold text-[#0F172A] dark:text-slate-100">
                      {linkedDafProfile.cadreLabel}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-600 dark:text-slate-300">
                      {displayStream}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Home State / City
                    </span>
                    <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                      {displayLocation}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Target Year · Optional
                    </span>
                    <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                      UPSC {linkedDafProfile.targetAttemptYear} ·{' '}
                      {linkedDafProfile.optionalSubject || 'General Studies'}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <span>
                  Cadre: <strong className="text-slate-800 dark:text-slate-200">{linkedDafProfile.cadreLabel}</strong> ·{' '}
                  Medium: <strong className="text-slate-800 dark:text-slate-200">{linkedDafProfile.examMedium}</strong>
                  {linkedDafProfile.careerGoalNote ? ` · Goal: ${linkedDafProfile.careerGoalNote}` : ''}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setInlineEditingDaf((prev) => !prev)}
                    className="inline-flex min-h-8 items-center gap-1 font-bold text-[#B45309] hover:underline dark:text-amber-300"
                  >
                    <Edit3 className="h-3 w-3" />
                    <span>{inlineEditingDaf ? 'Done Inline Edit' : 'Edit Inline'}</span>
                  </button>
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={onOpenProfile}
                      className={`inline-flex min-h-8 items-center gap-1 font-bold hover:underline ${hasIncompleteDafFields
                        ? 'text-[#B45309] dark:text-amber-300'
                        : 'text-slate-700 dark:text-slate-300'
                        }`}
                    >
                      <UserCheck className="h-3 w-3" />
                      <span>{hasIncompleteDafFields ? 'Save in Cadre Dossier' : 'Open Cadre Dossier'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
            <span>
              Selected: <strong className="text-[#0F172A] dark:text-white">{activeDifficulty.title}</strong> ({activeDifficulty.turnsCount} interactive turns · {interviewMode === 'live_av' ? 'Live Voice + Camera' : 'Text Mode'}).
            </span>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Video className="h-4 w-4 text-white" />
              )}{' '}
              Start {activeDifficulty.title} Interview
            </button>
          </div>
        </form>
      ) : null}

      {!started && savedHistory.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Interview Mock Reports ({savedHistory.length})
              </h3>
            </div>
            <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Saved Per Account
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedHistory.slice(0, 6).map((item) => (
              <div
                key={item.reportId}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">{item.trackTitle}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${item.passed
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                      }`}
                  >
                    {item.overallScore100}/100
                  </span>
                </div>
                <p className="mt-1 font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                  {item.upscMarks275}/275 Est. · {item.avgWpm} WPM · {new Date(item.createdAt).toLocaleDateString()}
                </p>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.executiveSummary}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {started &&
        (() => {
          const overlayNode = (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="UPSC Interview Session Overlay"
              className="fixed inset-0 z-50 h-[100dvh] w-screen overflow-y-auto overscroll-contain bg-slate-50 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-slate-900 dark:bg-slate-950 dark:text-slate-100"
            >
              {/* Clean PW-Style Sticky Top Session Bar */}
              <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-4 py-2.5 text-xs shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <span
                      className={`h-2 w-2 rounded-full ${isCompleted ? 'bg-emerald-500' : 'animate-pulse bg-indigo-600'
                        }`}
                    />
                    {activeDifficulty.title.toUpperCase()} BOARD
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {isCompleted
                      ? `Completed (${turns.length}/${activeDifficulty.turnsCount})`
                      : `Turn ${turns.length + 1} of ${activeDifficulty.turnsCount}`}
                  </span>
                  {linkedDafProfile.homeState && (
                    <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono-code text-[10px] font-medium text-slate-600 md:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {linkedDafProfile.homeState} · {linkedDafProfile.optionalSubject || 'General Studies'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono-code text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    {formatClock(sessionSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAiSettings((s) => !s)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Settings2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span className="hidden sm:inline">AI Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void toggleBrowserFullscreen();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span className="hidden sm:inline">Exit Full Screen</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span className="hidden sm:inline">Full Screen</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={resetBoardroom}
                    className="inline-flex h-9 items-center rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                  >
                    End Session
                  </button>
                </div>
              </div>

              <div className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
                {showAiSettings && (
                  <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm dark:border-indigo-500/30 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                      <span className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                        AI Settings (Free Gemini / Groq Backup Key)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAiSettings(false)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400"
                      >
                        Close
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="password"
                        value={userGeminiKey}
                        onChange={(e) => setUserGeminiKey(e.target.value)}
                        placeholder="Gemini Free Key (AIza...)"
                        className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <input
                        type="password"
                        value={userGroqKey}
                        onChange={(e) => setUserGroqKey(e.target.value)}
                        placeholder="Groq Free Key (gsk_...)"
                        className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveAiKeys}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Save Keys
                      </button>
                    </div>
                  </div>
                )}

                {statusNotice && (
                  <div
                    role="status"
                    className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
                  >
                    <span>{statusNotice}</span>
                  </div>
                )}

                {isCompleted && finalReport ? (
                  /* FINAL SCORECARD & CORRECTION REPORT (PW WHITE/SLATE/INDIGO) */
                  <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 text-slate-900 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                          {activeDifficulty.badge} · Complete
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                          {isGraduationBoard || isHardBoard
                            ? 'Dholpur House Merit Dossier & Board Evaluation'
                            : 'Final Scorecard & Next-Attempt Correction Plan'}
                        </h2>
                      </div>
                      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                        {reportSaveStatus === 'saved_cloud' && (
                          <span className="inline-flex h-10 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Saved to Cloud
                          </span>
                        )}
                        {reportSaveStatus === 'saved_local' && (
                          <span className="inline-flex h-10 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Saved Offline
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={handleDownloadTranscriptTxt}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:flex-none"
                        >
                          <FileText className="h-3.5 w-3.5" /> Download Transcript &amp; Feedback (.txt)
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadCoachingReport}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Download className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" /> Printable (.html)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            speakText(
                              `Congratulations ${linkedDafProfile.aspirantName}. You completed the ${activeDifficulty.title} UPSC Interview Board with an overall rating of ${finalReport.overallScore100} out of 100, or ${finalReport.upscScale10} on the 10-point UPSC scale. Review the 4-pillar scorecard, top 3 action steps, and turn-by-turn model answers below.`,
                            )
                          }
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Volume2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" /> Speak Summary
                        </button>
                        {nextDifficultyAfterCurrent && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDifficultyId(nextDifficultyAfterCurrent.id);
                              resetBoardroom();
                            }}
                            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 sm:flex-none"
                          >
                            Try {nextDifficultyAfterCurrent.title}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={resetBoardroom}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> New Session
                        </button>
                      </div>
                    </div>

                    {/* Overall Board Rating & 4 Scored Pillars Overview */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                            Overall Board Rating
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase ${finalReport.passed
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              }`}
                          >
                            {finalReport.passed ? 'Passed · Board-Ready (≥65%)' : 'Needs Work (<65%)'}
                          </span>
                        </div>
                        <div className="my-2 flex flex-wrap items-baseline gap-3">
                          <div>
                            <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                              {finalReport.overallScore100}
                            </span>
                            <span className="ml-1 font-mono-code text-sm font-bold text-slate-500 dark:text-slate-400">
                              / 100
                            </span>
                          </div>
                          <div className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-mono-code text-xs font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300">
                            {finalReport.upscScale10}/10 Scale · Est. {finalReport.upscScore275}/275
                          </div>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          {finalReport.executiveSummary}
                        </p>
                      </div>

                      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                          4 Scored Pillars (/25 Each)
                        </p>
                        {[
                          ['1. Clarity & Delivery', finalReport.pillars.pronunciationClarity],
                          ['2. Content Depth', finalReport.pillars.contentDepth],
                          ['3. Administrative Maturity', finalReport.pillars.dafAlignment],
                          ['4. Communication Pace & Composure', finalReport.pillars.confidenceStructure],
                        ].map(([label, val]) => (
                          <div key={String(label)} className="space-y-1">
                            <div className="flex justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                              <span>{label}</span>
                              <span className="font-mono-code">{val}/25</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                              <div
                                className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                                style={{ width: `${Math.min(100, (Number(val) / 25) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                          Live Voice Telemetry
                        </p>
                        <div className="my-2 grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                            <span className="block text-[10px] text-slate-500">Speaking Pace</span>
                            <span className="font-mono-code text-base font-bold text-slate-900 dark:text-white">
                              {finalReport.avgWpm} WPM
                            </span>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                            <span className="block text-[10px] text-slate-500">Filler Words</span>
                            <span className="font-mono-code text-base font-bold text-slate-900 dark:text-white">
                              {finalReport.totalFillers}
                            </span>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                            <span className="block text-[10px] text-slate-500">Speech Clarity</span>
                            <span className="font-mono-code text-base font-bold text-slate-900 dark:text-white">
                              {finalReport.avgSpeechClarity}%
                            </span>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                            <span className="block text-[10px] text-slate-500">Session Time</span>
                            <span className="font-mono-code text-base font-bold text-slate-900 dark:text-white">
                              {formatClock(sessionSeconds)}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          Ideal UPSC board pace is <strong>115–145 WPM</strong> with concise, structured delivery.
                        </p>
                      </div>
                    </div>

                    {/* Top 3 Action Steps Before Next Mock Interview */}
                    <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Top 3 Action Steps for Your Next Mock Interview
                      </p>
                      <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {finalReport.topActionSteps.map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-2">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-mono-code text-[10px] font-bold text-white">
                              {sIdx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Pronunciation & Delivery Clinic */}
                    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-700">
                        <div>
                          <h3 className="font-mono-code text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            Pronunciation &amp; Delivery Clinic
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Total Words: <strong>{finalReport.totalWords}</strong> · Fillers Flagged:{' '}
                            <strong>{finalReport.totalFillers}</strong> · Low-Confidence Words:{' '}
                            <strong>{finalReport.flaggedWords.length}</strong>
                          </p>
                        </div>
                        <span className="rounded-md bg-indigo-600 px-2.5 py-1 font-mono-code text-[10px] font-bold text-white">
                          Threshold &lt; 85% Clarity
                        </span>
                      </div>

                      {finalReport.flaggedWords.length === 0 ? (
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>
                            Every spoken word cleared our 85% acoustic articulation check (or was submitted via keyboard).
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                          {finalReport.flaggedWords.map((fw) => (
                            <div
                              key={fw.word}
                              className="flex flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3 dark:border-amber-500/30 dark:bg-slate-900"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                                    {fw.word}
                                  </span>
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                    {fw.confidencePercent}% clarity
                                  </span>
                                </div>
                                <p className="mt-1 font-mono-code text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                  Syllables: {fw.syllables}
                                </p>
                                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                                  {fw.heardAs}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => speakWordPronunciation(fw.word)}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-800 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              >
                                <Volume2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                                Listen Pronunciation
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Per-Question Correction */}
                    <div className="space-y-4">
                      <h3 className="font-mono-code text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Per-Question Correction &amp; Model Improved Answers
                      </h3>
                      {finalReport.turnBreakdowns.map((tb, idx) => (
                        <article
                          key={`${idx}-${tb.question}`}
                          className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-700">
                            <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                              Turn {tb.turnNumber} · {tb.questioner}
                            </p>
                            <div className="flex flex-wrap gap-2 font-mono-code text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                              <span>Pace {tb.wpm} WPM</span>
                              <span>· Clarity {tb.clarityScore}%</span>
                            </div>
                          </div>

                          <p className="text-sm font-bold text-slate-900 dark:text-white">{tb.question}</p>

                          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                            <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500">
                              Exact Spoken Answer
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                              {tb.whatYouSaid}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                              <p className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" /> What Went Well
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
                                {tb.whatWentWell}
                              </p>
                            </div>

                            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-500/30 dark:bg-rose-500/10">
                              <p className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase text-rose-800 dark:text-rose-300">
                                <AlertTriangle className="h-3.5 w-3.5" /> Specific Mistake / Gap
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-rose-950 dark:text-rose-100">
                                {tb.whatWentWrong}
                              </p>
                            </div>
                          </div>

                          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-500/30 dark:bg-indigo-500/10">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300">
                                Model Improved Answer
                              </p>
                              <button
                                type="button"
                                onClick={() => speakText(tb.modelAnswer)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                              >
                                <Volume2 className="h-3.5 w-3.5" /> Listen
                              </button>
                            </div>
                            <p className="mt-1 text-xs italic leading-relaxed text-slate-800 dark:text-slate-200">
                              {tb.modelAnswer}
                            </p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                ) : (
                  /* ACTIVE 2-COLUMN BOARDROOM (PW WHITE + SLATE + ROYAL INDIGO) */
                  <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* LEFT PANEL: BOARD CHAIRPERSON & PREVIOUS Q&A THREAD */}
                    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                          <div className="min-w-0">
                            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                              {questioner}
                            </span>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {activeDifficulty.subtitleTag} · Turn {turns.length + 1}/{activeDifficulty.turnsCount}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => speakText(`${questioner} asks: ${question}`)}
                              disabled={!question}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <Volume2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" /> Replay
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = !aiVoiceEnabled;
                                setAiVoiceEnabled(next);
                                if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                                  window.speechSynthesis.cancel();
                                  setAiSpeaking(false);
                                }
                              }}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {aiVoiceEnabled ? (
                                <>
                                  <Volume2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Voice On
                                </>
                              ) : (
                                <>
                                  <VolumeX className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" /> Voice Off
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Subtle Voice Waveform / Speaking Indicator */}
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all ${aiSpeaking
                              ? 'scale-105 border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-300'
                              : 'border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                              }`}
                          >
                            <Landmark className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {aiSpeaking ? 'Board Member Speaking…' : 'Dholpur House Panelist Ready'}
                            </p>
                            <p className="font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                              {aiSpeaking ? 'Audio question streaming — mic activates automatically' : 'Listening attentively for structured response'}
                            </p>
                          </div>
                        </div>

                        {/* Active Question Caption Box */}
                        <div className="rounded-xl border border-indigo-200/80 border-l-4 border-l-indigo-600 bg-indigo-50/40 p-4 dark:border-indigo-500/30 dark:border-l-indigo-400 dark:bg-indigo-500/10">
                          {busy ? (
                            <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                              <span>Panelist is reviewing your answer &amp; framing the next question…</span>
                            </div>
                          ) : (
                            <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-white sm:text-base">
                              {question}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Previous Q&A Thread */}
                      {turns.length > 0 && (
                        <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                          <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Previous Q&amp;A Thread ({turns.length} Saved)
                          </p>
                          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                            {turns.map((t, tIdx) => (
                              <div
                                key={tIdx}
                                className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                              >
                                <div className="flex items-center justify-between gap-2 font-mono-code text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                  <span>Turn {tIdx + 1} · {t.questioner}</span>
                                  <span>{t.telemetry.wpm} WPM · {t.telemetry.clarityScore}% Clarity</span>
                                </div>
                                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                                  Q: {t.question}
                                </p>
                                <p className="mt-1 text-slate-600 dark:text-slate-300">
                                  A: {t.answer}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* RIGHT PANEL: CANDIDATE DESK (WEBCAM + FILTERED MIC + TRANSCRIPT) */}
                    <div className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                      {/* Header + Compact Mirrored Webcam Card */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                              {linkedDafProfile.aspirantName}
                            </span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              Turn {formatClock(turnSeconds)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {interviewMode === 'live_av' && cameraAvailable && (
                              <button
                                type="button"
                                onClick={toggleCameraTrack}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                {cameraEnabled ? (
                                  <>
                                    <Camera className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Cam On
                                  </>
                                ) : (
                                  <>
                                    <CameraOff className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" /> Cam Off
                                  </>
                                )}
                              </button>
                            )}
                            <span
                              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 font-mono-code text-[10px] font-bold ${isListening
                                ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                                : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${isListening ? 'animate-pulse bg-rose-500' : 'bg-slate-400'
                                  }`}
                              />
                              <Mic className="h-3 w-3" />
                              {isListening ? 'DSP MIC LIVE' : 'MIC STANDBY'}
                            </span>
                          </div>
                        </div>

                        {interviewMode === 'live_av' && (
                          <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 shadow-xs sm:h-24 sm:w-36 dark:border-slate-700">
                            {cameraEnabled && cameraAvailable ? (
                              <video
                                ref={videoRef}
                                muted
                                playsInline
                                className="h-full w-full -scale-x-100 object-cover"
                              />
                            ) : (
                              <div className="flex h-full flex-col items-center justify-center px-1 text-center text-[10px] text-slate-400">
                                <CameraOff className="mb-0.5 h-4 w-4 text-slate-500" />
                                <span>Cam Off</span>
                              </div>
                            )}

                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1.5 bg-slate-950/80 px-2 py-1 text-[9px]">
                              <span className="font-mono-code font-bold text-slate-200">
                                {isListening ? 'LIVE' : 'MIC'}
                              </span>
                              <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-700">
                                <div
                                  className="h-full bg-emerald-400 transition-all duration-75"
                                  style={{ width: `${micLevel}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Words / Pace / Clarity Pills & Noise-Filtered Transcript Box */}
                      <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[10px] font-bold">
                            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                              Words: {liveDeliveryMetrics.wordCount}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 ${liveDeliveryMetrics.wpm >= 115 && liveDeliveryMetrics.wpm <= 145
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : liveDeliveryMetrics.wpm > 145
                                  ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                                }`}
                            >
                              Pace: {liveDeliveryMetrics.wpm} WPM
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 ${liveDeliveryMetrics.clarityScore >= 85
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                                }`}
                            >
                              Clarity: {liveDeliveryMetrics.clarityScore}%
                            </span>
                          </div>
                          <span className="font-mono-code text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                            {liveDeliveryMetrics.coachingHint}
                          </span>
                        </div>

                        <div
                          ref={transcriptScrollRef}
                          aria-live="polite"
                          className="max-h-32 min-h-[4.25rem] overflow-y-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-relaxed break-words dark:border-slate-700 dark:bg-slate-900"
                        >
                          {spokenTokens.length === 0 && !answer.trim() && !interimTranscript.trim() ? (
                            <span className="text-xs text-slate-400">
                              Real-time noise-filtered spoken transcript appears here…
                            </span>
                          ) : (
                            <p className="flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
                              {(spokenTokens.length > 0
                                ? spokenTokens
                                : buildWordTokensFromChunk(answer, 0, 'manual')
                              ).map((tok) => {
                                if (tok.isFiller) {
                                  return (
                                    <span
                                      key={tok.id}
                                      title="Filler word — pause silently instead"
                                      className="inline-flex items-center gap-1 rounded border-b-2 border-rose-400 bg-rose-50 px-1 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200"
                                    >
                                      {tok.text}
                                      <span className="font-mono-code text-[9px] uppercase text-rose-600 dark:text-rose-300">
                                        filler
                                      </span>
                                    </span>
                                  );
                                }
                                if (tok.lowClarity) {
                                  const confPct = Math.round(tok.confidence * 100);
                                  return (
                                    <span
                                      key={tok.id}
                                      title={`Low clarity (${confPct}%)`}
                                      className="inline-flex items-center gap-1 rounded-xs border-b-2 border-amber-400 bg-amber-50 px-1 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200"
                                    >
                                      {tok.text}
                                      <span className="font-mono-code text-[9px] text-amber-700 dark:text-amber-300">
                                        ({confPct}%)
                                      </span>
                                    </span>
                                  );
                                }
                                return (
                                  <span key={tok.id} className="text-slate-900 dark:text-slate-100">
                                    {tok.text}
                                  </span>
                                );
                              })}
                              {interimTranscript.trim() && (
                                <span className="rounded bg-indigo-50 px-1 italic text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                                  {interimTranscript.trim()}
                                  <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-indigo-500 align-middle" />
                                </span>
                              )}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Editable Response Textarea & Thumb Controls */}
                      <form onSubmit={submitInterviewAnswer} className="space-y-3">
                        <textarea
                          required
                          value={interimTranscript ? `${answer} ${interimTranscript}`.trim() : answer}
                          onChange={(event) => {
                            setInterimTranscript('');
                            setAnswer(event.target.value);
                            setSpokenTokens([]);
                            latestSpokenTokensRef.current = [];
                          }}
                          maxLength={3000}
                          rows={3}
                          placeholder={
                            isListening
                              ? 'Listening to your voice… speak clearly as before the UPSC board.'
                              : 'Click "Speak Answer" to use your voice, or type/edit your response here…'
                          }
                          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />

                        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                          <div className="flex flex-wrap items-center gap-2.5">
                            {speechSupported && (
                              <button
                                type="button"
                                onClick={() => (isListening ? stopListening() : startListening())}
                                disabled={busy}
                                className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition sm:flex-none ${isListening
                                  ? 'animate-pulse bg-rose-600 text-white'
                                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
                                  }`}
                              >
                                {isListening ? (
                                  <>
                                    <MicOff className="h-4 w-4" /> Stop Mic
                                  </>
                                ) : (
                                  <>
                                    <Mic className="h-4 w-4" /> Speak Answer
                                  </>
                                )}
                              </button>
                            )}

                            {speechSupported && (
                              <label className="inline-flex h-10 cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={autoSendOnPause}
                                  onChange={(e) => setAutoSendOnPause(e.target.checked)}
                                  className="h-4 w-4 accent-indigo-600"
                                />
                                Auto-send after 3.5s pause
                              </label>
                            )}
                          </div>

                          <button
                            type="submit"
                            disabled={busy || !(answer.trim() || interimTranscript.trim())}
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-40 sm:w-auto"
                          >
                            <Send className="h-4 w-4" />
                            {turns.length === activeDifficulty.turnsCount - 1
                              ? 'Finish & View Feedback'
                              : 'Submit Answer'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </section>
                )}
              </div>
            </div>
          );

          return typeof document !== 'undefined'
            ? createPortal(overlayNode, document.body)
            : overlayNode;
        })()}

      {!started && statusNotice && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
        >
          <span>{statusNotice}</span>
        </div>
      )}
    </div>
  );
}
