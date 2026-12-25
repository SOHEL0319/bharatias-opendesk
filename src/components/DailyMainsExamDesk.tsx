import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  History,
  KeyRound,
  Lightbulb,
  Loader2,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DailyMainsQuestionSpec,
  generateDailyMainsQuestions,
  MainsQuestionFormat,
} from '../data/mainsQuestionsGenerator';
import {
  AI_STUDIO_SETUP_STEPS,
  AI_STUDIO_SETUP_URL,
  clearUserGeminiKey,
  evaluateMainsAnswerWithAgent,
  GEMINI_FREE_VISION_MODELS,
  getConfiguredApiKeyPool,
  getSavedUserGeminiKey,
  isLiveGeminiAvailable,
  MainsExaminerEvaluation,
  PreparedAnswerSheet,
  prepareHandwrittenSheetFile,
  saveUserGeminiKey,
} from '../services/mainsExaminerAgent';
import {
  isFirebaseConfigured,
  loadMainsSubmissionsFromCloud,
  MainsSubmissionCloudPayload,
  syncMainsSubmissionToCloud,
} from '../lib/firebase';
import { CanonicalLevelRecord } from '../types/curriculum';
import { triggerHtmlDownload } from '../utils/downloadNotes';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';

export interface SavedMainsSubmission {
  submissionId: string;
  dayNumber: number;
  questionId: string;
  format: MainsQuestionFormat;
  questionPrompt: string;
  sheetCount: number;
  sheetNames: string[];
  timeTakenSec: number;
  submittedWithinGrace: boolean;
  evaluation: MainsExaminerEvaluation;
}

interface DailyMainsExamDeskProps {
  dayData: CanonicalLevelRecord;
  aspirantRollId: string;
  uid?: string | null;
  typedAnswer: string;
  onUpdateTypedAnswer: (day: number, text: string, subject?: string) => void;
  onSubmissionCompleted?: () => void;
  overrideQuestionSpec?: DailyMainsQuestionSpec | null;
  headerBadgeLabel?: string;
  headerTitle?: string;
  showFormatTabs?: boolean;
  darkMode: boolean;
}

type TimerPhase = 'idle' | 'writing' | 'paused' | 'scan_grace' | 'grace_ended';

const MAX_PAGES = 4;

function formatMmSs(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playGentleBellChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  } catch {
    // ignore Web Audio blocks
  }
}

