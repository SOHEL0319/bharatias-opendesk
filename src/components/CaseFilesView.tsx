import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileSearch,
  FileText,
  Lightbulb,
  LoaderCircle,
  MapPin,
  Newspaper,
  Scale,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  getMysteryCase,
  MysteryCaseItem,
  TOTAL_MYSTERY_CASES,
} from '../data/mysteryCases350';
import {
  buildDeterministicMentorReview,
  CaseMentorReview,
  evaluateCaseResolution,
  UploadedSheetSummary,
} from '../utils/caseMentorEvaluation';
import { sanitizeHttpsUrl } from '../utils/security';
import { recordStudyActivity } from '../utils/studyStreak';
import { exportCaseStudyPdf } from '../utils/studyPdfExports';

interface CaseFilesViewProps {
  aspirantRollId: string;
  uid?: string | null;
  darkMode: boolean;
}

interface SavedCaseResponse {
  note: string;
  uploadedFile?: UploadedSheetSummary;
  mentorReview?: CaseMentorReview;
  submittedAt?: string;
  // Legacy compatibility fields from older saves
  optionIndex?: number;
  isOptimal?: boolean;
}

interface Cases350Progress {
  solvedIds: string[];
  answersById: Record<string, SavedCaseResponse>;
  currentIndex: number;
}

const MIN_MEMO_CHARS = 10;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function isSupportedCaseSheetFile(file: File): boolean {
  if (file.type.startsWith('image/') || file.type === 'application/pdf') return true;
  return /\.(jpe?g|png|webp|heic|pdf)$/i.test(file.name);
}

