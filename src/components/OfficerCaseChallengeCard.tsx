import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  Maximize2,
  Minimize2,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import type { CaseDifficulty, OfficerCaseStudy } from '../data/levelCaseStudies';
import { generateGeminiText } from '../services/geminiFreeTier';
import { WeeklySubjectCategory } from '../types/curriculum';
import { recordStudyActivity } from '../utils/studyStreak';

export interface OfficerCaseEvaluation {
  strengths: string[];
  risks: string[];
  betterAlternative: string;
  sourceLabel: string;
}

export interface PersistedOfficerCaseRecord {
  solved: boolean;
  selectedOptionId?: 'A' | 'B' | 'C' | 'D' | null;
  writtenResponse?: string;
  aiEvaluation?: OfficerCaseEvaluation | null;
  solvedAt?: string;
}

export interface OfficerCaseChallengeCardProps {
  levelNumber: number;
  primarySubject?: WeeklySubjectCategory;
  gsPaper?: string;
  topicFocus?: string;
  uid?: string | null;
  aspirantRollId: string;
}

const DIFFICULTY_BADGE_CLASSES: Record<CaseDifficulty, string> = {
  Easy: 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300',
  Moderate: 'border-sky-400/50 bg-sky-950/50 text-sky-300',
  Challenging: 'border-indigo-400/50 bg-indigo-950/50 text-indigo-300',
  Hard: 'border-rose-500/50 bg-rose-950/50 text-rose-300',
};

function getStorageKey(uid: string | null | undefined, aspirantRollId: string): string {
  const scope = uid?.trim() || aspirantRollId?.trim() || 'local';
  return `bharatias_officer_cases_v1_${scope}`;
}

function loadSavedRecords(storageKey: string): Record<number, PersistedOfficerCaseRecord> {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as Record<number, PersistedOfficerCaseRecord>) : {};
  } catch {
    return {};
  }
}

function buildOfflineOfficerEvaluation(
  response: string,
  study: OfficerCaseStudy,
): OfficerCaseEvaluation {
  const words = response.trim().split(/\s+/).filter(Boolean).length;
  const mentionsLegal =
    /\b(article|art\.|act|section|bnss|bns|protocol|sop|committee|audit|transparency|safe|order)\b/i.test(
      response,
    );
  const mentionsStakeholder =
    /\b(citizen|villager|patient|worker|student|farmer|public|police|sdm|team|dialogue|emergency)\b/i.test(
      response,
    );

  return {
    strengths: [
      words >= 20
        ? 'Presented a structured action outline rather than a one-line reaction.'
        : 'Attempted direct field reasoning under administrative time constraints.',
      mentionsStakeholder
        ? 'Identified concrete ground stakeholders affected by the crisis.'
        : `Addressed the core field dilemma faced by the ${study.officerRole}.`,
    ],
    risks: [
      mentionsLegal
        ? 'Verify exact statutory notice, panchnama, or proportionality safeguards so actions survive judicial review.'
        : `Missing explicit constitutional/statutory anchor (${study.modelDebrief.constitutionalLegalBasis.split(',')[0]}).`,
      'Ensure uninterrupted public safety/essential services while taking enforcement action.',
    ],
    betterAlternative: study.modelDebrief.bestActionSummary,
    sourceLabel: 'Offline Officer Rubric (Instant Feedback)',
  };
}

function parseAiEvaluationJson(
  rawText: string,
  study: OfficerCaseStudy,
): OfficerCaseEvaluation {
  const withoutFences = rawText
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  const start = withoutFences.indexOf('{');
  const end = withoutFences.lastIndexOf('}');
  const cleaned =
    start !== -1 && end > start ? withoutFences.slice(start, end + 1) : withoutFences;
  const parsed = JSON.parse(cleaned) as Partial<{
    strengths: string[];
    risks: string[];
    betterAlternative: string;
  }>;

  const strengths =
    Array.isArray(parsed.strengths) && parsed.strengths.length > 0
      ? parsed.strengths.slice(0, 3).map((s) => String(s))
      : ['Addressed immediate administrative urgency cleanly.'];
  const risks =
    Array.isArray(parsed.risks) && parsed.risks.length > 0
      ? parsed.risks.slice(0, 3).map((r) => String(r))
      : ['Double-check statutory notice and public safety safeguards.'];
  const betterAlternative =
    typeof parsed.betterAlternative === 'string' && parsed.betterAlternative.trim().length > 12
      ? parsed.betterAlternative.trim()
      : study.modelDebrief.bestActionSummary;

  return {
    strengths,
    risks,
    betterAlternative,
    sourceLabel: 'AI Senior Cadre Mentor (/api/gemini)',
  };
}

