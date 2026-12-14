import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Crown,
  GraduationCap,
  Landmark,
  LoaderCircle,
  LockKeyhole,
  MessageSquareText,
  Mic,
  MicOff,
  Presentation,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { generateGeminiText } from '../services/geminiFreeTier';
import { getConfiguredApiKeyPool } from '../services/mainsExaminerAgent';

interface DafProfile {
  aspirantName: string;
  homeState: string;
  graduationStream: string;
  optionalSubject: string;
  hobbies: string;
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
type PracticeStageId = 'stage_1' | 'stage_2' | 'stage_3' | 'stage_4_final';

interface PracticeStageConfig {
  id: PracticeStageId;
  badge: string;
  title: string;
  subtitle: string;
  turnsCount: number;
  requiresAllLevels: boolean;
  focusAreas: string;
  personaInstruction: string;
}

const PRACTICE_STAGES: PracticeStageConfig[] = [
  {
    id: 'stage_1',
    badge: 'Stage 1 Â· Open Practice',
    title: 'Stage & Lecture Confidence',
    subtitle: '3 Turns Â· Overcome stage fear, structure introductions, and speak with calm clarity',
    turnsCount: 3,
    requiresAllLevels: false,
    focusAreas: 'Self-introduction, 60-second lecture delivery, and handling audience Q&A',
    personaInstruction:
      'You are an encouraging Communication & Public Speaking Mentor preparing a student for college lectures, seminars, and stage events. Ask supportive, practical 3-turn prompts (1: crisp self-introduction & motivation; 2: explaining a topic from their graduation/hobbies clearly as if addressing a live auditorium; 3: handling an unexpected audience question calmly without panic).',
  },
  {
    id: 'stage_2',
    badge: 'Stage 2 Â· Open Practice',
    title: 'Analytical & Public Debate',
    subtitle: '4 Turns Â· Structured arguments, balanced viewpoints, and Q&A composure',
    turnsCount: 4,
    requiresAllLevels: false,
    focusAreas: '3-point policy arguments, countering objections politely, and closing takeaways',
    personaInstruction:
      'You are a Seminar Chair & Policy Moderator testing a studentâ€™s stage presence, analytical structuring, and ability to handle counter-questions across 4 turns (1: home-state development challenge; 2: connecting their academic stream to real-world problem solving; 3: politely countering a skeptical audience objection; 4: delivering a crisp 45-second closing takeaway).',
  },
  {
    id: 'stage_3',
    badge: 'Stage 3 Â· Open Practice',
    title: 'UPSC Practice Board',
    subtitle: '5 Turns Â· Full practice interview on DAF, ethics, and administrative judgment',
    turnsCount: 5,
    requiresAllLevels: false,
    focusAreas: 'DAF depth, constitutional neutrality, administrative ethics, and composure',
    personaInstruction:
      'You are a realistic UPSC Civil Services Personality Test practice board at Dholpur House conducting a respectful, probing 5-turn practice interview covering home state, situational judgment/ethics, graduation/optional subject, hobbies/leadership, and current affairs.',
  },
  {
    id: 'stage_4_final',
    badge: 'Final Graduation Â· All 730 Levels',
    title: 'Official Real UPSC Final Board',
    subtitle: '7 Turns Â· Full-length formal Dholpur House assessment unlocked after completing all 730 levels',
    turnsCount: 7,
    requiresAllLevels: true,
    focusAreas: 'Full-spectrum DAF interrogation, constitutional dilemmas, crisis leadership & rapid cross-questioning',
    personaInstruction:
      'You are the Chairperson and Senior Members of the Official UPSC Civil Services Final Personality Test Board at Dholpur House conducting the candidateâ€™s culminating 7-turn real interview after completing their full 730-level preparation. Conduct an authentic, rigorous, dignified 7-turn board interview covering: (1) Opening & Home-State Structural Governance, (2) District Collector Crisis & Political Pressure Ethics, (3) Graduation Discipline Applied to Public Administration, (4) Optional Subject Theoretical-to-Field Depth, (5) Hobbies & Leadership Temperament, (6) National Security / Federalism / Foreign Policy Current Affairs, and (7) Final Rapid-Fire Stress Cross-Examination on their previous answers.',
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

function buildOfflineStageQuestion(
  stage: PracticeStageId,
  turnNumber: number,
  profile: DafProfile,
  previousAnswer?: string,
): { questioner: string; question: string } {
  const name = profile.aspirantName.trim() || 'Candidate';
  const state = normalizeStateName(profile.homeState) || 'your home state';
  const stream = profile.graduationStream.trim() || 'your field of study';
  const optional = profile.optionalSubject.trim() || 'your core subject';
  const hobby = profile.hobbies.trim() || 'your co-curricular activities';

  const followUpCue =
    previousAnswer && previousAnswer.trim().length > 20
      ? 'Building on what you just outlined, '
      : '';

  if (stage === 'stage_1') {
    const stage1Prompts: Array<{ questioner: string; question: string }> = [
      {
        questioner: 'Stage Mentor Â· Opening',
        question: `Welcome to the stage, ${name}. Imagine you are standing before 200 students at a college seminar. Introduce yourself, your background in ${stream}, and one goal that drives youâ€”in a calm, confident 45-second opening.`,
      },
      {
        questioner: 'Stage Mentor Â· Lecture Delivery',
        question: `${followUpCue}explain one key concept from ${stream} or ${optional} as if you are teaching a beginner audience on stage. Keep it structured in three clear points.`,
      },
      {
        questioner: 'Audience Q&A Â· Composure Check',
        question: `Suppose someone in the audience asks a tough question you did not prepare for during your presentation. Demonstrate right now how you would acknowledge their question gracefully and respond with confidence.`,
      },
    ];
    return stage1Prompts[Math.max(0, Math.min(stage1Prompts.length - 1, turnNumber - 1))];
  }

  if (stage === 'stage_2') {
    const stage2Prompts: Array<{ questioner: string; question: string }> = [
      {
        questioner: 'Seminar Moderator Â· Policy Framing',
        question: `Welcome, ${name}. Looking at ${state}, present one major youth or infrastructure opportunity and outline a structured three-step roadmap as if addressing a policy symposium.`,
      },
      {
        questioner: 'Panelist Â· Interdisciplinary Application',
        question: `${followUpCue}how can skills from ${stream} and ${hobby} help young leaders solve real community problems effectively?`,
      },
      {
        questioner: 'Panelist Â· Counter-Perspective',
        question: `A critic on stage argues that technology-led solutions often leave rural or non-technical citizens behind. How do you address that concern constructively while defending balanced innovation?`,
      },
      {
        questioner: 'Seminar Moderator Â· Closing Takeaway',
        question: `Imagine the moderator signals that you have 45 seconds left on stage. Deliver a memorable closing statement summarizing your vision for responsible leadership.`,
      },
    ];
    return stage2Prompts[Math.max(0, Math.min(stage2Prompts.length - 1, turnNumber - 1))];
  }

  const boardPrompts: Array<{ questioner: string; question: string }> = [
    {
      questioner: 'Chairperson',
      question: `Welcome, ${name}. Looking at your background in ${state}, identify one structural governance bottleneck your district still faces and how an IAS officer can coordinate state and local institutions to improve outcomes.`,
    },
    {
      questioner: 'Board Member 1 (Ethics & Situational Judgment)',
      question: `${followUpCue}suppose an influential local representative pressures you as District Collector to alter beneficiary priority lists during flood relief. Walk us through your constitutional duty, communication tone, and documented action.`,
    },
    {
      questioner: 'Board Member 2 (Academic & Optional Domain)',
      question: `How can analytical tools from ${stream} and ${optional} strengthen evidence-based public policy delivery without losing citizen empathy at the grassroots?`,
    },
    {
      questioner: 'Board Member 3 (Hobbies & Leadership)',
      question: `Your DAF highlights ${hobby}. Share one disciplined habit from it that directly prepares you to handle sustained multi-stakeholder pressure in civil administration.`,
    },
    {
      questioner: 'Board Member 4 (Current Affairs & Federalism)',
      question: `In balancing rapid digital public infrastructure expansion with rural last-mile inclusion, how should district administrations safeguard citizens who face digital exclusion?`,
    },
    {
      questioner: 'Board Member 5 (Fiscal & Institutional Accountability)',
      question: `As District Magistrate, if a flagship welfare scheme shows 95% fund utilization on paper but weak ground outcomes in social audits, what concrete administrative corrective steps will you take within 30 days?`,
    },
    {
      questioner: 'Chairperson (Final Cross-Examination)',
      question: `Finally, ${name}, if your proposed administrative reforms face resistance from both lower bureaucracy and local interest groups simultaneously, how will you sustain momentum without exceeding statutory bounds?`,
    },
  ];

  return boardPrompts[Math.max(0, Math.min(boardPrompts.length - 1, turnNumber - 1))];
}

function buildOfflineStageAssessment(
  stage: PracticeStageId,
  answerText: string,
  question: string,
  profile: DafProfile,
): BoardAssessment {
  const clean = answerText.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const lower = clean.toLowerCase();
  const name = profile.aspirantName.trim() || 'Candidate';
  const state = normalizeStateName(profile.homeState) || 'my home state';
  const stream = profile.graduationStream.trim() || 'my academic field';

  const hasStructureCue = /\b(first|second|third|step|point|three|finally|conclusion|summary|one|two)\b/.test(
    lower,
  );
  const hasConstitutionalCue = /\b(constitution|law|rule|neutral|impartial|transparent|citizen|article|equity|accountability|audit|sop|inclusive|ethics)\b/.test(
    lower,
  );

  const clarity = Math.min(9, Math.max(5, Math.round(5 + Math.min(words / 22, 2.5) + (hasStructureCue ? 1.5 : 0))));
  const constitutionalNeutrality = Math.min(
    9,
    Math.max(5, Math.round(5.5 + (hasConstitutionalCue ? 2.5 : 1) + Math.min(words / 45, 1))),
  );
  const administrativeTemperament = Math.min(
    9,
    Math.max(5, Math.round(5 + (hasStructureCue ? 2 : 0.8) + (words >= 25 ? 1.2 : 0))),
  );
  const dafPolicyDepth = Math.min(9, Math.max(5, Math.round(5 + Math.min(words / 28, 3))));
  const composure = Math.min(9, Math.max(5, Math.round(5.5 + (hasStructureCue ? 2 : 1.2))));

  const strengths = hasStructureCue
    ? 'Clear, organized flow with good listener readability and calm pacing.'
    : 'Direct and earnest delivery that stays focused on the core question.';

  const corrections =
    words < 25
      ? 'Your response ended too quickly for a stage or board setting. Use the 3-Part Formula: (1) Confident opening principle, (2) Two concrete supporting points or actions, and (3) A crisp closing takeaway.'
      : !hasStructureCue
        ? 'Signpost your points aloud ("Firstâ€¦ Secondâ€¦ Finallyâ€¦") so listeners on stage or on a board immediately follow your structure without losing attention.'
        : 'Anchor your example with one concrete metric, real-world institution, or statutory mechanism to make your speaking sound authoritative.';

  let modelAnswer = '';
  if (stage === 'stage_1') {
    modelAnswer = `"Good morning everyone. I am ${name} from ${state}, currently pursuing ${stream}. My core interest lies in combining technical problem-solving with public impact. Whenever I present or work in a team, I focus on three habits: breaking complex ideas into simple steps, listening actively to every viewpoint, and staying composed under pressure. Thank you."`;
  } else if (stage === 'stage_2') {
    modelAnswer = `"Thank you for that perspective. While digital innovation accelerates service delivery, true progress requires last-mile inclusion. I approach this through three pillars: first, designing offline-assisted access points for rural citizens; second, training local youth fellows for hands-on support; and third, measuring success by citizen adoption rather than portal numbers alone."`;
  } else {
    const isFloodQuestion = /flood|beneficiary|representative/i.test(question);
    modelAnswer = isFloodQuestion
      ? `"Sir/Madam, in disaster relief, impartiality and speed are both constitutional obligations. First, I would politely explain to the representative that relief allocation is governed strictly by notified SDRF/NDMA vulnerability criteria and verified panchayat lists. Second, I would place any recommended names into a transparent 24-hour field verification queue with written documentation. Third, I would publish the verified list publicly so genuine distress is addressed without compromising neutrality."`
      : `"Sir/Madam, drawing from ${state}, sustainable governance requires aligning institutional coordination with measurable last-mile delivery. First, I would diagnose the bottleneck through block-level outcome data. Second, I would convene an inter-departmental convergence review with clear weekly timelines. Finally, I would institute a citizen social-audit feedback loop so policy intent translates into visible equity."`;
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

export function InterviewBoardSimulator({ unlocked }: { unlocked: boolean }) {
  const [previewFinalMode, setPreviewFinalMode] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<PracticeStageId>('stage_1');
  const [interviewMode, setInterviewMode] = useState<InterviewMode>('live_av');
  const [profile, setProfile] = useState<DafProfile>({
    aspirantName: '',
    homeState: '',
    graduationStream: '',
    optionalSubject: '',
    hobbies: '',
  });

  const [started, setStarted] = useState(false);
  const [question, setQuestion] = useState('');
  const [questioner, setQuestioner] = useState('Stage Mentor');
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

  const finalBoardUnlocked = unlocked || previewFinalMode;

  const activeStage = useMemo(
    () => PRACTICE_STAGES.find((s) => s.id === selectedStageId) ?? PRACTICE_STAGES[0],
    [selectedStageId],
  );

  const videoRef = useRef<HTMLVideoElement | null> (null);
  const mediaStreamRef = useRef<MediaStream | null> (null);
  const audioContextRef = useRef<AudioContext | null> (null);
  const animFrameRef = useRef<number | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const autoSendTimerRef = useRef<number | null>(null);
  const latestAnswerRef = useRef('');
  const latestQuestionRef = useRef('');
  const latestQuestionerRef = useRef('Stage Mentor');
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
    if (!started || (!question && turns.length >= activeStage.turnsCount)) return;
    const id = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
      setTurnSeconds((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, question, turns.length, activeStage.turnsCount]);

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
    const totalTurns = activeStage.turnsCount;
    const completedTurnCount = turns.length + (answeredTurn ? 1 : 0);
    const nextTurnNumber = answeredTurn ? completedTurnCount + 1 : 1;
    const normalizedProfile: DafProfile = {
      ...profile,
      homeState: normalizeStateName(profile.homeState),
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

      const prompt = `${activeStage.personaInstruction}
Current Tier: ${activeStage.badge} â€” ${activeStage.title} (${totalTurns} total turns).
Student Profile: ${JSON.stringify(normalizedProfile)}
Session history: ${JSON.stringify(transcript)}
Turn to ask next: ${nextTurnNumber} of ${totalTurns}.
Rules:
1. Ask exactly one clear, spoken-friendly prompt at a time tailored to ${activeStage.title}.
2. From turn 2 onward, reference a specific point from the student's previous answer so the interaction feels like a real live boardroom.
3. ${answeredTurn ? `Evaluate this latest student response thoroughly and constructively: "${answeredTurn.answer}"` : 'Start the session and ask turn 1.'}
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
    "strengths": "1-2 encouraging sentences on what worked well",
    "corrections": "specific delivery, structure, or content improvements to make the student's answer stronger",
    "modelAnswer": "a polished 45-75 second stage-ready model response showing exact phrasing to use",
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
        setQuestioner(payload.questioner || 'Board Mentor');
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
        const offlineAssessment = buildOfflineStageAssessment(
          selectedStageId,
          answeredTurn.answer,
          answeredTurn.question,
          normalizedProfile,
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
        const nextPrompt = buildOfflineStageQuestion(
          selectedStageId,
          nextTurnNumber,
          normalizedProfile,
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
    if (activeStage.requiresAllLevels && !finalBoardUnlocked) return;

    setProfile((prev) => ({ ...prev, homeState: normalizeStateName(prev.homeState) }));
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
  const isOfficialFinalBoard = selectedStageId === 'stage_4_final';
  const nextStageAfterCurrent =
    selectedStageId === 'stage_1'
      ? PRACTICE_STAGES[1]
      : selectedStageId === 'stage_2'
        ? PRACTICE_STAGES[2]
        : selectedStageId === 'stage_3' && finalBoardUnlocked
          ? PRACTICE_STAGES[3]
          : null;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#B45309] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              Stage Speaking &amp; UPSC Personality Test Arena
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
            3 Practice Confidence Stages + Official Real Final Board
          </h1>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Stages 1â€“3 are open to every student from Level 1 to build classroom lecture, debate, and stage confidence.
            Completing all 730 Levels unlocks the Official 7-Turn Dholpur House Final Real Interview.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono-code text-[10px] font-extrabold uppercase ${finalBoardUnlocked
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
            : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
            }`}
        >
          {finalBoardUnlocked ? (
            <>
              <Crown className="h-3.5 w-3.5" /> All 4 Stages Unlocked
            </>
          ) : (
            <>
              <Award className="h-3.5 w-3.5" /> Stages 1â€“3 Open Â· Final Board at Level 730
            </>
          )}
        </span>
      </header>

      {!unlocked && (
        <label className="flex items-center justify-between gap-3 border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="inline-flex items-center gap-2 font-semibold">
            <LockKeyhole className="h-3.5 w-3.5" />
            Stages 1â€“3 are open to all students. Enable Admin/Testing Preview to unlock the Level-730 Official Final Board early:
          </span>
          <input
            type="checkbox"
            checked={previewFinalMode}
            onChange={(event) => setPreviewFinalMode(event.target.checked)}
            className="h-4 w-4 accent-[#B45309]"
          />
        </label>
      )}

      {!started ? (
        /* PRE-INTERVIEW 4-TIER SELECTOR & LOBBY */
        <form
          onSubmit={startInterview}
          className="space-y-5 border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-700 dark:bg-slate-900"
        >
          {/* 3 Practice Confidence Stages + 1 Final Real Interview */}
          <div className="space-y-2.5">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              Step 1 Â· Select Practice Confidence Stage or Official Final Real Board
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
              {PRACTICE_STAGES.map((stage, index) => {
                const isSelected = stage.id === selectedStageId;
                const isLocked = stage.requiresAllLevels && !finalBoardUnlocked;
                const StageIcon =
                  index === 0
                    ? Presentation
                    : index === 1
                      ? GraduationCap
                      : index === 2
                        ? Landmark
                        : Crown;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => setSelectedStageId(stage.id)}
                    className={`flex flex-col justify-between rounded-lg border p-3.5 text-left transition ${isLocked
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-65 dark:border-slate-800 dark:bg-slate-950/60'
                      : isSelected
                        ? 'border-[#B45309] bg-amber-50/70 ring-2 ring-[#B45309]/25 dark:border-amber-500 dark:bg-amber-950/30'
                        : 'border-slate-200 bg-[#FAF9F6] hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950'
                      }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase ${isLocked
                            ? 'bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                            : isSelected
                              ? 'bg-[#B45309] text-white'
                              : stage.requiresAllLevels
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                        >
                          {stage.badge}
                        </span>
                        {isLocked ? (
                          <LockKeyhole className="h-4 w-4 text-slate-400" />
                        ) : (
                          <StageIcon className={`h-4 w-4 ${isSelected ? "text-[#B45309] dark:text-amber-300" : "text-slate-400"}`} />
                        )}
                      </div>
                      <h2 className="mt-2 text-sm font-extrabold text-[#0F172A] dark:text-white">
                        {stage.title}
                      </h2>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {stage.subtitle}
                      </p>
                    </div>
                    <p className="mt-3 border-t border-slate-200 pt-2 font-mono-code text-[9px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      {isLocked
                        ? 'Complete Level 730 (All Levels) to unlock your Official Final Real Board'
                        : `Focus: ${stage.focusAreas}`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode Toggle + Profile */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-[#B45309]" />
              <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                Step 2 Â· Student Speaker &amp; DAF Profile
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInterviewMode('live_av')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition ${interviewMode === 'live_av'
                  ? 'border-[#B45309] bg-[#B45309] text-white'
                  : 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
              >
                <Mic className="h-3.5 w-3.5" /> Live Voice + Camera
              </button>
              <button
                type="button"
                onClick={() => setInterviewMode('text_only')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition ${interviewMode === 'text_only'
                  ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-amber-500 dark:bg-amber-600'
                  : 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
              >
                <MessageSquareText className="h-3.5 w-3.5" /> Text Mode
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {([
              ['aspirantName', 'Student / Aspirant Name', 'e.g., NS Sohel Mahiniyaz'],
              ['homeState', 'Home State / City', 'e.g., Andhra Pradesh'],
              ['graduationStream', 'Branch / Graduation Stream', 'e.g., B.Tech CSE (AI & Data Engineering)'],
              ['optionalSubject', 'Core Subject / Optional', 'e.g., Artificial Intelligence / PSIR'],
              ['hobbies', 'Hobbies, Clubs & Stage Interests', 'e.g., Public Speaking, Guitar, Hackathons'],
            ] as const).map(([field, label, placeholder]) => (
              <label
                key={field}
                className={`text-xs font-bold text-slate-700 dark:text-slate-200 ${field === 'hobbies' ? 'sm:col-span-2' : ''
                  }`}
              >
                {label}
                <input
                  type="text"
                  required
                  placeholder={placeholder}
                  value={profile[field]}
                  onChange={(event) =>
                    setProfile((previous) => ({ ...previous, [field]: event.target.value }))
                  }
                  className="mt-1.5 min-h-10 w-full rounded-md border border-slate-300 bg-[#FAF9F6] px-3 text-sm font-normal text-[#0F172A] outline-none focus:border-[#B45309] focus:ring-2 focus:ring-[#B45309]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-[#FAF9F6] p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
            <span>
              Selected: <strong className="text-[#0F172A] dark:text-white">{activeStage.title}</strong> ({activeStage.turnsCount} interactive turns).
            </span>
            <button
              type="submit"
              disabled={busy || (activeStage.requiresAllLevels && !finalBoardUnlocked)}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#0F172A] px-5 text-xs font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50 dark:bg-[#B45309]"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Video className="h-4 w-4 text-amber-300" />
              )}{' '}
              {isOfficialFinalBoard ? 'Enter Official Final Real Board' : `Start ${activeStage.badge.split('Â·')[0].trim()} Session`}
            </button>
          </div>
        </form>
      ) : isCompleted && finalReport ? (
        /* POST-INTERVIEW FEEDBACK & ANSWER CORRECTION DOSSIER */
        <section className="space-y-5 border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
            <div>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {activeStage.badge} Â· {activeStage.title} Complete
              </p>
              <h2 className="font-editorial mt-1 text-xl font-bold text-[#0F172A] dark:text-white">
                {isOfficialFinalBoard
                  ? 'Official Dholpur House Final Merit Dossier & Board Certification'
                  : 'Stage Confidence Scorecard & Answer Improvements'}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  speakText(
                    isOfficialFinalBoard
                      ? `Congratulations ${profile.aspirantName || 'Candidate'}. You have completed the Official Final UPSC Board simulation with an estimated score of ${finalReport.upscScore275} out of 275. Review the turn-by-turn board remarks and perfected answers below.`
                      : `You completed ${activeStage.title} with a stage confidence score of ${finalReport.confidencePercent} percent. Review the turn-by-turn corrections and model answers below to sharpen your next stage speech or interview.`,
                  )
                }
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#B45309]" /> Speak Summary
              </button>
              {nextStageAfterCurrent && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStageId(nextStageAfterCurrent.id);
                    resetBoardroom();
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Advance to {nextStageAfterCurrent.title}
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

          {isOfficialFinalBoard && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-emerald-500/60 bg-gradient-to-r from-emerald-950 via-slate-900 to-amber-950 p-4 text-white">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-8 w-8 shrink-0 text-amber-300" />
                <div>
                  <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                    BharatIAS OpenDesk Â· 730-Level Graduation Credential
                  </p>
                  <p className="font-editorial text-base font-bold">
                    Official Final Real Interview Completed â€” {profile.aspirantName || 'Civil Services Aspirant'}
                  </p>
                  <p className="text-xs text-slate-300">
                    7-Turn Dholpur House Board Simulation Â· State: {profile.homeState || 'India'} Â· Optional: {profile.optionalSubject || 'General Studies'}
                  </p>
                </div>
              </div>
              <span className="rounded border border-amber-400/50 bg-amber-500/20 px-3 py-1 font-mono-code text-xs font-extrabold text-amber-200">
                FINAL BOARD VERIFIED
              </span>
            </div>
          )}

          {/* Score & Telemetry Overview */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="flex flex-col justify-between rounded-lg border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30">
              <p className="font-mono-code text-[10px] font-bold uppercase text-[#B45309] dark:text-amber-300">
                {selectedStageId === 'stage_3' || isOfficialFinalBoard
                  ? 'Estimated UPSC Board Marks'
                  : 'Stage & Speaking Readiness'}
              </p>
              <div className="my-2 flex items-baseline gap-2">
                <span className="font-editorial text-4xl font-extrabold text-[#0F172A] dark:text-white">
                  {selectedStageId === 'stage_3' || isOfficialFinalBoard
                    ? finalReport.upscScore275
                    : `${finalReport.confidencePercent}%`}
                </span>
                <span className="font-mono-code text-sm font-bold text-slate-500 dark:text-slate-400">
                  {selectedStageId === 'stage_3' || isOfficialFinalBoard ? '/ 275' : 'Confidence Index'}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {finalReport.confidencePercent >= 78
                  ? 'Stage & Board-Ready Delivery: Strong structure, calm composure, and clear articulation.'
                  : finalReport.confidencePercent >= 60
                    ? 'Growing Confidence: Good clarity; use 3-point signposting to command the room.'
                    : 'Foundation Builder: Practice speaking in 3 short, structured points without rushing.'}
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
                ['Subject & Topic Depth', finalReport.avgDepth],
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
                Ideal stage &amp; interview pace is 115â€“145 WPM with minimal filler words (&ldquo;um&rdquo;, &ldquo;basically&rdquo;, &ldquo;like&rdquo;).
              </p>
            </div>
          </div>

          {/* Turn-by-turn diagnosis & perfected model rewrites */}
          <div className="space-y-4">
            <h3 className="font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              Turn-by-Turn Coaching &amp; Stage-Ready Model Answers
            </h3>
            {turns.map((turn, idx) => (
              <article
                key={`${idx}-${turn.question}`}
                className="space-y-3 rounded-lg border border-slate-200 bg-[#FAF9F6] p-4 dark:border-slate-700 dark:bg-slate-950"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                  <p className="font-mono-code text-[10px] font-extrabold uppercase text-[#B45309] dark:text-amber-300">
                    Turn {idx + 1} Â· {turn.questioner}
                  </p>
                  <div className="flex flex-wrap gap-2 font-mono-code text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    <span>Clarity {turn.assessment.clarity}/10</span>
                    <span>Â· Balance {turn.assessment.constitutionalNeutrality}/10</span>
                    <span>Â· Poise {turn.assessment.administrativeTemperament}/10</span>
                  </div>
                </div>

                <p className="text-xs font-bold text-[#0F172A] dark:text-white">{turn.question}</p>

                <div className="rounded border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500">
                    Your Response ({turn.telemetry.wordCount} words Â· {turn.telemetry.wpm} WPM)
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
                        Perfected Stage &amp; Board Model Response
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
        /* ACTIVE LIVE TECH-STYLE SPLIT-SCREEN BOARDROOM */
        <section className="overflow-hidden rounded-xl border border-slate-300 bg-slate-950 text-white shadow-lg dark:border-slate-700">
          {/* Top Call Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-bold text-emerald-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                {isOfficialFinalBoard ? 'OFFICIAL FINAL BOARD' : activeStage.badge.toUpperCase()}
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono-code text-[10px] font-bold text-amber-300">
                Turn {turns.length + 1} of {activeStage.turnsCount}
              </span>
              {profile.homeState && (
                <span className="hidden rounded bg-slate-800 px-2 py-0.5 font-mono-code text-[10px] text-slate-300 sm:inline">
                  {profile.homeState} Â· {profile.optionalSubject || 'General'}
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
                    {isOfficialFinalBoard
                      ? 'FINAL'
                      : selectedStageId === 'stage_3'
                        ? 'UPSC'
                        : selectedStageId === 'stage_2'
                          ? 'PANEL'
                          : 'STAGE'}
                  </span>
                  {aiSpeaking && (
                    <span className="absolute -bottom-2 rounded-full bg-amber-500 px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase text-slate-950">
                      Speakingâ€¦
                    </span>
                  )}
                </div>
                <p className="mt-3 font-mono-code text-[10px] uppercase tracking-wider text-slate-400">
                  {activeStage.title} Â· Turn {turns.length + 1}/{activeStage.turnsCount}
                </p>
              </div>

              {/* Live Question Caption Box */}
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-3.5">
                {busy ? (
                  <div className="flex items-center gap-2 text-xs text-amber-300">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    <span>Panelist is reviewing your delivery &amp; framing the next questionâ€¦</span>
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
                  Speaker Â· {profile.aspirantName || 'Student'}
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
                      <span>Camera off Â· Voice &amp; transcript active</span>
                    </div>
                  )}

                  {/* Live Mic Level Pill */}
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between rounded bg-slate-950/85 px-2.5 py-1 text-[10px]">
                    <span className="font-mono-code font-bold text-slate-300">
                      {isListening ? 'MIC LIVE Â· SPEAK NOW' : 'MIC STANDBY'}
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
                      ? 'Listening to your voiceâ€¦ speak clearly as you would on stage or before the board.'
                      : 'Click "Speak Answer" to answer with your voice, or type your response hereâ€¦'
                  }
                  className="w-full resize-y rounded-md border border-slate-700 bg-slate-950 p-2.5 text-xs leading-relaxed text-slate-100 outline-none focus:border-amber-400"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => (isListening ? stopListening() : startListening())}
                        disabled={busy}
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition ${isListening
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
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] text-slate-300">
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
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-[#B45309] px-4 text-xs font-bold text-white hover:bg-amber-600 disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {turns.length === activeStage.turnsCount - 1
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