export function DailyMainsExamDesk({
  dayData,
  aspirantRollId,
  uid = null,
  typedAnswer,
  onUpdateTypedAnswer,
  onSubmissionCompleted,
  overrideQuestionSpec = null,
  headerBadgeLabel,
  headerTitle,
  showFormatTabs = true,
  darkMode,
}: DailyMainsExamDeskProps) {
  const submissionsStorageKey = `bharatias_mains_submissions_v1_${aspirantRollId || 'local'}`;

  const { tenMarker, fifteenMarker } = useMemo(
    () => generateDailyMainsQuestions(dayData),
    [dayData],
  );

  const [format, setFormat] = useState<MainsQuestionFormat>('10M');
  const activeSpec =
    overrideQuestionSpec ?? (format === '10M' ? tenMarker : fifteenMarker);

  const [timerPhase, setTimerPhase] = useState<TimerPhase>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(activeSpec.writingSeconds);
  const [elapsedWriteSec, setElapsedWriteSec] = useState<number>(0);

  const [sheets, setSheets] = useState<PreparedAnswerSheet[]>([]);
  const previewUrlsRef = useRef(new Set<string>());
  const [preparingFiles, setPreparingFiles] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const [showRubricHints, setShowRubricHints] = useState(false);
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const typedWordCount = useMemo(() => {
    const t = typedAnswer.trim();
    return t ? t.split(/\s+/).length : 0;
  }, [typedAnswer]);

  const [userKeyDraft, setUserKeyDraft] = useState<string>(() => getSavedUserGeminiKey());
  const [keyPoolVersion, setKeyPoolVersion] = useState(0);
  const keyPool = useMemo(() => {
    void keyPoolVersion;
    return getConfiguredApiKeyPool();
  }, [keyPoolVersion]);
  const liveAiReady = useMemo(() => {
    void keyPoolVersion;
    return isLiveGeminiAvailable() || Boolean(uid);
  }, [keyPoolVersion, uid]);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'offline_local'
  >('idle');

  const [evaluating, setEvaluating] = useState(false);
  const [evalStatus, setEvalStatus] = useState<string>('');
  const [evalError, setEvalError] = useState<string | null>(null);

  const [savedSubmissions, setSavedSubmissions] = useState<SavedMainsSubmission[]>(() => {
    try {
      const raw = localStorage.getItem(submissionsStorageKey);
      return raw ? (JSON.parse(raw) as SavedMainsSubmission[]) : [];
    } catch {
      return [];
    }
  });

  const [activeReport, setActiveReport] = useState<SavedMainsSubmission | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current.clear();
  }, []);

  // Persist evaluations per student in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(submissionsStorageKey, JSON.stringify(savedSubmissions));
    } catch {
      // ignore quota errors
    }
  }, [submissionsStorageKey, savedSubmissions]);

  // Hydrate Mains evaluation history from Firestore cloud when signed in
  useEffect(() => {
    if (!uid || !isFirebaseConfigured) return;
    let cancelled = false;
    setCloudSyncStatus('syncing');
    loadMainsSubmissionsFromCloud(uid)
      .then((cloudItems) => {
        if (cancelled) return;
        if (cloudItems.length > 0) {
          setSavedSubmissions((prev) => {
            const byId = new Map<string, SavedMainsSubmission>();
            for (const item of prev) {
              byId.set(item.submissionId, item);
            }
            for (const c of cloudItems) {
              if (!byId.has(c.submissionId)) {
                byId.set(c.submissionId, {
                  submissionId: c.submissionId,
                  dayNumber: c.dayNumber,
                  questionId: c.questionId,
                  format: (c.format === '15M' ? '15M' : '10M') as MainsQuestionFormat,
                  questionPrompt: c.questionPrompt,
                  sheetCount: c.sheetCount,
                  sheetNames: Array.isArray(c.sheetNames) ? c.sheetNames : [],
                  timeTakenSec: c.timeTakenSec,
                  submittedWithinGrace: Boolean(c.submittedWithinGrace),
                  evaluation: c.evaluation as unknown as MainsExaminerEvaluation,
                });
              }
            }
            return Array.from(byId.values())
              .sort((a, b) => {
                const tA = Date.parse(String(a.evaluation?.evaluatedAt || ''));
                const tB = Date.parse(String(b.evaluation?.evaluatedAt || ''));
                return (Number.isFinite(tB) ? tB : 0) - (Number.isFinite(tA) ? tA : 0);
              })
              .slice(0, 60);
          });
        }
        setCloudSyncStatus('synced');
      })
      .catch(() => {
        if (!cancelled) setCloudSyncStatus('offline_local');
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  // Reset transient exam session ONLY when Level, format, or explicit question changes
  useEffect(() => {
    setTimerPhase('idle');
    setSecondsLeft(activeSpec.writingSeconds);
    setElapsedWriteSec(0);
    setSheets((previous) => {
      previous.forEach((sheet) => {
        if (sheet.previewUrl) {
          URL.revokeObjectURL(sheet.previewUrl);
          previewUrlsRef.current.delete(sheet.previewUrl);
        }
      });
      return [];
    });
    setFileError(null);
    setEvalError(null);
    setShowRubricHints(false);
  }, [dayData.day, format, activeSpec.writingSeconds, overrideQuestionSpec?.id]);

  // Sync displayed report cleanly whenever savedSubmissions updates without resetting active sheets/timer
  useEffect(() => {
    const match = overrideQuestionSpec
      ? savedSubmissions.find((s) => s.questionId === overrideQuestionSpec.id) ?? null
      : savedSubmissions.find(
          (s) =>
            !s.questionId?.startsWith('mains-q-') &&
            s.dayNumber === dayData.day &&
            s.format === format,
        ) ??
        savedSubmissions.find(
          (s) => !s.questionId?.startsWith('mains-q-') && s.dayNumber === dayData.day,
        ) ??
        null;
    setActiveReport(match);
  }, [dayData.day, format, overrideQuestionSpec, savedSubmissions]);

  // Countdown tick logic (Writing Phase -> 02:00 Scan Grace Phase -> Grace Ended)
  useEffect(() => {
    if (timerPhase !== 'writing' && timerPhase !== 'scan_grace') return;

    const timerId = window.setInterval(() => {
      if (timerPhase === 'writing') {
        setElapsedWriteSec((e) => e + 1);
      }
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        playGentleBellChime();
        if (timerPhase === 'writing') {
          setTimerPhase('scan_grace');
          return activeSpec.scanUploadGraceSeconds;
        }
        setTimerPhase('grace_ended');
        return 0;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [timerPhase, activeSpec.scanUploadGraceSeconds]);

  const handleStartOrResume = () => {
    if (timerPhase === 'idle') {
      setSecondsLeft(activeSpec.writingSeconds);
      setElapsedWriteSec(0);
    }
    setTimerPhase('writing');
  };

  const handleFinishWritingIntoScan = () => {
    playGentleBellChime();
    setTimerPhase('scan_grace');
    setSecondsLeft(activeSpec.scanUploadGraceSeconds);
  };

  const handleResetTimer = () => {
    setTimerPhase('idle');
    setSecondsLeft(activeSpec.writingSeconds);
    setElapsedWriteSec(0);
  };

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0) return;

    setFileError(null);
    const remainingSlots = MAX_PAGES - sheets.length;
    if (remainingSlots <= 0) {
      setFileError(`Maximum ${MAX_PAGES} handwritten sheets allowed per answer. Remove a page first.`);
      return;
    }

    const toProcess = fileList.slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setFileError(`Added first ${remainingSlots} file(s); cap is ${MAX_PAGES} pages per Mains answer.`);
    }

    setPreparingFiles(true);
    try {
      const prepared = await Promise.all(
        toProcess.map((f, idx) => prepareHandwrittenSheetFile(f, sheets.length + idx)),
      );
      prepared.forEach((sheet) => {
        if (sheet.previewUrl) previewUrlsRef.current.add(sheet.previewUrl);
      });
      setSheets((prev) => [...prev, ...prepared].slice(0, MAX_PAGES));
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Unable to optimize selected sheet file.');
    } finally {
      setPreparingFiles(false);
    }
  };

  const handleRemoveSheet = (sheetId: string) => {
    setSheets((prev) => {
      const removed = prev.find((sheet) => sheet.id === sheetId);
      if (removed?.previewUrl) {
        URL.revokeObjectURL(removed.previewUrl);
        previewUrlsRef.current.delete(removed.previewUrl);
      }
      return prev.filter((sheet) => sheet.id !== sheetId);
    });
    setFileError(null);
  };

  const handleSaveUserKey = () => {
    saveUserGeminiKey(userKeyDraft);
    setKeyPoolVersion((v) => v + 1);
    setEvalError(null);
  };

  const handleClearUserKey = () => {
    clearUserGeminiKey();
    setUserKeyDraft('');
    setKeyPoolVersion((v) => v + 1);
  };

  const handleEvaluateSubmission = async () => {
    setEvalError(null);
    setEvaluating(true);
    setEvalStatus('Preparing handwritten sheet scans & UPSC rubric...');

    try {
      const withinGrace = timerPhase !== 'grace_ended';
      const evaluation = await evaluateMainsAnswerWithAgent({
        questionSpec: activeSpec,
        sheets,
        typedAnswerText: typedAnswer,
        timeTakenSec: elapsedWriteSec,
        submittedWithinGrace: withinGrace,
        onStatusUpdate: setEvalStatus,
      });

      const activeDayOrBank = overrideQuestionSpec
        ? overrideQuestionSpec.dayNumber
        : dayData.day;
      const activeFormat = overrideQuestionSpec
        ? overrideQuestionSpec.format
        : format;

      const submission: SavedMainsSubmission = {
        submissionId: `sub_${Date.now()}`,
        dayNumber: activeDayOrBank,
        questionId: activeSpec.id,
        format: activeFormat,
        questionPrompt: activeSpec.questionPrompt,
        sheetCount: sheets.length,
        sheetNames: sheets.map((s) => s.fileName),
        timeTakenSec: elapsedWriteSec,
        submittedWithinGrace: withinGrace,
        evaluation,
      };

      setSavedSubmissions((prev) => [submission, ...prev].slice(0, 60));
      setActiveReport(submission);
      onSubmissionCompleted?.();

      if (uid && isFirebaseConfigured) {
        setCloudSyncStatus('syncing');
        const cloudPayload: MainsSubmissionCloudPayload = {
          ...submission,
          evaluation: submission.evaluation as unknown as Record<string, unknown>,
          createdAt: submission.evaluation.evaluatedAt || new Date().toISOString(),
        };
        syncMainsSubmissionToCloud(uid, cloudPayload)
          .then(() => setCloudSyncStatus('synced'))
          .catch(() => setCloudSyncStatus('offline_local'));
      }
    } catch (err) {
      setEvalError(
        err instanceof Error ? err.message : 'Evaluation failed. Please verify your Gemini API key.',
      );
    } finally {
      setEvaluating(false);
      setEvalStatus('');
    }
  };

  const levelHistory = useMemo(
    () =>
      overrideQuestionSpec
        ? savedSubmissions.filter((s) => s.questionId === overrideQuestionSpec.id)
        : savedSubmissions.filter((s) => s.dayNumber === dayData.day),
    [savedSubmissions, dayData.day, overrideQuestionSpec?.id],
  );

  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const handleDownloadEvalReport = (report: SavedMainsSubmission) => {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const filename = `BharatIAS-Level-${String(report.dayNumber).padStart(3, '0')}-Mains-Eval.html`;
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><title>${esc(filename)}</title>
<style>body{font-family:Georgia,serif;max-width:800px;margin:24px auto;padding:20px;line-height:1.6;color:#0f172a;background:#faf9f6}
.card{background:#fff;border:1px solid #cbd5e1;border-top:5px solid #0f172a;border-radius:12px;padding:24px}
.meta{font-family:monospace;font-size:12px;color:#b45309;font-weight:700;text-transform:uppercase}
.box{border:1px solid #e2e8f0;border-left:4px solid #b45309;background:#faf9f6;padding:12px;margin:12px 0;border-radius:8px}</style></head>
<body><article class="card">
<div class="meta">BharatIAS OpenDesk • Level ${report.dayNumber} • ${esc(report.format)} • Score: ${report.evaluation.marksAwarded}/${report.evaluation.maxMarks}</div>
<h1>UPSC Mains Question &amp; Examiner Evaluation</h1>
<div class="box"><strong>Question:</strong> ${esc(report.questionPrompt)}</div>
<p><strong>Examiner Verdict:</strong> ${esc(report.evaluation.examinerVerdict)}</p>
<p><strong>OCR / Submission Summary:</strong> ${esc(report.evaluation.ocrTranscriptionSummary)}</p>
<h3>What Went Well</h3><ul>${report.evaluation.whatWentWell.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h3>Missing Points, Articles &amp; Empirical Data</h3><ul>${report.evaluation.missingPointsArticlesData.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h3>Model Topper Framework</h3>
<p><strong>Intro:</strong> ${esc(report.evaluation.modelTopperFramework.intro)}</p>
<ul>${report.evaluation.modelTopperFramework.bodyPoints.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<p><strong>Way Forward:</strong> ${esc(report.evaluation.modelTopperFramework.wayForward)}</p>
</article></body></html>`;
    triggerHtmlDownload(filename, html);
    setDownloadToast(`Downloaded`);
    window.setTimeout(() => {
      setDownloadToast((curr) => (curr === `Downloaded` ? null : curr));
    }, 3000);
  };

  const handlePrimaryDownload = () => {
    if (activeReport) {
      handleDownloadEvalReport(activeReport);
      return;
    }
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const filename = `BharatIAS-Level-${String(dayData.day).padStart(3, '0')}-Mains-Answer.html`;
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>${esc(filename)}</title><style>body{font-family:Georgia,serif;max-width:780px;margin:24px auto;padding:20px;line-height:1.65;color:#0f172a}</style></head><body><p style="font-family:monospace;font-size:12px;color:#4f46e5;font-weight:700">BHARATIAS OPENDESK · LEVEL ${dayData.day} · ${esc(activeSpec.gsPaper)}</p><h1>${esc(activeSpec.questionPrompt)}</h1><p><strong>Word Count:</strong> ${typedWordCount} / ${activeSpec.wordLimit}</p><hr/><div style="white-space:pre-wrap">${esc(typedAnswer.trim() || 'Written on physical A4 UPSC answer sheet.')}</div></body></html>`;
    triggerHtmlDownload(filename, html);
    setDownloadToast('Downloaded');
    window.setTimeout(() => {
      setDownloadToast((curr) => (curr === 'Downloaded' ? null : curr));
    }, 3000);
  };

  return (
    <section
      id="daily-mains-exam-desk"
      className={`anim-page-enter min-w-0 overflow-x-hidden rounded-2xl border p-4 shadow-xs sm:p-6 ${
        darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
      }`}
    >
      {/* Top Executive Banner */}
      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono-code text-[11px] font-bold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              <PenTool className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{headerBadgeLabel ?? `UPSC MAINS EXAM DESK · LEVEL ${dayData.day}`}</span>
            </span>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono-code text-[11px] font-bold text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              {activeSpec.gsPaper} · {activeSpec.subject}
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono-code text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {activeSpec.tierLabel}
            </span>
          </div>

          <h2 className="font-editorial mt-2 text-lg font-bold text-[#0F172A] sm:text-xl dark:text-white">
            {headerTitle ?? 'UPSC Mains Exam & Handwritten Paper Evaluator'}
          </h2>
          <p className="mt-1 hidden text-xs text-slate-600 lg:block dark:text-slate-300">
            Write strictly on A4 UPSC-margin paper against the live bell timer, scan up to 4 handwritten sheets, and receive instant Vision-AI Examiner scoring.
          </p>
        </div>

        {/* Free Examiner Status & Drawer Trigger (Hidden clutter on mobile < lg) */}
        <div className="hidden flex-wrap items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => setShowKeyConfig((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${
              liveAiReady
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-amber-400 bg-amber-50 text-[#B45309] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>
              {keyPool.length > 0
                ? `Live Examiner Ready (${keyPool.length})`
                : liveAiReady
                  ? 'Live Examiner Ready'
                  : 'Standard Rubric Mode'}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Free Google AI Studio Key Pool Drawer */}
      {showKeyConfig && (
        <div
          className={`mt-4 rounded-xl border p-4 ${
            darkMode ? 'border-slate-700 bg-slate-950' : 'border-slate-200/80 bg-slate-50/80'
          }`}
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1.5 lg:max-w-xl">
              <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Free Multi-Key &amp; Vision Model Pool ({GEMINI_FREE_VISION_MODELS.join(' → ')})
              </p>
              <ol className="list-decimal space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                {AI_STUDIO_SETUP_STEPS.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <a
                href={sanitizeHttpsUrl(AI_STUDIO_SETUP_URL) ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <span>Open Google AI Studio Free API Keys</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="flex-1 space-y-2 lg:max-w-md">
              <label
                htmlFor={`gemini-user-key-${dayData.day}`}
                className="block font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Optional Student Personal Free Key (localStorage)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id={`gemini-user-key-${dayData.day}`}
                  type="password"
                  value={userKeyDraft}
                  onChange={(e) => setUserKeyDraft(e.target.value)}
                  placeholder="AIzaSy... (stored locally on this device)"
                  className={`flex-1 rounded-lg border px-3 py-2 font-mono-code text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    darkMode
                      ? 'border-slate-700 bg-slate-900 text-slate-100'
                      : 'border-slate-300 bg-white text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleSaveUserKey}
                  className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  Save Key
                </button>
                {userKeyDraft && (
                  <button
                    type="button"
                    onClick={handleClearUserKey}
                    className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Format Switcher & Question Prompt + Exam Timer */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        {/* Left Col: Question Prompt + Expected Rubric Hints */}
        <div className="space-y-3 md:col-span-1 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {showFormatTabs && !overrideQuestionSpec ? (
              <div
                className={`inline-flex rounded-xl border p-1 ${
                  darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-100'
                }`}
                role="tablist"
                aria-label="Mains question marks format"
              >
                {(
                  [
                    { id: '10M', label: '10 Marks · 150 Words (07:00)' },
                    { id: '15M', label: '15 Marks · 250 Words (11:00)' },
                  ] as const
                ).map((tab) => {
                  const active = format === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFormat(tab.id)}
                      className={`rounded-lg px-3 py-1.5 font-mono-code text-[11px] font-bold transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono-code text-[11px] font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300">
                {activeSpec.maxMarks} Marks · {activeSpec.wordLimit} Words ({formatMmSs(activeSpec.writingSeconds)})
              </span>
            )}

            <span className="font-mono-code rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300">
              Directive: {activeSpec.directiveWord}
            </span>
          </div>

          <div
            className={`rounded-xl border border-l-4 border-l-indigo-500 p-4 sm:p-5 dark:border-l-indigo-400 ${
              darkMode ? 'border-slate-700/70 bg-slate-800/40' : 'border-slate-200/70 bg-slate-50/80'
            }`}
          >
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Topic-Locked Question • {activeSpec.anchorTopicFocus}
            </p>
            <p className="font-editorial mt-2 text-base font-bold leading-relaxed text-slate-900 sm:text-lg dark:text-white">
              {activeSpec.questionPrompt}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-700/60">
              <button
                type="button"
                onClick={() => setShowRubricHints((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {showRubricHints ? 'Hide Structure & Hints' : 'Structure & Hints'}
                </span>
              </button>

              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {typedWordCount} / {activeSpec.wordLimit} words · {formatMmSs(secondsLeft)}
              </span>
            </div>

            {showRubricHints && (
              <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-3 text-xs text-slate-700 dark:border-slate-700/60 dark:text-slate-300">
                <p>
                  <strong className="text-slate-900 dark:text-indigo-300">Intro Hook: </strong>
                  {activeSpec.modelTopperFramework.intro}
                </p>
                <ul className="space-y-1">
                  {activeSpec.modelTopperFramework.bodyPillars.map((p, idx) => (
                    <li key={idx}>• {p}</li>
                  ))}
                </ul>
                <p>
                  <strong className="text-slate-900 dark:text-indigo-300">Schematic Hint: </strong>
                  {activeSpec.modelTopperFramework.diagramsOrFlowcharts}
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {activeSpec.mandatoryRubricKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="font-mono-code rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 border-t border-slate-200/80 pt-3 dark:border-slate-700/60">
              <textarea
                value={typedAnswer}
                onChange={(e) =>
                  onUpdateTypedAnswer(dayData.day, e.target.value, dayData.subject)
                }
                rows={6}
                placeholder={`Write your answer draft here (${activeSpec.wordLimit} words), or scan handwritten sheets below...`}
                className={`w-full rounded-xl border p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  darkMode
                    ? 'border-slate-700 bg-slate-900 text-slate-100'
                    : 'border-slate-200 bg-white text-slate-900'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Right Col: Live Mains Bell Timer + Handwritten Multi-Page Upload */}
        <div className="space-y-3 md:col-span-1 lg:col-span-5">
          {/* Exam Timer Box */}
          <div
            className={`rounded-xl border p-4 ${
              timerPhase === 'scan_grace'
                ? 'border-amber-300 bg-amber-50/80 dark:border-amber-700 dark:bg-amber-950/30'
                : timerPhase === 'grace_ended'
                  ? 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30'
                  : darkMode
                    ? 'border-slate-800 bg-slate-800/40'
                    : 'border-slate-200/80 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {timerPhase === 'scan_grace' ? (
                  <>
                    <Bell className="h-3.5 w-3.5 animate-pulse text-amber-600 dark:text-amber-400" />
                    <span className="text-amber-700 dark:text-amber-300">PEN DOWN • 02:00 SCAN WINDOW</span>
                  </>
                ) : timerPhase === 'grace_ended' ? (
                  <>
                    <Bell className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-700 dark:text-rose-300">GRACE WINDOW CLOSED</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>
                      {timerPhase === 'writing'
                        ? 'MAINS EXAM IN PROGRESS'
                        : timerPhase === 'paused'
                          ? 'EXAM TIMER PAUSED'
                          : `${activeSpec.maxMarks}M EXAM TIMER READY`}
                    </span>
                  </>
                )}
              </div>

              <span className="font-mono-code text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {formatMmSs(secondsLeft)}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {(timerPhase === 'idle' || timerPhase === 'paused') && (
                <button
                  type="button"
                  onClick={handleStartOrResume}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{timerPhase === 'paused' ? 'Resume' : 'Start Mains Timer'}</span>
                </button>
              )}

              {timerPhase === 'writing' && (
                <>
                  <button
                    type="button"
                    onClick={() => setTimerPhase('paused')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Pause</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFinishWritingIntoScan}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Bell className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Finish &amp; Start 2m Scan</span>
                  </button>
                </>
              )}

              {timerPhase !== 'idle' && (
                <button
                  type="button"
                  onClick={handleResetTimer}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Handwritten Sheet Capture & Upload Box */}
          <div
            className={`rounded-xl border p-4 ${
              darkMode ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-indigo-300">
                Handwritten Answer Sheets ({sheets.length} / {MAX_PAGES} Pages)
              </p>
              {preparingFiles && (
                <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Optimizing...</span>
                </span>
              )}
            </div>

            {/* Hidden Native File Inputs */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilesSelected}
              className="hidden"
            />
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf"
              onChange={handleFilesSelected}
              className="hidden"
            />

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                disabled={sheets.length >= MAX_PAGES || preparingFiles}
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-500"
              >
                <Camera className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>Camera</span>
              </button>
              <button
                type="button"
                disabled={sheets.length >= MAX_PAGES || preparingFiles}
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-500"
              >
                <Upload className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>Photos</span>
              </button>
              <button
                type="button"
                disabled={sheets.length >= MAX_PAGES || preparingFiles}
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-500"
              >
                <FileUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>PDF</span>
              </button>
            </div>

            {fileError && (
              <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {fileError}
              </p>
            )}

            {/* Page Preview Strip */}
            {sheets.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {sheets.map((sheet, sIdx) => (
                  <div
                    key={sheet.id}
                    className={`relative overflow-hidden rounded-lg border p-1.5 ${
                      darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleRemoveSheet(sheet.id)}
                      aria-label={`Remove page ${sIdx + 1}`}
                      className="absolute top-1 right-1 z-10 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>

                    {sheet.isPdf || !sanitizeAssetUrl(sheet.previewUrl) ? (
                      <div className="flex h-20 flex-col items-center justify-center rounded bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <FileText className="h-6 w-6" />
                        <span className="mt-1 font-mono-code text-[10px] font-bold">
                          {sheet.isPdf ? 'PDF' : 'PAGE'}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={sanitizeAssetUrl(sheet.previewUrl) ?? undefined}
                        alt={`Handwritten page ${sIdx + 1}`}
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                        }}
                        className="h-20 w-full rounded object-cover"
                      />
                    )}

                    <p className="mt-1 truncate font-mono-code text-[10px] font-bold text-slate-700 dark:text-slate-300">
                      P{sIdx + 1} · {Math.round(sheet.optimizedBytes / 1024)} KB
                    </p>
                  </div>
                ))}
              </div>
            )}

            {evalError && (
              <div className="mt-3 rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                <p className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{evalError}</span>
                </p>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={evaluating || preparingFiles}
                onClick={handleEvaluateSubmission}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {evaluating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{evalStatus || 'Reviewing…'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                    <span>Submit for Review</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrimaryDownload}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>{downloadToast ? 'Downloaded' : 'Download'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Level Submission Tabs */}
      {levelHistory.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <History className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
            <span>Saved Evaluations ({levelHistory.length}):</span>
          </span>
          {uid && cloudSyncStatus !== 'idle' && (
            <span
              className={`rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                cloudSyncStatus === 'synced'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : cloudSyncStatus === 'syncing'
                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {cloudSyncStatus === 'synced'
                ? 'Cloud Synced'
                : cloudSyncStatus === 'syncing'
                  ? 'Syncing...'
                  : 'Local Cache'}
            </span>
          )}
          {levelHistory.slice(0, 5).map((sub) => {
            const active = activeReport?.submissionId === sub.submissionId;
            return (
              <button
                key={sub.submissionId}
                type="button"
                onClick={() => setActiveReport(sub)}
                className={`rounded-lg border px-2.5 py-1 font-mono-code text-[11px] font-bold transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {sub.format}: {sub.evaluation.marksAwarded}/{sub.evaluation.maxMarks}
              </button>
            );
          })}
        </div>
      )}

      {/* Structured UPSC Examiner Report Card */}
      {activeReport && (
        <div
          className={`mt-5 space-y-4 rounded-2xl border p-4 sm:p-5 ${
            darkMode ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/80'
          }`}
        >
          {/* Score Header */}
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <span className="font-mono-code text-lg font-extrabold leading-none">
                  {activeReport.evaluation.marksAwarded}
                </span>
                <span className="font-mono-code mt-0.5 text-[10px] text-indigo-100">
                  / {activeReport.evaluation.maxMarks}
                </span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-mono-code text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                    <Award className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>UPSC Examiner Evaluation Report</span>
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${
                      activeReport.evaluation.evaluationMode === 'offline_rubric' ||
                      activeReport.evaluation.evaluatedByModel === 'Offline UPSC Rubric Engine'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {activeReport.evaluation.evaluationMode === 'offline_rubric' ||
                    activeReport.evaluation.evaluatedByModel === 'Offline UPSC Rubric Engine'
                      ? 'Offline Rubric Mode'
                      : 'Live AI Mentor'}
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {activeReport.evaluation.evaluatedByModel} · {activeReport.evaluation.keySlotUsed}
                  </span>
                </div>
                <p className="font-editorial mt-1 text-sm font-semibold text-[#0F172A] dark:text-white">
                  {activeReport.evaluation.examinerVerdict}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                {activeReport.sheetCount > 0 ? `${activeReport.sheetCount} Sheet(s)` : 'Typed Draft'} ·{' '}
                {formatMmSs(activeReport.timeTakenSec)} used ·{' '}
                {activeReport.submittedWithinGrace ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    Within Timer <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                ) : (
                  'Late Scan'
                )}
              </span>
              <button
                type="button"
                onClick={() => handleDownloadEvalReport(activeReport)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 font-sans text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Download className="h-4 w-4" strokeWidth={1.75} />
                <span>{downloadToast ? 'Downloaded' : 'Download'}</span>
              </button>
            </div>
          </div>

          {/* 4 Parameter-wise Rubric Scores */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {(
              [
                { label: 'Introduction', data: activeReport.evaluation.rubricScores.introduction },
                {
                  label: 'Directive & Core Content',
                  data: activeReport.evaluation.rubricScores.directiveAndContent,
                },
                {
                  label: 'Presentation / Diagrams',
                  data: activeReport.evaluation.rubricScores.presentationAndDiagrams,
                },
                {
                  label: 'Way Forward',
                  data: activeReport.evaluation.rubricScores.wayForwardAndConclusion,
                },
              ] as const
            ).map((item) => (
              <div
                key={item.label}
                className={`rounded-xl border p-3.5 ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.label}
                  </span>
                  <span className="font-mono-code rounded bg-indigo-50 px-2 py-0.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    {item.data.score} / {item.data.maxScore}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {item.data.remark}
                </p>
              </div>
            ))}
          </div>

          {/* OCR Transcription Verification */}
          <div
            className={`rounded-xl border p-3.5 ${
              darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                OCR Transcription Check
              </p>
              {(activeReport.evaluation.evaluationMode === 'offline_rubric' ||
                activeReport.evaluation.evaluatedByModel === 'Offline UPSC Rubric Engine') &&
                activeReport.evaluation.fallbackReason && (
                  <span className="inline-flex items-center rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    Fallback Diagnostic: {activeReport.evaluation.fallbackReason}
                  </span>
                )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {activeReport.evaluation.ocrTranscriptionSummary}
            </p>
          </div>

          {/* What Went Well vs Missing Articles/Data */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div
              className={`rounded-xl border p-4 ${
                darkMode
                  ? 'border-emerald-900/60 bg-emerald-950/20'
                  : 'border-emerald-200 bg-white'
              }`}
            >
              <p className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>What Went Well</span>
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {activeReport.evaluation.whatWentWell.map((pt, i) => (
                  <li key={i}>• {pt}</li>
                ))}
              </ul>
            </div>

            <div
              className={`rounded-xl border p-4 ${
                darkMode
                  ? 'border-indigo-500/30 bg-indigo-950/20'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <p className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Missing Points, Articles &amp; Empirical Data</span>
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {activeReport.evaluation.missingPointsArticlesData.map((pt, i) => (
                  <li key={i}>• {pt}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Model Topper Framework */}
          <div
            className={`rounded-xl border border-l-4 border-l-indigo-500 p-4 dark:border-l-indigo-400 ${
              darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
            }`}
          >
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Model Topper Answer Framework
            </p>
            <div className="mt-2 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              <p>
                <strong className="text-slate-900 dark:text-indigo-300">Intro: </strong>
                {activeReport.evaluation.modelTopperFramework.intro}
              </p>
              <div>
                <strong className="text-slate-900 dark:text-indigo-300">Body Pillars:</strong>
                <ul className="mt-1 space-y-1 pl-3">
                  {activeReport.evaluation.modelTopperFramework.bodyPoints.map((bp, i) => (
                    <li key={i}>• {bp}</li>
                  ))}
                </ul>
              </div>
              <p>
                <strong className="text-slate-900 dark:text-indigo-300">Diagram / Flowchart: </strong>
                {activeReport.evaluation.modelTopperFramework.diagramIdea}
              </p>
              <p>
                <strong className="text-slate-900 dark:text-indigo-300">Way Forward: </strong>
                {activeReport.evaluation.modelTopperFramework.wayForward}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