export function CaseFilesView({
  aspirantRollId,
  uid = null,
  darkMode,
}: CaseFilesViewProps) {
  const scope = uid || aspirantRollId || 'local';
  const casesBankKey = `bharatias_mystery350_progress_v1_${scope}`;

  const [casesProgress, setCasesProgress] = useState<Cases350Progress>(() =>
    readJsonStorage<Cases350Progress>(casesBankKey, {
      solvedIds: [],
      answersById: {},
      currentIndex: 1,
    }),
  );
  const [officerNote, setOfficerNote] = useState('');
  const [uploadedSheet, setUploadedSheet] = useState<UploadedSheetSummary | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [responseTab, setResponseTab] = useState<'memo' | 'upload'>('memo');
  const [showClues, setShowClues] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeMobileStep, setActiveMobileStep] = useState<
    'scenario' | 'dilemma' | 'decision' | 'model'
  >('scenario');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const revealSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCasesProgress(
      readJsonStorage<Cases350Progress>(casesBankKey, {
        solvedIds: [],
        answersById: {},
        currentIndex: 1,
      }),
    );
  }, [casesBankKey]);

  useEffect(() => {
    writeJsonStorage(casesBankKey, casesProgress);
  }, [casesBankKey, casesProgress]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  const activeCase = useMemo(
    () => getMysteryCase(casesProgress.currentIndex),
    [casesProgress.currentIndex],
  );

  // Restore saved memo & uploaded sheet metadata when navigating cases
  useEffect(() => {
    const existing = casesProgress.answersById[activeCase.id];
    setOfficerNote(existing?.note ?? '');
    setUploadedSheet(existing?.uploadedFile ?? null);
    setPreviewObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setUploadError(null);
    setShowClues(false);
  }, [activeCase.id, casesProgress.answersById]);

  const maxUnlockedCase = Math.min(
    TOTAL_MYSTERY_CASES,
    casesProgress.solvedIds.length + 1,
  );

  const casesCompletionPct = Math.round(
    (casesProgress.solvedIds.length / TOTAL_MYSTERY_CASES) * 100,
  );

  const trimmedNote = officerNote.trim();
  const wordCount = useMemo(() => countWords(officerNote), [officerNote]);
  const hasValidMemo = trimmedNote.length >= MIN_MEMO_CHARS;
  const hasUploadedSheet = Boolean(uploadedSheet);
  const canSubmit = (hasValidMemo || hasUploadedSheet) && !submitting;

  const isCurrentCaseSolved = casesProgress.solvedIds.includes(activeCase.id);
  const savedCurrentResponse = casesProgress.answersById[activeCase.id];

  // Provide clean mentor review even when inspecting legacy solved cases saved prior to this upgrade
  const activeMentorReview: CaseMentorReview | null = useMemo(() => {
    if (!isCurrentCaseSolved) return null;
    if (savedCurrentResponse?.mentorReview) return savedCurrentResponse.mentorReview;
    return buildDeterministicMentorReview(
      activeCase,
      savedCurrentResponse?.note ?? '',
      savedCurrentResponse?.uploadedFile,
    );
  }, [activeCase, isCurrentCaseSolved, savedCurrentResponse]);

  const handleSelectedFile = (file: File | null | undefined) => {
    if (!file) return;
    setUploadError(null);

    if (!isSupportedCaseSheetFile(file)) {
      setUploadError('Unsupported file format. Please upload a .jpg, .jpeg, .png, or .pdf sheet.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('File exceeds 15 MB. Please upload a compressed image or PDF.');
      return;
    }

    const isImage =
      file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic)$/i.test(file.name);
    const nextUrl = isImage ? URL.createObjectURL(file) : null;
    setPreviewObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setUploadedSheet({
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type || (isImage ? 'image/jpeg' : 'application/pdf'),
      uploadedAt: new Date().toISOString(),
    });
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleSelectedFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const handleDropFile = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    handleSelectedFile(event.dataTransfer.files?.[0]);
  };

  const handleRemoveUploadedSheet = () => {
    setUploadedSheet(null);
    setUploadError(null);
    setPreviewObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleSubmitMysteryCase = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    const solvedCase = activeCase;
    const submittedNote = trimmedNote;
    const submittedFile = uploadedSheet ?? undefined;

    try {
      const mentorReview = await evaluateCaseResolution(solvedCase, {
        writtenMemo: submittedNote,
        uploadedFile: submittedFile,
      });

      setCasesProgress((prev) => {
        const solvedSet = prev.solvedIds.includes(solvedCase.id)
          ? prev.solvedIds
          : [...prev.solvedIds, solvedCase.id];
        return {
          ...prev,
          solvedIds: solvedSet,
          answersById: {
            ...prev.answersById,
            [solvedCase.id]: {
              note: submittedNote,
              uploadedFile: submittedFile,
              mentorReview,
              submittedAt: new Date().toISOString(),
            },
          },
        };
      });

      recordStudyActivity(scope, 'case');
      setShowClues(false);
      setActiveMobileStep('model');

      window.setTimeout(() => {
        revealSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceNextCase = () => {
    const nextIdx = Math.min(TOTAL_MYSTERY_CASES, activeCase.index + 1);
    setCasesProgress((prev) => ({
      ...prev,
      currentIndex: Math.min(maxUnlockedCase, nextIdx),
    }));
    setActiveMobileStep('scenario');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadCaseBrief = async () => {
    await exportCaseStudyPdf({
      index: activeCase.index,
      title: activeCase.title,
      roleAssigned: activeCase.roleAssigned,
      districtContext: activeCase.districtContext,
      incidentWindow: activeCase.incidentWindow,
      domain: activeCase.domain,
      difficulty: activeCase.difficulty,
      mysteryBrief: activeCase.mysteryBrief,
      incidentTimeline: activeCase.incidentTimeline,
      evidenceClues: activeCase.evidenceClues,
      hiddenClue: activeCase.hiddenClue,
      stakeholders: activeCase.stakeholders,
      constraints: activeCase.constraints,
      legalFramework: activeCase.legalFramework,
      competingPressures: activeCase.competingPressures,
      options: activeCase.options,
      optimalOptionIndex: activeCase.optimalOptionIndex,
      resolutionVerdict: activeCase.resolutionVerdict,
      upscEthicalPrinciple: activeCase.upscEthicalPrinciple,
      candidateNote: savedCurrentResponse?.note,
      uploadedFileName: savedCurrentResponse?.uploadedFile?.name,
      uploadedFileSize: savedCurrentResponse?.uploadedFile
        ? formatFileSize(savedCurrentResponse.uploadedFile.sizeBytes)
        : undefined,
      isSolved: isCurrentCaseSolved,
      mentorReview: activeMentorReview ?? undefined,
      realWorldReveal: isCurrentCaseSolved ? activeCase.realWorldReveal : undefined,
    });
  };

  const difficultyChipClass = (diff: 'Easy' | 'Moderate' | 'Hard') => {
    if (diff === 'Easy') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
    }
    if (diff === 'Moderate') {
      return 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
    }
    return 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
  };

  const renderEvidenceToggle = (compact = false) => (
    <button
      type="button"
      onClick={() => setShowClues((v) => !v)}
      className={`inline-flex ${
        compact ? 'min-h-[44px]' : 'min-h-[38px]'
      } shrink-0 items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100/70 active:scale-[0.98] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25`}
    >
      <Lightbulb className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      <span>
        {showClues
          ? `Hide Field Clues (${activeCase.evidenceClues.length})`
          : `Inspect Field Clue (${activeCase.evidenceClues.length} Evidence Leads)`}
      </span>
    </button>
  );

  const renderEvidencePanel = () =>
    showClues ? (
      <div className="space-y-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5 dark:border-indigo-500/30 dark:bg-indigo-950/25">
        <div className="flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          <FileSearch className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Field Investigation Evidence (Zero Spoilers)</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {activeCase.evidenceClues.map((clue) => (
            <div
              key={clue.id}
              className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                {clue.category}
              </span>
              <p className="mt-1.5 font-bold text-slate-900 dark:text-white">{clue.label}</p>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                {clue.detail}
              </p>
            </div>
          ))}
        </div>
        <p className="rounded-lg border border-indigo-200/70 bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border-indigo-500/30 dark:bg-slate-900/70 dark:text-slate-200">
          <strong className="text-indigo-700 dark:text-indigo-300">Field Synthesis Note: </strong>
          {activeCase.hiddenClue}
        </p>
      </div>
    ) : null;

  const renderWrittenMemoPane = (compact = false) => (
    <div className="flex h-full flex-col rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mb-2 flex items-center justify-between gap-2">
        <label
          htmlFor={`officer-memo-${compact ? 'mobile' : 'desktop'}`}
          className="text-xs font-bold text-slate-900 dark:text-white"
        >
          Written Officer Memo
        </label>
        <span className="rounded-md bg-white px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700">
          Direct Draft
        </span>
      </div>
      <textarea
        id={`officer-memo-${compact ? 'mobile' : 'desktop'}`}
        value={officerNote}
        onChange={(e) => setOfficerNote(e.target.value)}
        rows={compact ? 7 : 8}
        placeholder="Write your step-by-step administrative action plan: immediate measures, statutory anchors, stakeholder protection, and long-term safeguards..."
        className="min-h-[180px] w-full flex-1 resize-y rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span
          className={`font-medium ${
            hasValidMemo
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {trimmedNote.length > 0 && !hasValidMemo
            ? `Write ${MIN_MEMO_CHARS - trimmedNote.length} more character${
                MIN_MEMO_CHARS - trimmedNote.length === 1 ? '' : 's'
              } or upload a sheet`
            : 'Structured prose, bulleted orders & statutory sections supported'}
        </span>
        <span className="font-mono-code font-semibold text-slate-600 dark:text-slate-300">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </span>
      </div>
    </div>
  );

  const renderHandwrittenUploadPane = () => {
    const isImageFile =
      uploadedSheet &&
      (uploadedSheet.mimeType.startsWith('image/') ||
        /\.(jpe?g|png|webp|heic)$/i.test(uploadedSheet.name));

    return (
      <div className="flex h-full flex-col rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            Upload Handwritten Resolution
          </span>
          <span className="rounded-md bg-white px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700">
            JPG · PNG · PDF
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,image/*,application/pdf"
          onChange={handleFileInputChange}
          className="sr-only"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileInputChange}
          className="sr-only"
        />

        {uploadedSheet ? (
          <div className="flex min-h-[180px] flex-1 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              {isImageFile && previewObjectUrl ? (
                <img
                  src={previewObjectUrl}
                  alt={uploadedSheet.name}
                  className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <FileText className="h-6 w-6" strokeWidth={1.75} />
                  <span className="mt-0.5 font-mono-code text-[9px] font-bold uppercase">
                    {isImageFile ? 'IMG' : 'PDF'}
                  </span>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {uploadedSheet.name}
                </p>
                <p className="mt-0.5 font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                  {formatFileSize(uploadedSheet.sizeBytes)} · Attached to case submission
                </p>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                  Sheet Ready
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Replace File</span>
              </button>
              <button
                type="button"
                onClick={handleRemoveUploadedSheet}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Remove</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={handleDropFile}
            className={`flex min-h-[180px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition ${
              isDraggingFile
                ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/30'
                : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500/60'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Upload className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="mt-2.5 text-xs font-bold text-slate-900 dark:text-white">
              Upload Handwritten Sheet
            </p>
            <p className="mt-1 max-w-[230px] text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Drop your A4 handwritten solution here (.jpg, .png, or .pdf up to 15 MB).
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Choose File</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Camera</span>
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <p
            role="alert"
            className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {uploadError}
          </p>
        )}
      </div>
    );
  };

  const renderResolutionComposer = (compact = false) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Your Officer Resolution &amp; Action Plan
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Analyze the timeline &amp; clues independently, then write a memo or upload your handwritten sheet to unlock Mentor Evaluation &amp; the Real-World Reveal.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200/80 bg-slate-100 p-1 lg:hidden dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setResponseTab('memo')}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition ${
              responseTab === 'memo'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Written Memo
          </button>
          <button
            type="button"
            onClick={() => setResponseTab('upload')}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
              responseTab === 'upload'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <span>Upload Sheet</span>
            {uploadedSheet && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
          </button>
        </div>
      </div>

      <div className="lg:hidden">
        {responseTab === 'memo' ? renderWrittenMemoPane(compact) : renderHandwrittenUploadPane()}
      </div>
      <div className="hidden gap-4 lg:grid lg:grid-cols-12">
        <div className="lg:col-span-7">{renderWrittenMemoPane(false)}</div>
        <div className="lg:col-span-5">{renderHandwrittenUploadPane()}</div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-slate-200/70 pt-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <p
          className={`text-xs ${
            hasValidMemo || hasUploadedSheet
              ? 'text-slate-600 dark:text-slate-300'
              : 'font-medium text-amber-700 dark:text-amber-300'
          }`}
        >
          {!(hasValidMemo || hasUploadedSheet)
            ? 'Write your action plan or upload a handwritten sheet to submit.'
            : isCurrentCaseSolved
              ? 'Submission saved · Re-submit anytime to refresh your AI Officer Mentor Review.'
              : 'Submitting evaluates your response via AI Officer Mentor and unlocks the real-world outcome.'}
        </p>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSubmitMysteryCase()}
          className="btn-primary-lift btn-press inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
        >
          {submitting ? (
            <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          )}
          <span>
            {submitting
              ? 'Reviewing & Unlocking Reveal…'
              : isCurrentCaseSolved
                ? 'Update Resolution & Re-Evaluate'
                : 'Submit Case Resolution & Advance'}
          </span>
        </button>
      </div>
    </div>
  );

  const renderPostSubmissionPanels = (
    caseItem: MysteryCaseItem,
    review: CaseMentorReview,
    submission?: SavedCaseResponse,
  ) => {
    const safeNewsUrl = sanitizeHttpsUrl(caseItem.realWorldReveal.newsArticle.url);
    const readinessMetrics = [
      {
        label: 'Analytical Depth',
        value: review.readinessScores.analyticalDepth,
        barColor: 'bg-indigo-600 dark:bg-indigo-400',
      },
      {
        label: 'Statutory Grounding',
        value: review.readinessScores.statutoryGrounding,
        barColor: 'bg-sky-600 dark:bg-sky-400',
      },
      {
        label: 'Stakeholder Balance',
        value: review.readinessScores.stakeholderBalance,
        barColor: 'bg-emerald-600 dark:bg-emerald-400',
      },
    ];

    return (
      <div ref={revealSectionRef} className="space-y-4">
        {/* 1. AI Officer Mentor Review */}
        <article className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-white shadow-sm dark:border-indigo-500/30 dark:bg-slate-900">
          <div className="h-1 bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500" />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {review.sourceMode === 'ai_live'
                      ? 'Live AI Officer Mentor Evaluation'
                      : review.sourceMode === 'sheet_rubric'
                        ? 'Handwritten Sheet Self-Check Rubric'
                        : 'Structured Officer Rubric Review'}
                  </p>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                    AI Officer Mentor Review
                  </h4>
                </div>
              </div>

              {activeCase.index < TOTAL_MYSTERY_CASES && (
                <button
                  type="button"
                  onClick={handleAdvanceNextCase}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <span>Next Case #{activeCase.index + 1}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>

            {review.sheetGuidanceNote && (
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-2.5 text-xs font-medium text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
                {review.sheetGuidanceNote}
              </div>
            )}

            {submission?.note && (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Your Submitted Resolution Memo
                </p>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-200">
                  {submission.note}
                </p>
              </div>
            )}

            {/* 1. Evaluation Summary & Strengths / Missed Angles */}
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-200">
                {review.evaluationSummary}
              </p>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3 dark:border-emerald-800/70 dark:bg-emerald-950/25">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    What You Got Right
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                    {review.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 dark:border-amber-800/70 dark:bg-amber-950/25">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Critical Angles to Sharpen
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                    {review.missedAngles.map((m) => (
                      <li key={m} className="flex items-start gap-1.5">
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* 2. Readiness Indicator Bars */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="mb-2.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Administrative Readiness Indicators
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {readinessMetrics.map((metric) => (
                  <div key={metric.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {metric.label}
                      </span>
                      <span className="font-mono-code font-bold text-slate-900 dark:text-white">
                        {metric.value}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ease-out ${metric.barColor}`}
                        style={{ width: `${metric.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. How to Solve This Case (Step-by-Step Model Solution) */}
            <div className="space-y-2">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                How to Solve This Case (Step-by-Step Model Solution)
              </p>
              <ol className="space-y-2">
                {review.stepByStepSolution.map((stepText, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600 font-mono-code text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span>{stepText}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </article>

        {/* 2. Real-World Case Reveal (Strictly Locked Until Submission) */}
        <article className="overflow-hidden rounded-2xl border border-emerald-200/90 bg-white shadow-sm dark:border-emerald-800/70 dark:bg-slate-900">
          <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500" />
          <div className="space-y-3.5 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <Award className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Real-World Case Reveal · True Incident Debrief
                  </p>
                  <h4 className="font-editorial mt-0.5 text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                    {caseItem.realWorldReveal.realWorldTitle}
                  </h4>
                </div>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                DECLASSIFIED AFTER SOLVE
              </span>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Solved / Handled By
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
                {caseItem.realWorldReveal.solvedBy}
              </p>
            </div>

            <div>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                What Actually Happened
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-200">
                {caseItem.realWorldReveal.whatActuallyHappened}
              </p>
              <p className="mt-2 rounded-lg border border-indigo-200/70 bg-indigo-50/60 px-3 py-2 text-xs font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
                {caseItem.upscEthicalPrinciple}
              </p>
            </div>

            {/* Verified News Article Reference */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <Newspaper className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                  <span>
                    {caseItem.realWorldReveal.newsArticle.source} ·{' '}
                    {caseItem.realWorldReveal.newsArticle.date}
                  </span>
                </span>
                {safeNewsUrl && (
                  <a
                    href={safeNewsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
                  >
                    <span>Read Verified Article</span>
                    <ExternalLink className="h-3 w-3" strokeWidth={2} />
                  </a>
                )}
              </div>
              <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                {caseItem.realWorldReveal.newsArticle.headline}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {caseItem.realWorldReveal.newsArticle.excerpt}
              </p>
            </div>
          </div>
        </article>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top PW-Style Case Files Banner */}
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Briefcase className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="hidden font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 lg:block dark:text-slate-400">
                Real-World Indian Civil Services Mystery Simulator
              </p>
              <h2 className="font-editorial text-lg font-bold tracking-tight text-[#0F172A] sm:mt-1 sm:text-2xl dark:text-white">
                Case Files · {TOTAL_MYSTERY_CASES} Real-World Cases
              </h2>
              <p className="mt-1 hidden max-w-2xl text-sm text-slate-600 lg:block dark:text-slate-400">
                Analyze chronology, statutory constraints, and field clues independently—then submit your memo or handwritten sheet to unlock AI Officer Mentor evaluation and the true real-world case outcome.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-center dark:border-slate-800 dark:bg-slate-950">
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Solved
              </p>
              <p className="font-mono-code text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
                {casesProgress.solvedIds.length} / {TOTAL_MYSTERY_CASES}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCaseBrief}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Download</span>
            </button>
          </div>
        </div>
      </section>

      {/* Progress Header & Navigation */}
      <section
        className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-white">
                Case {activeCase.index} / {TOTAL_MYSTERY_CASES}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-semibold ${difficultyChipClass(
                  activeCase.difficulty,
                )}`}
              >
                {activeCase.difficulty}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono-code text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {activeCase.domain}
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 lg:block dark:text-slate-400">
              Real-world officer name, outcome &amp; news citation stay locked until you submit your own administrative resolution.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={casesProgress.currentIndex <= 1}
              onClick={() =>
                setCasesProgress((prev) => ({
                  ...prev,
                  currentIndex: Math.max(1, prev.currentIndex - 1),
                }))
              }
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span>Prev Case</span>
            </button>
            <button
              type="button"
              disabled={casesProgress.currentIndex >= maxUnlockedCase}
              onClick={() =>
                setCasesProgress((prev) => ({
                  ...prev,
                  currentIndex: Math.min(maxUnlockedCase, prev.currentIndex + 1),
                }))
              }
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <span>Next Case</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out dark:bg-emerald-500"
              style={{ width: `${Math.max(1, casesCompletionPct)}%` }}
            />
          </div>
          <span className="shrink-0 font-mono-code text-xs font-bold text-slate-600 dark:text-slate-300">
            {casesProgress.solvedIds.length} / {TOTAL_MYSTERY_CASES} solved
          </span>
        </div>
      </section>

      {/* Mobile (< lg): 4 Step Case Dossier & Mentor Accordion */}
      <div className="space-y-2.5 lg:hidden">
        {(
          [
            { id: 'scenario', stepNum: '01', title: 'Incident Briefing & Clues' },
            { id: 'dilemma', stepNum: '02', title: 'Stakeholders & Statutory Constraints' },
            { id: 'decision', stepNum: '03', title: 'Your Officer Resolution' },
            { id: 'model', stepNum: '04', title: 'AI Mentor & Real-World Reveal' },
          ] as const
        ).map((step) => {
          const isOpen = activeMobileStep === step.id;
          return (
            <section
              key={step.id}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setActiveMobileStep(step.id)}
                aria-expanded={isOpen}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`rounded-lg px-2 py-0.5 font-mono-code text-[11px] font-bold ${
                      isOpen
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {step.stepNum}
                  </span>
                  <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {step.title}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2}
                />
              </button>

              {isOpen && (
                <div className="space-y-3.5 border-t border-slate-100 px-4 py-3.5 dark:border-slate-800">
                  {step.id === 'scenario' && (
                    <>
                      <div className="space-y-1">
                        <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                          {activeCase.roleAssigned}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-indigo-500" />
                            {activeCase.incidentLocation}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-indigo-500" />
                            {activeCase.incidentWindow}
                          </span>
                        </div>
                      </div>
                      <h3 className="font-editorial text-base font-bold text-slate-900 dark:text-white">
                        {activeCase.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {activeCase.mysteryBrief}
                      </p>
                      <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                          Chronological Timeline
                        </p>
                        <ul className="space-y-1.5 text-xs">
                          {activeCase.incidentTimeline.map((item) => (
                            <li key={item.time} className="flex items-start gap-2">
                              <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                {item.time}
                              </span>
                              <span className="text-slate-700 dark:text-slate-300">{item.event}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {renderEvidenceToggle(true)}
                      {renderEvidencePanel()}
                    </>
                  )}

                  {step.id === 'dilemma' && (
                    <div className="space-y-3">
                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500">
                          Key Stakeholders
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {activeCase.stakeholders.map((st) => (
                            <span
                              key={st}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {st}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500">
                          Statutory / Legal Framework
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                          {activeCase.legalFramework.map((law) => (
                            <li key={law}>• {law}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500">
                          Constraints &amp; Competing Pressures
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                          {[...activeCase.constraints, ...activeCase.competingPressures].map((c) => (
                            <li key={c}>• {c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {step.id === 'decision' && renderResolutionComposer(true)}

                  {step.id === 'model' && (
                    <div className="space-y-3 text-xs">
                      {isCurrentCaseSolved && activeMentorReview ? (
                        renderPostSubmissionPanels(
                          activeCase,
                          activeMentorReview,
                          savedCurrentResponse,
                        )
                      ) : (
                        <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                          Submit your own written resolution or handwritten sheet in Step 03 first to unlock your AI Officer Mentor review, step-by-step model solution, and the real-world case reveal.
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={handleDownloadCaseBrief}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white"
                      >
                        <Download className="h-4 w-4" strokeWidth={1.75} />
                        <span>Download Case Dossier PDF</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Desktop (lg+): Full Mystery Case Dossier + Resolution + Post-Submission Reveal */}
      <div className="hidden space-y-5 lg:block">
        <section
          className={`rounded-2xl border p-6 shadow-sm ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
          }`}
        >
          {/* Dossier Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {activeCase.roleAssigned}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
                  {activeCase.incidentLocation}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
                  {activeCase.incidentWindow}
                </span>
              </div>
              <h3 className="font-editorial text-xl font-bold text-[#0F172A] dark:text-white">
                {activeCase.title}
              </h3>
            </div>

            {renderEvidenceToggle(false)}
          </div>

          {showClues && <div className="mt-4">{renderEvidencePanel()}</div>}

          {/* Incident Briefing & Chronological Timeline */}
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 xl:col-span-7 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="mb-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Incident Briefing (Spoiler-Free Mystery File)
              </p>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {activeCase.mysteryBrief}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 xl:col-span-5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="mb-2 flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
                <span>Chronological Timeline</span>
              </p>
              <ul className="space-y-2 text-xs">
                {activeCase.incidentTimeline.map((item) => (
                  <li key={item.time} className="flex items-start gap-2.5">
                    <span className="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {item.time}
                    </span>
                    <span className="leading-relaxed text-slate-700 dark:text-slate-300">
                      {item.event}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Stakeholders, Legal Framework & Competing Pressures Grid */}
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Users className="h-4 w-4 text-indigo-500" strokeWidth={1.75} />
                <span>Key Stakeholders</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeCase.stakeholders.map((st) => (
                  <span
                    key={st}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    {st}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Scale className="h-4 w-4 text-sky-600 dark:text-sky-400" strokeWidth={1.75} />
                <span>Statutory Framework</span>
              </p>
              <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {activeCase.legalFramework.map((law) => (
                  <li key={law} className="flex items-start gap-1.5">
                    <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
                    <span>{law}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                <span>Constraints &amp; Pressures</span>
              </p>
              <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {[...activeCase.constraints, ...activeCase.competingPressures].map((c) => (
                  <li key={c} className="flex items-start gap-1.5">
                    <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Independent Officer Resolution & Handwritten Upload */}
          <div className="mt-5 border-t border-slate-200/70 pt-5 dark:border-slate-800">
            {renderResolutionComposer(false)}
          </div>
        </section>

        {/* Locked Post-Submission AI Mentor Review + Real-World Reveal */}
        {isCurrentCaseSolved &&
          activeMentorReview &&
          renderPostSubmissionPanels(activeCase, activeMentorReview, savedCurrentResponse)}
      </div>
    </div>
  );
}