export function OfficerCaseChallengeCard({
  levelNumber,
  primarySubject,
  gsPaper,
  topicFocus,
  uid = null,
  aspirantRollId,
}: OfficerCaseChallengeCardProps) {
  const partnerActive = useSpecialPartnerMode();
  const storageKey = getStorageKey(uid, aspirantRollId);
  const [isOpen, setIsOpen] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [caseStudy, setCaseStudy] = useState<OfficerCaseStudy | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [recordsMap, setRecordsMap] = useState<Record<number, PersistedOfficerCaseRecord>>(() =>
    loadSavedRecords(storageKey),
  );
  const [writtenDraft, setWrittenDraft] = useState('');
  const [evaluatingAi, setEvaluatingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setRecordsMap(loadSavedRecords(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const existing = loadSavedRecords(storageKey)[levelNumber];
    setWrittenDraft(existing?.writtenResponse ?? '');
    setAiError(null);
    setShowSolution(Boolean(existing?.selectedOptionId));
  }, [levelNumber, storageKey]);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    import('../data/levelCaseStudies')
      .then((mod) => {
        if (!cancelled) {
          setCaseStudy(
            mod.getCaseStudyForLevel(levelNumber, {
              primarySubject,
              gsPaper,
              topicFocus,
            }),
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCaseStudy(null);
          setLoadError('Could not load this level’s administrative case scenario. Please retry.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [levelNumber, primarySubject, gsPaper, topicFocus, reloadNonce]);

  useEffect(() => {
    if (!isFullScreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullScreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullScreen]);

  const currentRecord = recordsMap[levelNumber];
  const isSolved = Boolean(currentRecord?.solved);
  const selectedOptionId = currentRecord?.selectedOptionId ?? null;
  const selectedOption = caseStudy?.options.find((o) => o.id === selectedOptionId) ?? null;
  const solutionVisible = showSolution || Boolean(selectedOption);

  const persistLevelRecord = (patch: Partial<PersistedOfficerCaseRecord>) => {
    setRecordsMap((prev) => {
      const nextForLevel: PersistedOfficerCaseRecord = {
        solved: prev[levelNumber]?.solved ?? false,
        selectedOptionId: prev[levelNumber]?.selectedOptionId ?? null,
        writtenResponse: prev[levelNumber]?.writtenResponse ?? writtenDraft,
        aiEvaluation: prev[levelNumber]?.aiEvaluation ?? null,
        solvedAt: prev[levelNumber]?.solvedAt,
        ...patch,
      };
      const updated = { ...prev, [levelNumber]: nextForLevel };
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        // ignore quota errors
      }
      return updated;
    });
  };

  const handleSelectOption = (optionId: 'A' | 'B' | 'C' | 'D') => {
    persistLevelRecord({
      solved: true,
      selectedOptionId: optionId,
      solvedAt: new Date().toISOString(),
    });
    recordStudyActivity(uid || aspirantRollId, 'case');
    setShowSolution(true);
  };

  const handleEvaluateWrittenResponse = async () => {
    if (!caseStudy || writtenDraft.trim().length < 15) return;
    setEvaluatingAi(true);
    setAiError(null);

    const prompt = [
      'You are an experienced IAS / IPS Cadre Board Mentor evaluating a UPSC aspirant’s short administrative response.',
      `Level Tier: ${caseStudy.difficulty} (${caseStudy.difficultyTier})`,
      `Officer Role: ${caseStudy.officerRole} (${caseStudy.cadreBadge})`,
      `Scenario: ${caseStudy.scenario}`,
      `Core Dilemma: ${caseStudy.coreDilemma.tensionLabel} — ${caseStudy.coreDilemma.explanation}`,
      `Legal Basis Benchmark: ${caseStudy.modelDebrief.constitutionalLegalBasis}`,
      `Aspirant Response: """${writtenDraft.trim()}"""`,
      'Return strictly valid JSON with keys: {"strengths": [string, string], "risks": [string, string], "betterAlternative": string}.',
      'Keep each point crisp (max 25 words), balanced, and rooted in Indian law & practical civil service ethics.',
    ].join('\n');

    try {
      const res = await generateGeminiText(prompt, { jsonResponse: true });
      const evaluation = parseAiEvaluationJson(res.text, caseStudy);
      persistLevelRecord({
        solved: true,
        writtenResponse: writtenDraft.trim(),
        aiEvaluation: evaluation,
        solvedAt: new Date().toISOString(),
      });
      recordStudyActivity(uid || aspirantRollId, 'case');
    } catch {
      const offlineEval = buildOfflineOfficerEvaluation(writtenDraft, caseStudy);
      setAiError('Live AI proxy unavailable right now — generated deterministic officer rubric review.');
      persistLevelRecord({
        solved: true,
        writtenResponse: writtenDraft.trim(),
        aiEvaluation: offlineEval,
        solvedAt: new Date().toISOString(),
      });
      recordStudyActivity(uid || aspirantRollId, 'case');
    } finally {
      setEvaluatingAi(false);
    }
  };

  const renderInteractiveCaseBody = () => {
    if (loadError) {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <p className="flex items-center gap-2 text-sm text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#C9A962]" />
            <span>{loadError}</span>
          </p>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="btn-luxury rounded-xl border border-[#C9A962] bg-[#141720] px-3.5 py-2 text-xs font-bold text-[#C9A962] hover:bg-[#C9A962] hover:text-[#090A0E]"
          >
            Retry Loading Case
          </button>
        </div>
      );
    }

    if (!caseStudy) {
      return partnerActive ? (
        <div className="py-6">
          <PartnerHeartbeatLoader
            compact
            label={`Preparing Level ${levelNumber} scenario for you…`}
            className="text-sm text-rose-200"
          />
        </div>
      ) : (
        <div className="flex items-center gap-2.5 py-6 text-sm text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-[#C9A962]" />
          <span>Preparing Level {levelNumber} real-world officer scenario…</span>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        {/* Scenario & Concrete Ground Briefing Facts */}
        <div className="rounded-xl border border-[#23262E] bg-[#101219] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#C9A962]">
              {caseStudy.caseCode} · Ground Briefing ({caseStudy.difficultyTier})
            </p>
            <span className="font-mono-code text-[10px] text-slate-400">
              {caseStudy.topicAlignmentNote}
            </span>
          </div>
          <p className="mt-1 font-mono-code text-[11px] text-slate-400">
            {caseStudy.tierComplexityBrief}
          </p>

          <p className="font-editorial mt-3 text-[15px] leading-[1.75] text-[#F5F2EB] sm:text-base">
            {caseStudy.scenario}
          </p>

          {/* Ground Briefing 4-Metric Strip */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-[#23262E] bg-[#090A0E] p-3">
              <p className="font-mono-code flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-300">
                <Clock className="h-3 w-3 shrink-0" />
                <span>Time Pressure</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {caseStudy.groundFacts.timePressure}
              </p>
            </div>
            <div className="rounded-lg border border-[#23262E] bg-[#090A0E] p-3">
              <p className="font-mono-code flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Wallet className="h-3 w-3 shrink-0" />
                <span>Resources / Budget</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {caseStudy.groundFacts.resourceBudget}
              </p>
            </div>
            <div className="rounded-lg border border-[#23262E] bg-[#090A0E] p-3">
              <p className="font-mono-code flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <Users className="h-3 w-3 shrink-0" />
                <span>Affected Population</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {caseStudy.groundFacts.affectedPopulation}
              </p>
            </div>
            <div className="rounded-lg border border-[#23262E] bg-[#090A0E] p-3">
              <p className="font-mono-code flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Scale className="h-3 w-3 shrink-0" />
                <span>Legal / Admin Trigger</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {caseStudy.groundFacts.legalTrigger}
              </p>
            </div>
          </div>

          {/* Core Ethical Dilemma Banner */}
          <div className="mt-4 rounded-xl border border-l-4 border-[#C9A962]/50 border-l-[#C9A962] bg-[#090A0E] px-4 py-3">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#C9A962]">
              Core Ethical Dilemma · {caseStudy.coreDilemma.tensionLabel}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#F5F2EB]">
              {caseStudy.coreDilemma.explanation}
            </p>
          </div>

          {/* Stakeholders & Conflicting Pressures */}
          <div className="mt-4 border-t border-[#23262E] pt-3">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Stakeholders &amp; Conflicting Pressures (4 Actors)
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {caseStudy.stakeholderPressures.map((sp, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-[#23262E] bg-[#090A0E] p-3 text-xs leading-relaxed"
                >
                  <p className="font-bold text-[#C9A962]">{sp.stakeholder}</p>
                  <p className="mt-1 text-slate-200">
                    <strong className="text-white">Demand: </strong>
                    {sp.demand}
                  </p>
                  <p className="mt-1 text-rose-300/90">
                    <strong>If Ignored: </strong>
                    {sp.riskIfIgnored}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 1. Interactive Decision Options + Dedicated Show Solution Control */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#C9A962]">
              Step 1 · Select Your Administrative Course of Action
            </p>

            <button
              type="button"
              onClick={() => setShowSolution((prev) => !prev)}
              className="btn-luxury btn-gold-sweep inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C9A962] bg-[#141720] px-3.5 py-1.5 text-xs font-extrabold text-[#C9A962] hover:bg-[#C9A962] hover:text-[#090A0E]"
            >
              {solutionVisible ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide Solution</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show Solution</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-2.5 space-y-2">
            {caseStudy.options.map((opt) => {
              const isPicked = selectedOptionId === opt.id;
              const reveal = Boolean(selectedOptionId) || showSolution;

              let optionClasses =
                'border-[#23262E] bg-[#101219] text-slate-200 hover:border-[#C9A962]/70';
              if (reveal) {
                if (opt.isBest) {
                  optionClasses =
                    'border-emerald-500/80 bg-emerald-950/35 text-emerald-100';
                } else if (isPicked) {
                  optionClasses =
                    'border-rose-500/80 bg-rose-950/35 text-rose-100';
                } else {
                  optionClasses = 'border-[#23262E] bg-[#090A0E] text-slate-400 opacity-80';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt.id)}
                  className={`flex min-h-[48px] w-full flex-col gap-1.5 rounded-xl border px-4 py-3 text-left transition ${optionClasses}`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <span className="text-sm leading-relaxed">
                      <strong className="font-mono-code mr-2 text-[#C9A962]">
                        {opt.id}.
                      </strong>
                      {opt.label}
                    </span>
                    {reveal && (opt.isBest || isPicked || showSolution) && (
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${
                          opt.isBest
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {opt.outcomeTag}
                      </span>
                    )}
                  </div>
                  {reveal && (opt.isBest || isPicked || showSolution) && (
                    <p className="border-t border-white/10 pt-1.5 text-xs leading-relaxed text-slate-200">
                      {opt.feedback}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Full Solution & Step-by-Step "How to Solve This Case" Breakdown */}
        {solutionVisible && (
          <div className="anim-fade-up space-y-4 rounded-xl border border-[#C9A962]/65 bg-[#141720] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C9A962]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Officer Solution &amp; Reasoning Guide</span>
              </p>
              <span className="rounded-full border border-[#C9A962]/40 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-[#C9A962]">
                {caseStudy.modelDebrief.examEthicsPrinciple}
              </span>
            </div>

            {/* Step-by-Step Walkthrough */}
            <div>
              <p className="font-mono-code flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Compass className="h-3.5 w-3.5 shrink-0" />
                <span>How to Solve This Case (5-Step Officer Method)</span>
              </p>
              <ol className="mt-2.5 space-y-2">
                {caseStudy.howToSolve.map((step) => (
                  <li
                    key={step.stepNumber}
                    className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#090A0E] p-3 text-xs leading-relaxed sm:text-sm"
                  >
                    <span className="font-mono-code mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C9A962] text-[10px] font-extrabold text-[#090A0E]">
                      {step.stepNumber}
                    </span>
                    <div>
                      <strong className="text-[#C9A962]">{step.stageTitle}: </strong>
                      <span className="text-slate-200">{step.officerReasoning}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-2.5 text-sm leading-[1.7] text-[#F5F2EB]">
              <p>
                <strong className="text-emerald-300">Best Administrative Action: </strong>
                {caseStudy.modelDebrief.bestActionSummary}
              </p>
              <p>
                <strong className="text-[#C9A962]">Constitutional / Legal / Protocol Basis: </strong>
                {caseStudy.modelDebrief.constitutionalLegalBasis}
              </p>
              <div className="rounded-lg border border-white/10 bg-[#090A0E] p-3">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-rose-300">
                  Why Other Options Fail in Real-World Governance
                </p>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-300">
                  {caseStudy.modelDebrief.whyOtherOptionsFail.map((reason, rIdx) => (
                    <li key={rIdx}>• {reason}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* 2. Optional Written Officer Response + AI Mentor Evaluation (/api/gemini) */}
        <div className="rounded-xl border border-[#23262E] bg-[#101219] p-4 sm:p-5">
          <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C9A962]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Step 2 · Write Your Officer Action Plan (Optional AI Mentor Debrief)</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Outline your immediate steps, statutory/constitutional anchors, and risk safeguards in 3–5 lines.
          </p>

          <textarea
            rows={3}
            value={writtenDraft}
            onChange={(e) => setWrittenDraft(e.target.value)}
            placeholder="How would you handle this situation as an officer? (e.g., legal protocol, stakeholder dialogue, public safety order…)"
            className="mt-3 w-full rounded-xl border border-[#2A2E39] bg-[#090A0E] px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-[#C9A962] focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-code text-[10px] text-slate-400">
              {writtenDraft.trim().length < 15
                ? 'Write at least 15 characters for mentor review'
                : `${writtenDraft.trim().split(/\s+/).filter(Boolean).length} words drafted`}
            </span>

            <button
              type="button"
              disabled={evaluatingAi || writtenDraft.trim().length < 15}
              onClick={() => void handleEvaluateWrittenResponse()}
              className="btn-luxury btn-gold-sweep inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#C9A962] bg-[#C9A962] px-4 py-2 text-xs font-extrabold text-[#090A0E] transition hover:bg-[#d8b874] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {evaluatingAi ? (
                partnerActive ? (
                  <PartnerHeartbeatLoader compact label="Reviewing Your Plan…" />
                ) : (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Reviewing Officer Plan…</span>
                  </>
                )
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Get AI Mentor Debrief</span>
                </>
              )}
            </button>
          </div>

          {aiError && (
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{aiError}</span>
            </p>
          )}

          {currentRecord?.aiEvaluation && (
            <div className="anim-fade-up mt-4 rounded-xl border border-[#C9A962]/45 bg-[#090A0E] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <span className="font-mono-code inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Mentor Evaluation Ready</span>
                </span>
                <span className="font-mono-code text-[10px] text-slate-400">
                  {currentRecord.aiEvaluation.sourceLabel}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-emerald-300">
                    Strengths
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-emerald-100">
                    {currentRecord.aiEvaluation.strengths.map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-3">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-rose-300">
                    Operational / Legal Risks
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-rose-100">
                    {currentRecord.aiEvaluation.risks.map((r, idx) => (
                      <li key={idx}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-3 rounded-lg border border-[#C9A962]/40 bg-[#141720] p-3 text-xs leading-relaxed text-[#F5F2EB]">
                <strong className="text-[#C9A962]">Better Alternative / Officer Standard: </strong>
                {currentRecord.aiEvaluation.betterAlternative}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const fullScreenModal =
    isFullScreen &&
    (typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Level ${levelNumber} Real-World Officer Case Study`}
            className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#090A0E] text-[#F5F2EB]"
          >
            {/* Full-Screen Top Command Bar */}
            <header className="shrink-0 border-b border-[#C9A962]/30 bg-[#0D1017] px-4 py-3 sm:px-6">
              <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A962]/50 bg-[#141720] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#C9A962]">
                    <Scale className="h-3 w-3 shrink-0" />
                    <span>LVL {String(levelNumber).padStart(3, '0')} · Officer Desk</span>
                  </span>

                  {caseStudy && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase ${DIFFICULTY_BADGE_CLASSES[caseStudy.difficulty]}`}
                    >
                      {caseStudy.difficulty} · {caseStudy.difficultyTier}
                    </span>
                  )}

                  {isSolved && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#C9A962] bg-[#C9A962] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase text-[#090A0E]">
                      <Award className="h-3 w-3 shrink-0" />
                      <span>Case Solved</span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullScreen(false)}
                  className="btn-luxury inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#C9A962] bg-[#141720] px-3.5 py-2 text-xs font-bold text-[#C9A962] hover:bg-[#C9A962] hover:text-[#090A0E]"
                >
                  <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Exit Full Screen</span>
                </button>
              </div>
              {caseStudy && (
                <div className="mx-auto mt-2 w-full max-w-4xl">
                  <h2 className="font-editorial truncate text-base font-bold text-white sm:text-lg">
                    {caseStudy.title}
                  </h2>
                </div>
              )}
            </header>

            {/* Full-Screen Scrollable Case Workspace */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
              <div className="mx-auto w-full max-w-3xl pb-8">
                {renderInteractiveCaseBody()}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null);

  return (
    <>
      <section
        aria-label="Real-World Case Challenge — Solve Like an Officer"
        className="overflow-hidden rounded-2xl border border-[#C9A962]/45 bg-[#090A0E] text-[#F5F2EB] shadow-md"
      >
        {/* Header Bar */}
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A962]/50 bg-[#141720] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#C9A962]">
                <Scale className="h-3 w-3 shrink-0" />
                <span>Real-World Case Challenge · Solve Like an Officer</span>
              </span>

              {caseStudy && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase ${DIFFICULTY_BADGE_CLASSES[caseStudy.difficulty]}`}
                >
                  {caseStudy.difficulty}
                </span>
              )}

              {caseStudy && (
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-slate-300">
                  {caseStudy.officerRole}
                </span>
              )}

              {isSolved && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C9A962] bg-[#C9A962] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase text-[#090A0E]">
                  <Award className="h-3 w-3 shrink-0" />
                  <span>Case Solved</span>
                </span>
              )}
            </div>

            <h3 className="font-editorial mt-2 break-words text-base font-bold text-white sm:text-lg">
              {caseStudy ? caseStudy.title : `Loading Level ${levelNumber} Field Simulation…`}
            </h3>
            {caseStudy && (
              <p className="mt-0.5 font-mono-code text-[11px] text-slate-400">
                {caseStudy.difficultyTier} · {caseStudy.districtSetting}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setIsFullScreen(true)}
              className="btn-luxury btn-gold-sweep inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#C9A962] bg-[#141720] px-3.5 py-2 text-xs font-bold text-[#C9A962] hover:bg-[#C9A962] hover:text-[#090A0E]"
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              <span>Full Screen</span>
            </button>

            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label={isOpen ? 'Collapse inline case' : 'Expand inline case'}
              className="btn-luxury inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#101219] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-[#C9A962]/60 hover:text-white"
            >
              <span>{isOpen ? 'Collapse' : 'Expand'}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Expandable Inline Accordion Drawer (Default Open) */}
        <div
          className="anim-accordion"
          data-open={isOpen ? 'true' : 'false'}
          aria-hidden={!isOpen}
        >
          <div className="anim-accordion-inner">
            <div className="border-t border-[#C9A962]/25 px-4 py-5 sm:px-6">
              {renderInteractiveCaseBody()}
            </div>
          </div>
        </div>
      </section>

      {fullScreenModal}
    </>
  );
}
