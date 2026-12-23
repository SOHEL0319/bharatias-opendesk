import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { OfficerCaseStudy } from '../data/levelCaseStudies';
import { generateGeminiText } from '../services/geminiFreeTier';
import { WeeklySubjectCategory } from '../types/curriculum';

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
  const cleaned = rawText
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned) as Partial<{
    strengths: string[];
    risks: string[];
    betterAlternative: string;
  }>;

  const strengths = Array.isArray(parsed.strengths) && parsed.strengths.length > 0
    ? parsed.strengths.slice(0, 3).map((s) => String(s))
    : ['Addressed immediate administrative urgency cleanly.'];
  const risks = Array.isArray(parsed.risks) && parsed.risks.length > 0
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
  const storageKey = getStorageKey(uid, aspirantRollId);
  const [isOpen, setIsOpen] = useState(true);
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

  const currentRecord = recordsMap[levelNumber];
  const isSolved = Boolean(currentRecord?.solved);
  const selectedOptionId = currentRecord?.selectedOptionId ?? null;
  const selectedOption =
    caseStudy?.options.find((o) => o.id === selectedOptionId) ?? null;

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
  };

  const handleEvaluateWrittenResponse = async () => {
    if (!caseStudy || writtenDraft.trim().length < 15) return;
    setEvaluatingAi(true);
    setAiError(null);

    const prompt = [
      'You are an experienced IAS / IPS Cadre Board Mentor evaluating a UPSC aspirant’s short administrative response.',
      `Officer Role: ${caseStudy.officerRole} (${caseStudy.cadreBadge})`,
      `Scenario: ${caseStudy.scenario}`,
      `Constraints: ${caseStudy.stakeholdersAndConstraints.join(' | ')}`,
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
    } catch {
      const offlineEval = buildOfflineOfficerEvaluation(writtenDraft, caseStudy);
      setAiError('Live AI proxy unavailable right now — generated deterministic officer rubric review.');
      persistLevelRecord({
        solved: true,
        writtenResponse: writtenDraft.trim(),
        aiEvaluation: offlineEval,
        solvedAt: new Date().toISOString(),
      });
    } finally {
      setEvaluatingAi(false);
    }
  };

  return (
    <section
      aria-label="Real-World Case Challenge — Solve Like an Officer"
      className="overflow-hidden rounded-2xl border border-[#C9A962]/45 bg-[#090A0E] text-[#F5F2EB] shadow-md"
    >
      {/* Collapsible Header Bar */}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="group flex w-full flex-col gap-3 px-4 py-4 text-left transition-colors hover:bg-[#101219] sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A962]/50 bg-[#141720] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#C9A962]">
              <Scale className="h-3 w-3 shrink-0" />
              <span>Real-World Case Challenge · Solve Like an Officer</span>
            </span>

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
              {caseStudy.cadreBadge} · {caseStudy.districtSetting}
            </p>
          )}
        </div>

        <span className="btn-luxury inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-[#C9A962]/60 bg-[#141720] px-3.5 py-2 text-xs font-bold text-[#C9A962] group-hover:bg-[#C9A962] group-hover:text-[#090A0E] sm:self-center">
          <span>{isOpen ? 'Collapse Case' : isSolved ? 'Review Debrief' : 'Handle Situation'}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {/* Expandable Accordion Drawer */}
      <div
        className="anim-accordion"
        data-open={isOpen ? 'true' : 'false'}
        aria-hidden={!isOpen}
      >
        <div className="anim-accordion-inner">
          {loadError ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C9A962]/25 px-4 py-5 sm:px-6">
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
          ) : !caseStudy ? (
            <div className="flex items-center gap-2.5 border-t border-[#C9A962]/25 px-4 py-6 text-sm text-slate-300 sm:px-6">
              <Loader2 className="h-4 w-4 animate-spin text-[#C9A962]" />
              <span>Preparing Level {levelNumber} real-world officer scenario…</span>
            </div>
          ) : (
            <div className="space-y-5 border-t border-[#C9A962]/25 px-4 py-5 sm:px-6">
              {/* Scenario Box */}
              <div className="rounded-xl border border-[#23262E] bg-[#101219] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#C9A962]">
                    {caseStudy.caseCode} · Ground Briefing
                  </p>
                  <span className="font-mono-code text-[10px] text-slate-400">
                    {caseStudy.topicAlignmentNote}
                  </span>
                </div>
                <p className="font-editorial mt-2.5 text-[15px] leading-[1.75] text-[#F5F2EB]">
                  {caseStudy.scenario}
                </p>

                <div className="mt-4 border-t border-[#23262E] pt-3">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Stakeholders &amp; Operational Constraints
                  </p>
                  <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {caseStudy.stakeholdersAndConstraints.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 rounded-lg border border-[#23262E] bg-[#090A0E] px-3 py-2 text-xs leading-relaxed text-slate-200"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9A962]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 1. Interactive Decision Options */}
              <div>
                <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#C9A962]">
                  Step 1 · Select Your Administrative Course of Action
                </p>
                <div className="mt-2.5 space-y-2">
                  {caseStudy.options.map((opt) => {
                    const isPicked = selectedOptionId === opt.id;
                    const reveal = Boolean(selectedOptionId);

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
                        optionClasses = 'border-[#23262E] bg-[#090A0E] text-slate-400 opacity-75';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(opt.id)}
                        className={`flex min-h-[46px] w-full flex-col gap-1.5 rounded-xl border px-4 py-3 text-left transition ${optionClasses}`}
                      >
                        <div className="flex w-full items-start justify-between gap-2">
                          <span className="text-sm leading-relaxed">
                            <strong className="font-mono-code mr-2 text-[#C9A962]">
                              {opt.id}.
                            </strong>
                            {opt.label}
                          </span>
                          {reveal && (opt.isBest || isPicked) && (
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
                        {reveal && (opt.isBest || isPicked) && (
                          <p className="border-t border-white/10 pt-1.5 text-xs leading-relaxed text-slate-200">
                            {opt.feedback}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Revealed Model Officer Debrief */}
              {selectedOption && (
                <div className="anim-fade-up rounded-xl border border-[#C9A962]/60 bg-[#141720] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C9A962]">
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span>Model Officer Debrief</span>
                    </p>
                    <span className="rounded-full border border-[#C9A962]/40 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-[#C9A962]">
                      {caseStudy.modelDebrief.examEthicsPrinciple}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 text-sm leading-[1.7] text-[#F5F2EB]">
                    <p>
                      <strong className="text-emerald-300">Best Administrative Action: </strong>
                      {caseStudy.modelDebrief.bestActionSummary}
                    </p>
                    <p>
                      <strong className="text-[#C9A962]">Constitutional &amp; Legal Basis: </strong>
                      {caseStudy.modelDebrief.constitutionalLegalBasis}
                    </p>
                    <div className="rounded-lg border border-white/10 bg-[#090A0E] p-3">
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-rose-300">
                        Why Alternative Options Fail in Real Governance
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
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Reviewing Officer Plan…</span>
                      </>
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
          )}
        </div>
      </div>
    </section>
  );
}
