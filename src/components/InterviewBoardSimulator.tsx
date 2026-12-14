import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  Award,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Edit3,
  GraduationCap,
  Landmark,
  LoaderCircle,
  MessageSquareText,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { auth, db, StudentProfile } from '../lib/firebase';
import { generateGeminiText } from '../services/geminiFreeTier';
import { getConfiguredApiKeyPool } from '../services/mainsExaminerAgent';

interface DafProfile {
  aspirantName: string;
  homeState: string;
  district: string;
  streamOrClass: string;
  institutionName: string;
  optionalSubject: string;
  careerGoalNote: string;
  examMedium: string;
  targetAttemptYear: string;
}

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
}

interface BoardTurn {
  questioner: string;
  question: string;
  answer: string;
  assessment: BoardAssessment;
  telemetry: TurnTelemetry;
}

interface InterviewPayload {
  questioner?: string;
  question?: string;
  assessment?: BoardAssessment;
}

type InterviewMode = 'live_av' | 'text_only';
type InterviewDifficultyId = 'easy' | 'mid' | 'hard';

interface DifficultyConfig {
  id: InterviewDifficultyId;
  badge: string;
  title: 'Easy' | 'Mid' | 'Hard';
  subtitleTag: string;
  description: string;
  turnsCount: number;
  focusAreas: string;
  personaInstruction: string;
  rubricDirective: string;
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

function analyzeSpeechTelemetry(answerText: string, durationSec: number): TurnTelemetry {
  const clean = answerText.trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const safeDuration = Math.max(1, durationSec);
  const wpm = wordCount > 0 ? Math.round((wordCount / safeDuration) * 60) : 0;
  const fillerMatches = clean.match(/\b(um+|uh+|like|basically|actually|you know|sort of|kind of)\b/gi);
  return {
    durationSec: safeDuration,
    wordCount,
    wpm,
    fillerCount: fillerMatches ? fillerMatches.length : 0,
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

  const rigorPenalty = difficulty === 'hard' ? 1 : 0;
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
  studentProfile?: StudentProfile | null;
  onOpenProfile?: () => void;
}

export function InterviewBoardSimulator({
  studentProfile,
  onOpenProfile,
}: InterviewBoardSimulatorProps) {
  const [selectedDifficultyId, setSelectedDifficultyId] = useState<InterviewDifficultyId>('easy');
  const [interviewMode, setInterviewMode] = useState<InterviewMode>('live_av');
  const [firestoreCadreFallback, setFirestoreCadreFallback] = useState<Partial<DafProfile> | null>(null);

  const [started, setStarted] = useState(false);
  const [question, setQuestion] = useState('');
  const [questioner, setQuestioner] = useState('Board Chairperson');
  const [answer, setAnswer] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [turns, setTurns] = useState<BoardTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [boardMode, setBoardMode] = useState<'live_ai' | 'offline_rubric'>(() =>
    getConfiguredApiKeyPool().length > 0 ? 'live_ai' : 'offline_rubric',
  );

  // Audio / Video / Speech states
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [cameraAvailable, setCameraAvailable] = useState(true);
  const [aiVoiceEnabled, setAiVoiceEnabled] = useState(true);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [autoSendOnPause, setAutoSendOnPause] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [turnSeconds, setTurnSeconds] = useState(0);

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
      cadre?.homeState?.trim() ||
      firestoreCadreFallback?.homeState?.trim() ||
      '';

    return {
      aspirantName: rawName,
      homeState: normalizeStateName(rawState),
      district: cadre?.district?.trim() || firestoreCadreFallback?.district?.trim() || '',
      streamOrClass: cadre?.streamOrClass?.trim() || firestoreCadreFallback?.streamOrClass?.trim() || '',
      institutionName: cadre?.institutionName?.trim() || firestoreCadreFallback?.institutionName?.trim() || '',
      optionalSubject: cadre?.optionalSubject?.trim() || firestoreCadreFallback?.optionalSubject?.trim() || '',
      careerGoalNote: cadre?.careerGoalNote?.trim() || firestoreCadreFallback?.careerGoalNote?.trim() || '',
      examMedium: cadre?.examMedium?.trim() || firestoreCadreFallback?.examMedium?.trim() || 'English',
      targetAttemptYear: cadre?.targetAttemptYear?.trim() || firestoreCadreFallback?.targetAttemptYear?.trim() || '2027',
    };
  }, [studentProfile, firestoreCadreFallback]);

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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const autoSendTimerRef = useRef<number | null>(null);
  const latestAnswerRef = useRef('');
  const latestQuestionRef = useRef('');
  const latestQuestionerRef = useRef('Board Chairperson');
  const busyRef = useRef(false);
  const turnSecondsRef = useRef(0);

  latestAnswerRef.current = answer;
  latestQuestionRef.current = question;
  latestQuestionerRef.current = questioner;
  busyRef.current = busy;
  turnSecondsRef.current = turnSeconds;

  const stopAllHardware = useCallback(() => {
    if (autoSendTimerRef.current) {
      window.clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
    return () => {
      stopAllHardware();
    };
  }, [stopAllHardware]);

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
    (text: string) => {
      if (!aiVoiceEnabled || !text.trim()) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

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
      utterance.rate = 0.96;
      utterance.pitch = 0.96;

      utterance.onstart = () => setAiSpeaking(true);
      utterance.onend = () => setAiSpeaking(false);
      utterance.onerror = () => setAiSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [aiVoiceEnabled],
  );

  // Speak each new question automatically
  useEffect(() => {
    if (started && question && aiVoiceEnabled) {
      const timer = window.setTimeout(() => {
        speakText(`${questioner} asks: ${question}`);
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [started, question, questioner, aiVoiceEnabled, speakText]);

  const startCameraAndMicMeter = useCallback(async (withVideo: boolean) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraAvailable(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: withVideo ? { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: 'user' } : false,
        audio: true,
      });
      mediaStreamRef.current = stream;
      const hasVideoTrack = stream.getVideoTracks().length > 0;
      setCameraAvailable(hasVideoTrack);
      setCameraEnabled(hasVideoTrack);

      if (videoRef.current && hasVideoTrack) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => { });
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx && stream.getAudioTracks().length > 0) {
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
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
    if (autoSendTimerRef.current) {
      window.clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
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
      await requestBoardTurn({
        question: latestQuestionRef.current,
        questioner: latestQuestionerRef.current,
        answer: cleaned,
        durationSec: turnSecondsRef.current,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stopListening],
  );

  const startListening = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setStatusNotice('Live Speech-to-Text is not supported in this browser; please type your response below.');
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setAiSpeaking(false);
    }

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res.isFinal) {
          finalChunk += `${res[0].transcript.trim()} `;
        } else {
          interimChunk += res[0].transcript;
        }
      }

      if (finalChunk) {
        setAnswer((prev) => {
          const base = prev.trim();
          const updated = base ? `${base} ${finalChunk.trim()}` : finalChunk.trim();
          latestAnswerRef.current = updated;
          return updated;
        });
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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      if (event.error === 'not-allowed') {
        setStatusNotice('Microphone access was blocked by the browser. Allow mic permission or type your answer.');
        isListeningRef.current = false;
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      setInterimTranscript('');
      if (isListeningRef.current) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
          isListeningRef.current = false;
        }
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

  const requestBoardTurn = async (answeredTurn?: {
    question: string;
    questioner: string;
    answer: string;
    durationSec: number;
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

      const result = await generateGeminiText(prompt, { jsonResponse: true });
      const payload = parseInterviewPayload(result.text);
      if (answeredTurn && !payload.assessment) {
        throw new Error('The board response did not include a scorecard.');
      }
      if (!answeredTurn && !payload.question) {
        throw new Error('The board did not return an opening question.');
      }

      setBoardMode('live_ai');
      if (answeredTurn && payload.assessment) {
        const telemetry = analyzeSpeechTelemetry(answeredTurn.answer, answeredTurn.durationSec);
        setTurns((previous) => [
          ...previous,
          {
            question: answeredTurn.question,
            questioner: answeredTurn.questioner,
            answer: answeredTurn.answer,
            assessment: payload.assessment!,
            telemetry,
          },
        ]);
      }

      if (payload.question && completedTurnCount < totalTurns) {
        setQuestioner(payload.questioner || 'Board Chairperson');
        setQuestion(payload.question);
        setAnswer('');
        setInterimTranscript('');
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
        const telemetry = analyzeSpeechTelemetry(answeredTurn.answer, answeredTurn.durationSec);
        setTurns((previous) => [
          ...previous,
          {
            question: answeredTurn.question,
            questioner: answeredTurn.questioner,
            answer: answeredTurn.answer,
            assessment: offlineAssessment,
            telemetry,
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
        setTurnSeconds(0);
      } else {
        setQuestion('');
        stopAllHardware();
      }
    } finally {
      setBusy(false);
    }
  };

  const startInterview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStarted(true);
    setTurns([]);
    setSessionSeconds(0);
    setTurnSeconds(0);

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
    });
  };

  const resetBoardroom = () => {
    stopAllHardware();
    setStarted(false);
    setQuestion('');
    setAnswer('');
    setInterimTranscript('');
    setTurns([]);
    setSessionSeconds(0);
    setTurnSeconds(0);
    setStatusNotice(null);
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

    const compositeTen =
      (avgClarity + avgNeutrality + avgTemperament + avgDepth + avgComposure) / 5;
    const confidencePercent = Math.round((compositeTen / 10) * 100);
    const upscScore275 = Math.round(105 + (compositeTen / 10) * 130);

    const totalWords = turns.reduce((s, t) => s + t.telemetry.wordCount, 0);
    const totalSeconds = turns.reduce((s, t) => s + t.telemetry.durationSec, 0);
    const totalFillers = turns.reduce((s, t) => s + t.telemetry.fillerCount, 0);
    const avgWpm = totalSeconds > 0 ? Math.round((totalWords / totalSeconds) * 60) : 0;

    return {
      confidencePercent,
      upscScore275,
      avgClarity: Number(avgClarity.toFixed(1)),
      avgNeutrality: Number(avgNeutrality.toFixed(1)),
      avgTemperament: Number(avgTemperament.toFixed(1)),
      avgDepth: Number(avgDepth.toFixed(1)),
      avgComposure: Number(avgComposure.toFixed(1)),
      totalWords,
      totalFillers,
      avgWpm,
    };
  }, [turns]);

  const formatClock = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const rem = (sec % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const isCompleted = started && !question && turns.length > 0;
  const isHardBoard = selectedDifficultyId === 'hard';
  const nextDifficultyAfterCurrent =
    selectedDifficultyId === 'easy'
      ? INTERVIEW_DIFFICULTIES[1]
      : selectedDifficultyId === 'mid'
        ? INTERVIEW_DIFFICULTIES[2]
        : null;

  const displayLocation =
    linkedDafProfile.district && linkedDafProfile.homeState
      ? `${linkedDafProfile.district}, ${linkedDafProfile.homeState}`
      : linkedDafProfile.homeState || linkedDafProfile.district || 'India (Set State in Profile)';

  const displayStream =
    linkedDafProfile.streamOrClass && linkedDafProfile.institutionName
      ? `${linkedDafProfile.streamOrClass} · ${linkedDafProfile.institutionName}`
      : linkedDafProfile.streamOrClass || linkedDafProfile.institutionName || 'General Studies Foundation';

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#B45309] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              UPSC Personality Test &amp; Dholpur House Simulator
            </p>
            <span
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${boardMode === 'live_ai'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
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
          <h1 className="font-editorial mt-1 text-2xl font-bold text-[#0F172A] dark:text-white">
            AI Interview Board — Easy, Mid &amp; Hard Tracks
          </h1>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Your saved Candidate DAF Profile links automatically from your dossier. Pick Easy, Mid, or Hard difficulty and practice live with voice, camera, or text.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono-code text-[10px] font-extrabold uppercase text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          <Award className="h-3.5 w-3.5" /> All 3 Tracks Open
        </span>
      </header>

      {!started ? (
        /* PRE-INTERVIEW 3-DIFFICULTY SELECTOR & LINKED PROFILE CARD */
        <form
          onSubmit={startInterview}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-700 dark:bg-slate-900"
        >
          {/* Step 1: Easy / Mid / Hard Difficulty Selector */}
          <div className="space-y-2.5">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              Step 1 · Select Interview Difficulty
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {INTERVIEW_DIFFICULTIES.map((diff) => {
                const isSelected = diff.id === selectedDifficultyId;
                const DiffIcon =
                  diff.id === 'easy'
                    ? Sparkles
                    : diff.id === 'mid'
                      ? GraduationCap
                      : Landmark;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => setSelectedDifficultyId(diff.id)}
                    className={`flex flex-col justify-between rounded-lg border p-4 text-left transition ${isSelected
                      ? 'border-[#B45309] bg-amber-50/70 ring-2 ring-[#B45309]/25 dark:border-amber-500 dark:bg-amber-950/30'
                      : 'border-slate-200 bg-[#FAF9F6] hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950'
                      }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase ${isSelected
                            ? 'bg-[#B45309] text-white'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                        >
                          {diff.subtitleTag}
                        </span>
                        <DiffIcon
                          className={`h-4 w-4 ${isSelected ? 'text-[#B45309] dark:text-amber-300' : 'text-slate-400'}`}
                        />
                      </div>
                      <h2 className="font-editorial mt-2.5 text-lg font-extrabold text-[#0F172A] dark:text-white">
                        {diff.title}
                      </h2>
                      <p className="mt-1 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {diff.description}
                      </p>
                    </div>
                    <p className="mt-3 border-t border-slate-200 pt-2 font-mono-code text-[9px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      Focus: {diff.focusAreas}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Candidate DAF Profile Linked + Mode Toggle */}
          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                  Step 2 · Candidate DAF Profile Linked
                </h2>
                <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Auto-Synced
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInterviewMode('live_av')}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition ${interviewMode === 'live_av'
                    ? 'border-[#B45309] bg-[#B45309] text-white'
                    : 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                >
                  <Mic className="h-3.5 w-3.5" /> Live Voice + Camera
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewMode('text_only')}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition ${interviewMode === 'text_only'
                    ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-amber-500 dark:bg-amber-600'
                    : 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                >
                  <MessageSquareText className="h-3.5 w-3.5" /> Text Mode
                </button>
              </div>
            </div>

            {/* Compact Read-Only Linked Profile Summary Card */}
            <div className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3.5 dark:border-slate-700 dark:bg-slate-950">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Candidate Name
                  </span>
                  <p className="mt-0.5 font-bold text-[#0F172A] dark:text-white">
                    {linkedDafProfile.aspirantName}
                  </p>
                </div>
                <div>
                  <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Home State / District
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                    {displayLocation}
                  </p>
                </div>
                <div>
                  <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Academic Stream
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                    {displayStream}
                  </p>
                </div>
                <div>
                  <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Optional Subject
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                    {linkedDafProfile.optionalSubject || 'General Studies (Default)'}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <span>
                  Target: <strong className="text-slate-800 dark:text-slate-200">UPSC {linkedDafProfile.targetAttemptYear}</strong> ·{' '}
                  Medium: <strong className="text-slate-800 dark:text-slate-200">{linkedDafProfile.examMedium}</strong>
                  {linkedDafProfile.careerGoalNote ? ` · Goal: ${linkedDafProfile.careerGoalNote}` : ''}
                </span>
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className={`inline-flex items-center gap-1 font-bold hover:underline ${
                      hasIncompleteDafFields
                        ? 'text-[#B45309] dark:text-amber-300'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Edit3 className="h-3 w-3" />
                    <span>{hasIncompleteDafFields ? 'Complete or Edit in Profile' : 'Edit in Profile'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-[#FAF9F6] p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
            <span>
              Selected: <strong className="text-[#0F172A] dark:text-white">{activeDifficulty.title}</strong> ({activeDifficulty.turnsCount} interactive turns · {interviewMode === 'live_av' ? 'Live Voice + Camera' : 'Text Mode'}).
            </span>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#0F172A] px-5 text-xs font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50 dark:bg-[#B45309]"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Video className="h-4 w-4 text-amber-300" />
              )}{' '}
              Start {activeDifficulty.title} Interview
            </button>
          </div>
        </form>
      ) : isCompleted && finalReport ? (
        /* POST-INTERVIEW FEEDBACK & ANSWER CORRECTION DOSSIER */
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
            <div>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {activeDifficulty.badge} · Complete
              </p>
              <h2 className="font-editorial mt-1 text-xl font-bold text-[#0F172A] dark:text-white">
                {isHardBoard
                  ? 'Dholpur House Merit Dossier & Board Evaluation'
                  : 'Interview Scorecard & Model Answer Coaching'}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `Congratulations ${linkedDafProfile.aspirantName}. You completed the ${activeDifficulty.title} UPSC Interview Board with an estimated score of ${finalReport.upscScore275} out of 275 and ${finalReport.confidencePercent} percent overall readiness. Review the turn-by-turn feedback and model responses below.`,
                  )
                }
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#B45309]" /> Speak Summary
              </button>
              {nextDifficultyAfterCurrent && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDifficultyId(nextDifficultyAfterCurrent.id);
                    resetBoardroom();
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Try {nextDifficultyAfterCurrent.title} Difficulty
                </button>
              )}
              <button
                type="button"
                onClick={resetBoardroom}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-[#B45309] px-3.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                <RotateCcw className="h-3.5 w-3.5" /> New Session
              </button>
            </div>
          </div>

          {isHardBoard && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-emerald-500/60 bg-gradient-to-r from-emerald-950 via-slate-900 to-amber-950 p-4 text-white">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-8 w-8 shrink-0 text-amber-300" />
                <div>
                  <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                    BharatIAS OpenDesk · Dholpur House Stress Simulation
                  </p>
                  <p className="font-editorial text-base font-bold">
                    Hard Interview Simulation Completed — {linkedDafProfile.aspirantName}
                  </p>
                  <p className="text-xs text-slate-300">
                    7-Turn Final Board Format · State: {linkedDafProfile.homeState || 'India'} · Optional: {linkedDafProfile.optionalSubject || 'General Studies'}
                  </p>
                </div>
              </div>
              <span className="rounded border border-amber-400/50 bg-amber-500/20 px-3 py-1 font-mono-code text-xs font-extrabold text-amber-200">
                HARD BOARD COMPLETE
              </span>
            </div>
          )}

          {/* Score & Telemetry Overview */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="flex flex-col justify-between rounded-lg border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30">
              <p className="font-mono-code text-[10px] font-bold uppercase text-[#B45309] dark:text-amber-300">
                {selectedDifficultyId === 'easy'
                  ? 'Communication & Readiness Index'
                  : 'Estimated UPSC Board Marks'}
              </p>
              <div className="my-2 flex items-baseline gap-2">
                <span className="font-editorial text-4xl font-extrabold text-[#0F172A] dark:text-white">
                  {selectedDifficultyId === 'easy'
                    ? `${finalReport.confidencePercent}%`
                    : finalReport.upscScore275}
                </span>
                <span className="font-mono-code text-sm font-bold text-slate-500 dark:text-slate-400">
                  {selectedDifficultyId === 'easy' ? 'Confidence Index' : '/ 275'}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {finalReport.confidencePercent >= 78
                  ? 'Board-Ready Delivery: Strong structure, calm composure, and clear articulation.'
                  : finalReport.confidencePercent >= 60
                    ? 'Solid Foundation: Good clarity; use 3-point signposting and concrete institutional anchors.'
                    : 'Needs Structured Practice: Frame each response in 3 crisp points with constitutional neutrality.'}
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-slate-200 bg-[#FAF9F6] p-4 dark:border-slate-700 dark:bg-slate-950">
              <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Speaking &amp; Presence Metrics
              </p>
              {[
                ['Clarity & Structure', finalReport.avgClarity],
                ['Balanced & Neutral Tone', finalReport.avgNeutrality],
                ['Leadership & Poise', finalReport.avgTemperament],
                ['DAF & Policy Depth', finalReport.avgDepth],
                ['Composure Under Q&A', finalReport.avgComposure],
              ].map(([label, val]) => (
                <div key={String(label)} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    <span>{label}</span>
                    <span>{val}/10</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#B45309]"
                      style={{ width: `${Math.min(100, Number(val) * 10)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-[#FAF9F6] p-4 dark:border-slate-700 dark:bg-slate-950">
              <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Live Voice Telemetry
              </p>
              <div className="my-2 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="block text-[10px] text-slate-500">Speaking Pace</span>
                  <span className="font-mono-code text-base font-extrabold text-[#0F172A] dark:text-white">
                    {finalReport.avgWpm} WPM
                  </span>
                </div>
                <div className="rounded border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="block text-[10px] text-slate-500">Filler Words</span>
                  <span className="font-mono-code text-base font-extrabold text-[#0F172A] dark:text-white">
                    {finalReport.totalFillers}
                  </span>
                </div>
                <div className="rounded border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="block text-[10px] text-slate-500">Total Words</span>
                  <span className="font-mono-code text-base font-extrabold text-[#0F172A] dark:text-white">
                    {finalReport.totalWords}
                  </span>
                </div>
                <div className="rounded border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="block text-[10px] text-slate-500">Session Time</span>
                  <span className="font-mono-code text-base font-extrabold text-[#0F172A] dark:text-white">
                    {formatClock(sessionSeconds)}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Ideal board pace is 115–145 WPM with minimal filler words (&ldquo;um&rdquo;, &ldquo;basically&rdquo;, &ldquo;like&rdquo;).
              </p>
            </div>
          </div>

          {/* Turn-by-turn diagnosis & perfected model rewrites */}
          <div className="space-y-4">
            <h3 className="font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              Turn-by-Turn Coaching &amp; Board-Ready Model Answers
            </h3>
            {turns.map((turn, idx) => (
              <article
                key={`${idx}-${turn.question}`}
                className="space-y-3 rounded-lg border border-slate-200 bg-[#FAF9F6] p-4 dark:border-slate-700 dark:bg-slate-950"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                  <p className="font-mono-code text-[10px] font-extrabold uppercase text-[#B45309] dark:text-amber-300">
                    Turn {idx + 1} · {turn.questioner}
                  </p>
                  <div className="flex flex-wrap gap-2 font-mono-code text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    <span>Clarity {turn.assessment.clarity}/10</span>
                    <span>· Balance {turn.assessment.constitutionalNeutrality}/10</span>
                    <span>· Poise {turn.assessment.administrativeTemperament}/10</span>
                  </div>
                </div>

                <p className="text-xs font-bold text-[#0F172A] dark:text-white">{turn.question}</p>

                <div className="rounded border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500">
                    Your Response ({turn.telemetry.wordCount} words · {turn.telemetry.wpm} WPM)
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {turn.answer}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <p className="inline-flex items-center gap-1 font-mono-code text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> What Worked Well
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
                      {turn.assessment.strengths || turn.assessment.feedback}
                    </p>
                  </div>

                  <div className="rounded border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900 dark:bg-rose-950/30">
                    <p className="inline-flex items-center gap-1 font-mono-code text-[10px] font-extrabold uppercase text-rose-800 dark:text-rose-300">
                      <AlertTriangle className="h-3.5 w-3.5" /> Exact Things to Correct
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-rose-950 dark:text-rose-100">
                      {turn.assessment.corrections || turn.assessment.feedback}
                    </p>
                  </div>
                </div>

                {turn.assessment.modelAnswer && (
                  <div className="rounded border border-amber-300 bg-amber-50/60 p-3 dark:border-amber-800 dark:bg-amber-950/20">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono-code text-[10px] font-extrabold uppercase text-[#B45309] dark:text-amber-300">
                        Perfected Board Model Response
                      </p>
                      <button
                        type="button"
                        onClick={() => speakText(turn.assessment.modelAnswer!)}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-[#B45309] hover:underline dark:text-amber-300"
                      >
                        <Volume2 className="h-3 w-3" /> Listen
                      </button>
                    </div>
                    <p className="mt-1 text-xs italic leading-relaxed text-slate-800 dark:text-slate-200">
                      {turn.assessment.modelAnswer}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      ) : (
        /* ACTIVE LIVE SPLIT-SCREEN BOARDROOM */
        <section className="overflow-hidden rounded-xl border border-slate-300 bg-slate-950 text-white shadow-lg dark:border-slate-700">
          {/* Top Call Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-bold text-emerald-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                {activeDifficulty.title.toUpperCase()} BOARD
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono-code text-[10px] font-bold text-amber-300">
                Turn {turns.length + 1} of {activeDifficulty.turnsCount}
              </span>
              {linkedDafProfile.homeState && (
                <span className="hidden rounded bg-slate-800 px-2 py-0.5 font-mono-code text-[10px] text-slate-300 sm:inline">
                  {linkedDafProfile.homeState} · {linkedDafProfile.optionalSubject || 'General Studies'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-slate-300">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                {formatClock(sessionSeconds)}
              </span>
              <button
                type="button"
                onClick={resetBoardroom}
                className="rounded border border-rose-700/70 bg-rose-950/60 px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase text-rose-200 hover:bg-rose-900"
              >
                End Session
              </button>
            </div>
          </div>

          {/* Split-Screen Tiles */}
          <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
            {/* LEFT TILE: AI MENTOR / CHAIRPERSON */}
            <div className="flex flex-col justify-between rounded-lg border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                  {questioner}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakText(`${questioner} asks: ${question}`)}
                    disabled={!question}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    <Volume2 className="h-3 w-3 text-amber-400" /> Replay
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
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-700"
                  >
                    {aiVoiceEnabled ? (
                      <>
                        <Volume2 className="h-3 w-3 text-emerald-400" /> Voice On
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3 w-3 text-rose-400" /> Muted
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Animated AI Panelist Avatar & Waveform */}
              <div className="my-5 flex flex-col items-center justify-center text-center">
                <div
                  className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 transition-all ${aiSpeaking
                    ? 'scale-105 border-amber-400 bg-amber-500/20 shadow-[0_0_32px_rgba(251,191,36,0.45)]'
                    : 'border-slate-700 bg-slate-900'
                    }`}
                >
                  <span className="font-editorial text-xl font-extrabold text-amber-300">
                    {activeDifficulty.title.toUpperCase()}
                  </span>
                  {aiSpeaking && (
                    <span className="absolute -bottom-2 rounded-full bg-amber-500 px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase text-slate-950">
                      Speaking…
                    </span>
                  )}
                </div>
                <p className="mt-3 font-mono-code text-[10px] uppercase tracking-wider text-slate-400">
                  {activeDifficulty.subtitleTag} · Turn {turns.length + 1}/{activeDifficulty.turnsCount}
                </p>
              </div>

              {/* Live Question Caption Box */}
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-3.5">
                {busy ? (
                  <div className="flex items-center gap-2 text-xs text-amber-300">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    <span>Panelist is reviewing your delivery &amp; framing the next question…</span>
                  </div>
                ) : (
                  <p className="text-sm font-semibold leading-relaxed text-slate-100">{question}</p>
                )}
              </div>
            </div>

            {/* RIGHT TILE: STUDENT LIVE FEED & VOICE CONSOLE */}
            <div className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                  Candidate · {linkedDafProfile.aspirantName}
                </span>
                <div className="flex items-center gap-2">
                  {interviewMode === 'live_av' && cameraAvailable && (
                    <button
                      type="button"
                      onClick={toggleCameraTrack}
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-700"
                    >
                      {cameraEnabled ? (
                        <>
                          <Camera className="h-3 w-3 text-emerald-400" /> Cam On
                        </>
                      ) : (
                        <>
                          <CameraOff className="h-3 w-3 text-rose-400" /> Cam Off
                        </>
                      )}
                    </button>
                  )}
                  <span className="font-mono-code text-[10px] text-slate-400">
                    Turn Time: {formatClock(turnSeconds)}
                  </span>
                </div>
              </div>

              {/* Webcam Preview / Audio Meter */}
              {interviewMode === 'live_av' && (
                <div className="relative my-3 h-36 overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                  {cameraEnabled && cameraAvailable ? (
                    <video
                      ref={videoRef}
                      muted
                      playsInline
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-xs text-slate-400">
                      <CameraOff className="mb-1 h-5 w-5 text-slate-500" />
                      <span>Camera off · Voice &amp; transcript active</span>
                    </div>
                  )}

                  {/* Live Mic Level Pill */}
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between rounded bg-slate-950/85 px-2.5 py-1 text-[10px]">
                    <span className="font-mono-code font-bold text-slate-300">
                      {isListening ? 'MIC LIVE · SPEAK NOW' : 'MIC STANDBY'}
                    </span>
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-75"
                        style={{ width: `${micLevel}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Answer Transcript & Controls */}
              <form onSubmit={submitInterviewAnswer} className="space-y-2.5">
                <textarea
                  required
                  value={interimTranscript ? `${answer} ${interimTranscript}`.trim() : answer}
                  onChange={(event) => {
                    setInterimTranscript('');
                    setAnswer(event.target.value);
                  }}
                  maxLength={3000}
                  rows={3}
                  placeholder={
                    isListening
                      ? 'Listening to your voice… speak clearly as you would before the UPSC board.'
                      : 'Click "Speak Answer" to answer with your voice, or type your response here…'
                  }
                  className="w-full resize-y rounded-md border border-slate-700 bg-slate-950 p-3 text-sm leading-relaxed text-slate-100 outline-none focus:border-amber-400"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => (isListening ? stopListening() : startListening())}
                        disabled={busy}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3.5 text-xs font-bold transition ${isListening
                          ? 'animate-pulse bg-rose-600 text-white'
                          : 'border border-amber-500/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                          }`}
                      >
                        {isListening ? (
                          <>
                            <MicOff className="h-3.5 w-3.5" /> Stop Mic
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5" /> Speak Answer
                          </>
                        )}
                      </button>
                    )}

                    {speechSupported && (
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={autoSendOnPause}
                          onChange={(e) => setAutoSendOnPause(e.target.checked)}
                          className="accent-amber-500"
                        />
                        Auto-send after 3.5s pause
                      </label>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={busy || !(answer.trim() || interimTranscript.trim())}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md bg-[#B45309] px-4 text-xs font-bold text-white hover:bg-amber-600 disabled:opacity-40 sm:w-auto"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {turns.length === activeDifficulty.turnsCount - 1
                      ? 'Finish & View Feedback'
                      : 'Submit Answer'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Quick Previous Turn Strip */}
          {turns.length > 0 && (
            <div className="border-t border-slate-800 bg-slate-900/50 px-4 py-2.5 text-[11px] text-slate-300">
              <span className="font-mono-code font-bold uppercase text-amber-400">
                Latest Coaching Note (Turn {turns.length}):{' '}
              </span>
              <span>{turns[turns.length - 1].assessment.feedback}</span>
            </div>
          )}
        </section>
      )}

      {statusNotice && (
        <div
          role="status"
          className="border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <span>{statusNotice}</span>
        </div>
      )}
    </div>
  );
}
