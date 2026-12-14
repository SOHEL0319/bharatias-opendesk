import { FormEvent, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CircleDot,
  Compass,
  ExternalLink,
  LoaderCircle,
  Radio,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { DAY_CURRICULUM, getDayCurriculum } from '../data/curriculum730';
import { MASTER_LEVEL_SPECS } from '../data/rankSystem';
import {
  ActiveStudentPresence,
  deletePodcast,
  IasPodcast,
  parseYouTubeVideoId,
  publishPodcast,
  setPodcastActive,
  StudentDirectoryRecord,
  subscribeToActiveStudents,
  subscribeToAllPodcasts,
  subscribeToStudentDirectory,
} from '../services/podcastAndPresenceService';
import {
  getTopicOverrideKey,
  resetTopicOverride,
  saveTopicOverride,
  subscribeTopicOverrides,
  TopicOverride,
} from '../services/topicOverrideService';
import {
  deleteStudentTicket,
  resolveStudentTicket,
  StudentTicket,
  StudentTicketCategory,
  StudentTicketStatus,
  subscribeToAllTickets,
} from '../services/ticketService';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeWatchUrl,
  sanitizeAssetUrl,
} from '../utils/security';

interface AdminControlModalProps {
  onClose: () => void;
  initialTopic?: { levelId: string; topicId: string; topicTitle: string } | null;
  updatedBy: string;
  darkMode?: boolean;
  onOpenDay?: (dayNumber: number) => void;
}

const ADMIN_REPLY_PRESETS: string[] = [
  'Fixed in curriculum & verified.',
  'Investigating — thank you for flagging.',
  'Resolved in latest platform update.',
];

function extractDayFromContext(context: string): number | null {
  const match = /\b(?:Day|Level|LVL)\s+(\d{1,3})\b/i.exec(context);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 730 ? parsed : null;
}

export function AdminControlModal({
  onClose,
  initialTopic = null,
  updatedBy,
  darkMode = false,
  onOpenDay,
}: AdminControlModalProps) {
  const [activeSection, setActiveSection] = useState<'inbox' | 'topics' | 'broadcast' | 'students'>(
    initialTopic ? 'topics' : 'inbox',
  );
  const [podcasts, setPodcasts] = useState<IasPodcast[]>([]);
  const [students, setStudents] = useState<ActiveStudentPresence[]>([]);
  const [directoryStudents, setDirectoryStudents] = useState<StudentDirectoryRecord[]>([]);
  const [directoryUsersNotice, setDirectoryUsersNotice] = useState<string | null>(null);
  const [directoryRefreshFn, setDirectoryRefreshFn] = useState<(() => Promise<void>) | null>(null);
  const [directorySearch, setDirectorySearch] = useState('');
  const [directoryTierFilter, setDirectoryTierFilter] = useState<'all' | 'gold' | 'platinum' | 'diamond' | 'heroic' | 'master'>('all');
  const [directorySort, setDirectorySort] = useState<'level_desc' | 'recent_desc'>('level_desc');
  const [topicOverrides, setTopicOverrides] = useState<Record<string, TopicOverride>>({});
  const [tickets, setTickets] = useState<StudentTicket[]>([]);
  const [ticketNotes, setTicketNotes] = useState<Record<string, string>>({});
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | StudentTicketStatus>('all');
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState<'all' | StudentTicketCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearSolved, setConfirmClearSolved] = useState(false);

  const [mrsLogoFailed, setMrsLogoFailed] = useState(false);
  const [opendeskLogoFailed, setOpendeskLogoFailed] = useState(false);

  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedLevelId, setSelectedLevelId] = useState(initialTopic?.levelId ?? 'day-1');
  const [selectedTopicId, setSelectedTopicId] = useState(
    initialTopic?.topicId ?? DAY_CURRICULUM[0].rotationSubjects[0]?.unitId ?? '',
  );
  const [topicVideoUrl, setTopicVideoUrl] = useState('');
  const [topicVideoTitle, setTopicVideoTitle] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookChapter, setBookChapter] = useState('');
  const [bookUrl, setBookUrl] = useState('');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const videoId = useMemo(() => {
    try {
      return youtubeUrl.trim() ? parseYouTubeVideoId(youtubeUrl) : '';
    } catch {
      return '';
    }
  }, [youtubeUrl]);

  useEffect(() => {
    const unsubscribePodcasts = subscribeToAllPodcasts(
      setPodcasts,
      (subscriptionError) => setError(subscriptionError.message),
    );
    const unsubscribeStudents = subscribeToActiveStudents(
      setStudents,
      (subscriptionError) => setError(subscriptionError.message),
    );
    const directorySub = subscribeToStudentDirectory(
      (snap) => {
        setDirectoryStudents(snap.students);
        setDirectoryUsersNotice(snap.usersReadNotice);
      },
      (subscriptionError) => setError(subscriptionError.message),
    );
    setDirectoryRefreshFn(() => directorySub.refreshUsers);
    const unsubscribeOverrides = subscribeTopicOverrides(
      setTopicOverrides,
      (subscriptionError) => setError(subscriptionError.message),
    );
    const unsubscribeTickets = subscribeToAllTickets(
      setTickets,
      (subscriptionError) => setError(subscriptionError.message),
    );
    return () => {
      unsubscribePodcasts();
      unsubscribeStudents();
      directorySub.unsubscribe();
      unsubscribeOverrides();
      unsubscribeTickets();
    };
  }, []);

  const selectedDay = selectedLevelId.startsWith('day-')
    ? Number(selectedLevelId.slice(4))
    : null;
  const selectedCurriculum = selectedDay ? getDayCurriculum(selectedDay) : null;
  const selectedMasterNumber = selectedLevelId.startsWith('master-')
    ? Number(selectedLevelId.slice(7))
    : null;
  const selectedUnit =
    selectedCurriculum?.rotationSubjects.find((unit) => unit.unitId === selectedTopicId) ?? null;
  const selectedTopicTitle =
    selectedUnit?.topicFocus ??
    (selectedMasterNumber
      ? MASTER_LEVEL_SPECS[selectedMasterNumber - 1]?.title ?? `Master Level ${selectedMasterNumber}`
      : initialTopic?.topicTitle ?? '');
  const selectedOverrideKey = getTopicOverrideKey(selectedLevelId, selectedTopicId);
  const selectedOverride = topicOverrides[selectedOverrideKey];
  const topicVideoId = useMemo(() => {
    try {
      return topicVideoUrl.trim() ? parseYouTubeVideoId(topicVideoUrl) : '';
    } catch {
      return '';
    }
  }, [topicVideoUrl]);

  const topicOptions =
    selectedCurriculum?.rotationSubjects.map((unit) => ({
      id: unit.unitId,
      title: unit.topicFocus,
    })) ??
    (selectedMasterNumber
      ? [
          {
            id: `master-${selectedMasterNumber}-full-syllabus`,
            title:
              MASTER_LEVEL_SPECS[selectedMasterNumber - 1]?.title ??
              `Master Level ${selectedMasterNumber}`,
          },
        ]
      : []);

  useEffect(() => {
    if (selectedLevelId.startsWith('master-') && !selectedTopicId.startsWith('master-')) {
      setSelectedTopicId(topicOptions[0]?.id ?? '');
      return;
    }
    if (
      selectedCurriculum &&
      !selectedCurriculum.rotationSubjects.some((unit) => unit.unitId === selectedTopicId)
    ) {
      setSelectedTopicId(topicOptions[0]?.id ?? '');
    }
  }, [selectedLevelId, selectedCurriculum, selectedTopicId, topicOptions]);

  useEffect(() => {
    setTopicVideoUrl(selectedOverride?.videoUrl ?? selectedUnit?.youtubeUrl ?? '');
    setTopicVideoTitle(selectedOverride?.videoTitle ?? selectedUnit?.youtubeTitle ?? '');
    setBookTitle(selectedOverride?.bookTitle ?? selectedUnit?.freeBookChapter ?? '');
    setBookAuthor(
      selectedOverride?.bookAuthor ??
        selectedUnit?.shortNotes.detailedStudyNote?.authoritativeCitation ??
        '',
    );
    setBookChapter(
      selectedOverride?.bookChapter ??
        (selectedUnit ? `${selectedUnit.pageRange} · ${selectedUnit.chapterProgressNote}` : ''),
    );
    setBookUrl(selectedOverride?.bookUrl ?? selectedUnit?.freeSourceUrl ?? '');
  }, [selectedLevelId, selectedTopicId, selectedOverride, selectedUnit]);

  useEffect(() => {
    if (initialTopic) setActiveSection('topics');
  }, [initialTopic]);

  const visibleStudents = students.filter((student) =>
    `${student.displayName} ${student.rollId} ${student.email}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const filteredDirectoryStudents = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    const list = directoryStudents.filter((student) => {
      if (directoryTierFilter !== 'all') {
        const tierLower = student.rankTier.toLowerCase();
        if (directoryTierFilter === 'master') {
          if (!tierLower.includes('master') && student.currentLevel <= 730) return false;
        } else if (!tierLower.includes(directoryTierFilter)) {
          return false;
        }
      }
      if (!q) return true;
      return `${student.displayName} ${student.email} ${student.rollId}`
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      if (directorySort === 'level_desc') {
        if (b.currentLevel !== a.currentLevel) return b.currentLevel - a.currentLevel;
        if (b.completedLevelsCount !== a.completedLevelsCount) {
          return b.completedLevelsCount - a.completedLevelsCount;
        }
      }
      return b.lastActiveMs - a.lastActiveMs;
    });
  }, [directoryStudents, directorySearch, directoryTierFilter, directorySort]);
  const openTicketCount = tickets.filter((ticket) => ticket.status === 'open').length;
  const inProgressTicketCount = tickets.filter((ticket) => ticket.status === 'in_progress').length;
  const solvedTicketCount = tickets.filter((ticket) => ticket.status === 'resolved').length;
  const overrideCount = Object.keys(topicOverrides).length;
  const livePodcast =
    podcasts.find((podcast) => podcast.isActive && podcast.isLive) ??
    podcasts.find((podcast) => podcast.isActive) ??
    null;

  const visibleTickets = tickets.filter((ticket) => {
    if (ticketStatusFilter !== 'all' && ticket.status !== ticketStatusFilter) return false;
    if (ticketCategoryFilter !== 'all' && ticket.category !== ticketCategoryFilter) return false;
    const q = ticketSearch.trim().toLowerCase();
    if (!q) return true;
    return `${ticket.id} ${ticket.rollId ?? ''} ${ticket.studentName} ${ticket.studentEmail} ${ticket.subject} ${ticket.description} ${ticket.pageContext}`
      .toLowerCase()
      .includes(q);
  });

  const handlePublish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await publishPodcast({ title, speaker, youtubeUrl, isLive });
      setTitle('');
      setSpeaker('');
      setYoutubeUrl('');
      setIsLive(false);
      setMessage('Podcast broadcast published to student screens.');
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : 'Podcast could not be published.');
    } finally {
      setBusy(false);
    }
  };

  const handlePodcastAction = async (action: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Podcast update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTopicOverride = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await saveTopicOverride({
        levelId: selectedLevelId,
        topicId: selectedTopicId,
        topicTitle: selectedTopicTitle,
        videoUrl: topicVideoUrl,
        videoId: topicVideoId,
        videoTitle: topicVideoTitle,
        bookTitle,
        bookAuthor,
        bookChapter,
        bookUrl,
        updatedBy,
      });
      setMessage(`Override saved for ${selectedTopicTitle}.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Topic override could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetTopicOverride = async (overrideKey = selectedOverrideKey) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await resetTopicOverride(overrideKey);
      setMessage('Topic override removed. Students will see the curriculum defaults.');
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Topic override could not be reset.');
    } finally {
      setBusy(false);
    }
  };

  const handleTicketStatus = async (ticket: StudentTicket, status: StudentTicketStatus) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await resolveStudentTicket(ticket.id, status, ticketNotes[ticket.id] ?? ticket.adminNote ?? '');
      if (status === 'resolved') {
        setMessage('Ticket marked SOLVED.');
      } else if (status === 'in_progress') {
        setMessage('Ticket moved to IN PROGRESS.');
      } else {
        setMessage('Ticket reopened to OPEN.');
      }
    } catch (ticketError) {
      setError(ticketError instanceof Error ? ticketError.message : 'Ticket status could not be updated.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTicketNote = async (ticket: StudentTicket) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await resolveStudentTicket(ticket.id, ticket.status, ticketNotes[ticket.id] ?? ticket.adminNote ?? '');
      setMessage(`Admin note saved for #TKT-${ticket.id.slice(0, 6).toUpperCase()}.`);
    } catch (ticketError) {
      setError(ticketError instanceof Error ? ticketError.message : 'Admin note could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await deleteStudentTicket(ticketId);
      setConfirmDeleteId(null);
      setMessage(`Ticket #TKT-${ticketId.slice(0, 6).toUpperCase()} deleted.`);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Ticket could not be deleted.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearSolvedTickets = async () => {
    const solvedTickets = tickets.filter((t) => t.status === 'resolved');
    if (solvedTickets.length === 0) {
      setConfirmClearSolved(false);
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await Promise.all(solvedTickets.map((t) => deleteStudentTicket(t.id)));
      setConfirmClearSolved(false);
      setMessage(`Cleared ${solvedTickets.length} solved ticket(s) from the inbox.`);
    } catch (bulkError) {
      setError(bulkError instanceof Error ? bulkError.message : 'Unable to clear solved tickets.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyReplyPreset = (ticket: StudentTicket, presetText: string) => {
    setTicketNotes((previous) => {
      const current = (previous[ticket.id] ?? ticket.adminNote ?? '').trim();
      if (!current) return { ...previous, [ticket.id]: presetText };
      if (current.includes(presetText)) return previous;
      return { ...previous, [ticket.id]: `${current}\n${presetText}` };
    });
  };

  const ticketCategoryLabel: Record<StudentTicket['category'], string> = {
    content_mistake: 'Content Mistake',
    portal_bug: 'Portal Bug',
    ai_eval_issue: 'AI Eval Issue',
    other: 'Other',
  };

  const statusMeta: Record<
    StudentTicketStatus,
    { label: string; badge: string; rail: string }
  > = {
    open: {
      label: 'OPEN',
      badge:
        'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-500/60 dark:bg-amber-950/60 dark:text-amber-300',
      rail: 'border-l-4 border-l-amber-600 dark:border-l-amber-400',
    },
    in_progress: {
      label: 'IN PROGRESS',
      badge:
        'border-sky-400 bg-sky-50 text-sky-900 dark:border-sky-500/60 dark:bg-sky-950/60 dark:text-sky-300',
      rail: 'border-l-4 border-l-sky-600 dark:border-l-sky-400',
    },
    resolved: {
      label: 'SOLVED',
      badge:
        'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-500/60 dark:bg-emerald-950/60 dark:text-emerald-300',
      rail: 'border-l-4 border-l-emerald-700 dark:border-l-emerald-500',
    },
  };

  const ledgerTabs: Array<{
    id: 'inbox' | 'topics' | 'broadcast' | 'students';
    code: string;
    label: string;
    countBadge?: number;
  }> = [
    {
      id: 'inbox',
      code: '01',
      label: 'Student Issue & Mistake Inbox',
      countBadge: openTicketCount,
    },
    {
      id: 'topics',
      code: '02',
      label: 'Topic Video & Textbook Manager',
      countBadge: overrideCount > 0 ? overrideCount : undefined,
    },
    {
      id: 'broadcast',
      code: '03',
      label: 'Podcast & Live Presence',
      countBadge: students.length > 0 ? students.length : undefined,
    },
    {
      id: 'students',
      code: '04',
      label: 'Student Level & Progress Directory',
      countBadge: directoryStudents.length > 0 ? directoryStudents.length : undefined,
    },
  ];

  const mrsLogoUrl = sanitizeAssetUrl('/mrs-logo.png');
  const opendeskLogoUrl = sanitizeAssetUrl('/ias-opendesk-logo.png');

  const cardSurface =
    'rounded-lg border border-stone-300 bg-white dark:border-slate-800 dark:bg-[#111726]';
  const inputSurface =
    'w-full rounded-md border border-stone-300 bg-[#F7F5EF] px-3 text-xs text-[#111827] placeholder:text-stone-400 outline-none focus:border-[#B45309] dark:border-slate-700 dark:bg-[#0B0F17] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-amber-400';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-desk-title"
      className={`${
        darkMode ? 'dark ' : ''
      }fixed inset-0 z-[9999] overflow-y-auto overflow-x-hidden bg-[#F7F5EF] text-[#111827] dark:bg-[#0B0F17] dark:text-[#F3F4F6]`}
    >
      {/* Prominent Company Logo & Executive Brand Header */}
      <header className="sticky top-0 z-20 border-b border-stone-300 bg-[#F7F5EF] dark:border-slate-800 dark:bg-[#0B0F17]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-500/40 bg-[#0B0F17] p-1 shadow-sm sm:h-16 sm:w-16">
              {mrsLogoUrl && !mrsLogoFailed ? (
                <img
                  src={mrsLogoUrl}
                  alt="M.R.S. — Minds Reimagining Society"
                  onError={() => setMrsLogoFailed(true)}
                  className="h-full w-full rounded-xl object-cover"
                />
              ) : (
                <span className="font-mono-code text-xs font-extrabold text-amber-300">
                  M.R.S.
                </span>
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
                M.R.S. • MINDS REIMAGINING SOCIETY
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  id="admin-desk-title"
                  className="truncate font-serif text-lg font-bold tracking-tight text-[#111827] dark:text-[#F3F4F6] sm:text-xl"
                >
                  Founder Command Suite
                </h1>
                <span className="hidden rounded border border-amber-500/35 bg-white px-2 py-0.5 font-serif text-[11px] italic text-stone-700 dark:border-amber-500/30 dark:bg-[#111726] dark:text-amber-200/90 md:inline-block">
                  &ldquo;{BRAND_TAGLINE}&rdquo;
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            {/* Co-Branded Platform Badge */}
            <div className="hidden items-center gap-2 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-[#111726] sm:inline-flex">
              {opendeskLogoUrl && !opendeskLogoFailed && (
                <img
                  src={opendeskLogoUrl}
                  alt="BharatIAS OpenDesk"
                  onError={() => setOpendeskLogoFailed(true)}
                  className="h-6 w-6 shrink-0 rounded object-contain"
                />
              )}
              <span className="font-mono-code text-[10px] font-bold text-[#111827] dark:text-slate-200">
                BharatIAS OpenDesk • UPSC Engine
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-stone-300 bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#1E293B] dark:border-amber-500/50 dark:bg-[#B45309] dark:hover:bg-amber-700"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Exit to Portal</span>
            </button>
          </div>
        </div>
      </header>

      {/* 4-Card Architectural Telemetry Ribbon */}
      <section
        aria-label="Founder Telemetry Ribbon"
        className="mx-auto max-w-7xl px-4 pt-6 sm:px-8"
      >
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {/* 1. Curriculum Matrix */}
          <div className={`${cardSurface} border-t-2 border-t-[#B45309] p-3.5 sm:p-4`}>
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Curriculum Matrix
            </p>
            <p className="mt-1 font-serif text-xl font-bold tabular-nums sm:text-2xl">
              730 Levels
            </p>
            <p className="mt-1 font-mono-code text-[10px] font-semibold text-[#B45309] dark:text-amber-400">
              2,190 Reading Units • Verified
            </p>
          </div>

          {/* 2. Support Triage Queue */}
          <button
            type="button"
            onClick={() => setActiveSection('inbox')}
            className={`${cardSurface} border-t-2 border-t-amber-600 p-3.5 text-left transition hover:border-stone-400 sm:p-4 dark:hover:border-amber-500/60`}
          >
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Support Triage Queue
            </p>
            <p className="mt-1 font-serif text-xl font-bold tabular-nums sm:text-2xl">
              {openTicketCount} Open{' '}
              <span className="text-sm font-normal text-stone-500 dark:text-slate-400">
                / {solvedTicketCount} Solved
              </span>
            </p>
            <p className="mt-1 font-mono-code text-[10px] font-semibold text-stone-600 dark:text-slate-300">
              {tickets.length} Total Reports • Click to Triage
            </p>
          </button>

          {/* 3. Student Level & Progress Roster */}
          <button
            type="button"
            onClick={() => setActiveSection('students')}
            className={`${cardSurface} border-t-2 border-t-emerald-600 p-3.5 text-left transition hover:border-stone-400 sm:p-4 dark:hover:border-emerald-500/60`}
          >
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Student Roster &amp; Levels
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
              <p className="font-serif text-xl font-bold tabular-nums sm:text-2xl">
                {students.length} Online{' '}
                <span className="text-sm font-normal text-stone-500 dark:text-slate-400">
                  / {directoryStudents.length} Tracked
                </span>
              </p>
            </div>
            <p className="mt-1 font-mono-code text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              Click to View Full Level &amp; Progress Directory
            </p>
          </button>

          {/* 4. Broadcast Channel */}
          <button
            type="button"
            onClick={() => setActiveSection('broadcast')}
            className={`${cardSurface} border-t-2 border-t-[#0F172A] p-3.5 text-left transition hover:border-stone-400 sm:p-4 dark:border-t-sky-500 dark:hover:border-sky-500/60`}
          >
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Broadcast Channel
            </p>
            <div className="mt-1 flex items-center gap-2">
              {livePodcast?.isLive ? (
                <span className="inline-flex items-center gap-1 rounded border border-rose-400 bg-rose-50 px-2 py-0.5 font-mono-code text-xs font-extrabold text-rose-800 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-600" />
                  LIVE ON AIR
                </span>
              ) : (
                <span className="inline-flex items-center rounded border border-stone-300 bg-[#F7F5EF] px-2 py-0.5 font-mono-code text-xs font-extrabold text-stone-700 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-300">
                  STANDBY
                </span>
              )}
            </div>
            <p className="mt-1.5 truncate font-mono-code text-[10px] font-semibold text-stone-600 dark:text-slate-400">
              {livePodcast
                ? `${livePodcast.speaker} — ${livePodcast.title}`
                : 'No active broadcast queued'}
            </p>
          </button>
        </div>
      </section>

      {/* Architectural Horizontal Ledger Tab Bar */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-8">
        <nav
          aria-label="Founder Command Ledger Sections"
          className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-stone-300 dark:border-slate-800"
        >
          {ledgerTabs.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#B45309] text-[#111827] dark:border-amber-400 dark:text-white'
                    : 'border-transparent text-stone-600 hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span className="font-mono-code text-[11px] font-extrabold text-[#B45309] dark:text-amber-400">
                  {tab.code} ·
                </span>
                <span>{tab.label}</span>
                {typeof tab.countBadge === 'number' && tab.countBadge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono-code text-[10px] font-extrabold leading-none ${
                      tab.id === 'inbox'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                        : 'bg-stone-200 text-stone-800 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {tab.countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Editorial Workspace */}
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-8">
        {(error || message) && (
          <div
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs font-semibold ${
              error
                ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
            }`}
            role={error ? 'alert' : 'status'}
          >
            <span>{error ?? message}</span>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMessage(null);
              }}
              aria-label="Dismiss notification"
              className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activeSection === 'students' ? (
          <section className={`${cardSurface} space-y-4 p-4 sm:p-6`}>
            <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
              <div className="min-w-0">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
                  Registered Aspirant Telemetry
                </p>
                <h2 className="mt-0.5 font-serif text-lg font-bold">
                  Student Level &amp; Progress Directory
                </h2>
                <p className="mt-1 text-xs text-stone-600 dark:text-slate-400">
                  Tracks every aspirant across active presence &amp; saved level state with live online status, tier rank, and 730-level completion progress.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 font-mono-code text-xs font-extrabold text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {students.length} Online · {directoryStudents.length} Registered
                </span>
                {directoryRefreshFn && (
                  <button
                    type="button"
                    onClick={() => void directoryRefreshFn()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-stone-300 bg-[#F7F5EF] px-3 py-1.5 text-xs font-bold text-[#111827] hover:bg-stone-200 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Refresh</span>
                  </button>
                )}
              </div>
            </div>

            {directoryUsersNotice && (
              <p className="rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                {directoryUsersNotice}
              </p>
            )}

            {/* Search, Tier Filter & Sort Controls */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <label className="relative min-w-0 flex-1 lg:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                  placeholder="Search by Name, Email, or Roll ID..."
                  className={`${inputSurface} min-h-[44px] pl-9 pr-3 text-sm`}
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'gold', 'platinum', 'diamond', 'heroic', 'master'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setDirectoryTierFilter(tier)}
                    className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-bold uppercase transition ${
                      directoryTierFilter === tier
                        ? 'border-[#B45309] bg-[#B45309] text-white'
                        : 'border-stone-300 bg-[#F7F5EF] text-stone-700 hover:bg-stone-200 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-300'
                    }`}
                  >
                    {tier === 'all' ? 'All Tiers' : tier}
                  </button>
                ))}

                <select
                  aria-label="Sort student directory"
                  value={directorySort}
                  onChange={(e) => setDirectorySort(e.target.value as 'level_desc' | 'recent_desc')}
                  className={`${inputSurface} min-h-[44px] w-full sm:w-auto`}
                >
                  <option value="level_desc">Sort: Highest Level</option>
                  <option value="recent_desc">Sort: Recently Active</option>
                </select>
              </div>
            </div>

            {/* Mobile Cards (< 768px) */}
            <div className="space-y-3 md:hidden">
              {filteredDirectoryStudents.length === 0 ? (
                <p className="rounded-lg border border-dashed border-stone-300 px-4 py-8 text-center text-xs text-stone-500 dark:border-slate-700 dark:text-slate-400">
                  No registered students match the active search/tier filter.
                </p>
              ) : (
                filteredDirectoryStudents.map((st) => (
                  <article
                    key={st.uid}
                    className="min-w-0 space-y-2.5 rounded-xl border border-stone-200 bg-[#F7F5EF] p-3.5 dark:border-slate-800 dark:bg-[#0B0F17]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#111827] dark:text-white">
                          {st.displayName}
                        </p>
                        <p className="truncate text-xs text-stone-600 dark:text-slate-400">
                          {st.email || 'Email hidden'}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                          st.isOnline
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            st.isOnline ? 'bg-emerald-500' : 'bg-stone-400'
                          }`}
                        />
                        {st.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
                      <span className="rounded border border-stone-300 bg-white px-2 py-0.5 font-bold dark:border-slate-700 dark:bg-[#111726]">
                        {st.rollId}
                      </span>
                      <span className="rounded bg-[#0F172A] px-2 py-0.5 font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                        Level {String(st.currentLevel).padStart(3, '0')} / 730
                      </span>
                      <span className="rounded border border-amber-400/50 bg-amber-50 px-2 py-0.5 font-extrabold text-[#B45309] dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                        {st.rankTier}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono-code text-[11px] font-bold">
                        <span>Completed: {st.completedLevelsCount} / 730</span>
                        <span>{st.progressPercent}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#B45309]"
                          style={{ width: `${st.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <p className="font-mono-code text-[10px] text-stone-500 dark:text-slate-400">
                      Last Active:{' '}
                      {st.lastActiveMs > 0
                        ? new Date(st.lastActiveMs).toLocaleString()
                        : 'Recorded'}
                    </p>
                  </article>
                ))
              )}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden overflow-x-auto rounded-lg border border-stone-200 md:block dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#0F172A] font-mono-code text-[10px] uppercase text-white">
                    <th className="px-3 py-2.5">Student &amp; Email</th>
                    <th className="px-3 py-2.5">Roll ID</th>
                    <th className="px-3 py-2.5">Current Level</th>
                    <th className="px-3 py-2.5">Tier</th>
                    <th className="px-3 py-2.5">Completed &amp; Progress</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Last Active</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDirectoryStudents.map((st) => (
                    <tr
                      key={st.uid}
                      className="border-b border-stone-200 odd:bg-[#F7F5EF] dark:border-slate-800 dark:odd:bg-[#0B0F17]"
                    >
                      <td className="max-w-[220px] px-3 py-2.5">
                        <p className="truncate font-bold text-[#111827] dark:text-white">
                          {st.displayName}
                        </p>
                        <p className="truncate text-[11px] text-stone-500 dark:text-slate-400">
                          {st.email || '—'}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 font-mono-code text-[11px] font-semibold">
                        {st.rollId}
                      </td>
                      <td className="px-3 py-2.5 font-mono-code font-bold tabular-nums">
                        Level {String(st.currentLevel).padStart(3, '0')} / 730
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="inline-block rounded border border-amber-400/50 bg-amber-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#B45309] dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                          {st.rankTier}
                        </span>
                      </td>
                      <td className="min-w-[170px] px-3 py-2.5">
                        <div className="flex items-center justify-between font-mono-code text-[10px] font-bold">
                          <span>{st.completedLevelsCount}/730</span>
                          <span>{st.progressPercent}%</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#B45309]"
                            style={{ width: `${st.progressPercent}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                            st.isOnline
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              st.isOnline ? 'bg-emerald-500' : 'bg-stone-400'
                            }`}
                          />
                          {st.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono-code text-[11px] text-stone-600 dark:text-slate-400">
                        {st.lastActiveMs > 0
                          ? new Date(st.lastActiveMs).toLocaleString()
                          : '—'}
                      </td>
                    </tr>
                  ))}
                  {filteredDirectoryStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-xs text-stone-500 dark:text-slate-400"
                      >
                        No registered students match the active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : activeSection === 'inbox' ? (
          <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left (8 cols): Filter Strip & Ticket Dossier Cards */}
            <div className="space-y-4 lg:col-span-8">
              {/* Inbox Telemetry & Filter Bar */}
              <div className={`${cardSurface} p-4 sm:p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
                      Student Support Ledger
                    </p>
                    <h2 className="mt-0.5 font-serif text-lg font-bold">
                      Student Issue &amp; Mistake Inbox
                    </h2>
                  </div>

                  {solvedTicketCount > 0 && (
                    <div className="flex items-center gap-2">
                      {confirmClearSolved ? (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleClearSolvedTickets()}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-rose-700 px-3 text-[11px] font-extrabold text-white hover:bg-rose-800 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Confirm Clear ({solvedTicketCount})?</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmClearSolved(false)}
                            className="min-h-9 rounded-md border border-stone-300 bg-white px-2.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmClearSolved(true)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-3 text-[11px] font-bold text-rose-800 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Clear All Solved / Spam ({solvedTicketCount})</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Status Filter Pills */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  {(
                    [
                      {
                        id: 'all',
                        label: 'All',
                        count: tickets.length,
                        activeCls:
                          'border-[#0F172A] bg-[#0F172A] text-white dark:border-amber-400 dark:bg-amber-500 dark:text-slate-950',
                        idleCls:
                          'border-stone-300 bg-[#F7F5EF] text-stone-800 hover:border-stone-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-300',
                      },
                      {
                        id: 'open',
                        label: 'Open',
                        count: openTicketCount,
                        activeCls: 'border-amber-700 bg-amber-700 text-white',
                        idleCls:
                          'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
                      },
                      {
                        id: 'in_progress',
                        label: 'In Progress',
                        count: inProgressTicketCount,
                        activeCls: 'border-sky-700 bg-sky-700 text-white',
                        idleCls:
                          'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
                      },
                      {
                        id: 'resolved',
                        label: 'Solved',
                        count: solvedTicketCount,
                        activeCls: 'border-emerald-700 bg-emerald-700 text-white',
                        idleCls:
                          'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
                      },
                    ] as const
                  ).map((pill) => {
                    const selected = ticketStatusFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setTicketStatusFilter(pill.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono-code text-[11px] font-extrabold tabular-nums transition ${
                          selected ? pill.activeCls : pill.idleCls
                        }`}
                      >
                        <span>{pill.label}</span>
                        <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px] leading-none dark:bg-white/15">
                          {pill.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search & Category Select */}
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_210px]">
                  <label className="relative block">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-stone-400 dark:text-slate-500" />
                    <input
                      value={ticketSearch}
                      onChange={(event) => setTicketSearch(event.target.value)}
                      placeholder="Search Ticket ID, Roll ID, student, subject, context..."
                      className={`${inputSurface} min-h-10 pl-9 pr-3`}
                    />
                  </label>

                  <label className="block">
                    <span className="sr-only">Filter by category</span>
                    <select
                      value={ticketCategoryFilter}
                      onChange={(event) =>
                        setTicketCategoryFilter(
                          event.target.value as 'all' | StudentTicketCategory,
                        )
                      }
                      className={`${inputSurface} min-h-10 font-semibold`}
                    >
                      <option value="all">All Categories</option>
                      <option value="content_mistake">Content Mistake</option>
                      <option value="portal_bug">Portal Bug</option>
                      <option value="ai_eval_issue">AI Eval Issue</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Ticket Cards OR Refined Editorial Empty State */}
              {visibleTickets.length === 0 ? (
                <div className={`${cardSurface} p-6 sm:p-8`}>
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="mt-3.5 font-serif text-lg font-bold">
                      {tickets.length
                        ? 'No Matching Tickets Under Active Filters'
                        : 'Inbox Clear — All Systems Nominal'}
                    </h3>
                    <p className="mt-1 max-w-md text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                      {tickets.length
                        ? 'Adjust the status pill, category dropdown, or search keywords to review archived or resolved student submissions.'
                        : 'Zero unresolved student reports are pending right now. Incoming textbook flags, AI evaluator tickets, and bug logs appear here in real time.'}
                    </p>

                    <div className="mt-5 grid w-full max-w-lg grid-cols-1 gap-2 text-left sm:grid-cols-2">
                      <div className="flex items-start gap-2 rounded-md border border-stone-200 bg-[#F7F5EF] px-3 py-2.5 text-[11px] dark:border-slate-800 dark:bg-[#0B0F17]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Zero unresolved student reports • All curriculum gates nominal</span>
                      </div>
                      <div className="flex items-start gap-2 rounded-md border border-stone-200 bg-[#F7F5EF] px-3 py-2.5 text-[11px] dark:border-slate-800 dark:bg-[#0B0F17]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Firestore ticket &amp; topic override listeners connected live</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleTickets.map((ticket) => {
                    const timestamp = ticket.createdAt?.toDate().toLocaleString() ?? 'Just now';
                    const noteValue = ticketNotes[ticket.id] ?? ticket.adminNote ?? '';
                    const ticketCode = `#TKT-${ticket.id.slice(0, 6).toUpperCase()}`;
                    const linkedDay = extractDayFromContext(ticket.pageContext);
                    const meta = statusMeta[ticket.status] ?? statusMeta.open;
                    const isConfirmingDelete = confirmDeleteId === ticket.id;

                    return (
                      <article
                        key={ticket.id}
                        className={`${cardSurface} ${meta.rail} p-4 sm:p-5`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-[#0F172A] px-2 py-0.5 font-mono-code text-[10px] font-extrabold text-amber-300">
                                {ticketCode}
                              </span>
                              {ticket.rollId && (
                                <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#B45309] dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                                  {ticket.rollId}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 rounded border border-stone-300 bg-[#F7F5EF] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#111827] dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200">
                                <CircleDot className="h-3 w-3 text-[#B45309] dark:text-amber-400" />
                                {ticketCategoryLabel[ticket.category] ?? 'Other'}
                              </span>
                              <span
                                className={`rounded border px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase ${meta.badge}`}
                              >
                                {meta.label}
                              </span>
                            </div>

                            <h3 className="mt-2 font-serif text-base font-bold">
                              {ticket.subject}
                            </h3>
                            <p className="mt-1 text-xs font-semibold text-stone-700 dark:text-slate-300">
                              {ticket.studentName}{' '}
                              <span className="font-normal text-stone-500 dark:text-slate-400">
                                · {ticket.studentEmail || 'No email attached'} · {timestamp}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Context Strip + Quick Open Day */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-stone-200 bg-[#F7F5EF] px-3 py-2 dark:border-slate-800 dark:bg-[#0B0F17]">
                          <div className="flex min-w-0 items-center gap-2 text-[11px]">
                            <Compass className="h-3.5 w-3.5 shrink-0 text-[#B45309] dark:text-amber-400" />
                            <span className="truncate font-mono-code font-semibold text-stone-700 dark:text-slate-300">
                              {ticket.pageContext}
                            </span>
                          </div>
                          {linkedDay && onOpenDay && (
                            <button
                              type="button"
                              onClick={() => onOpenDay(linkedDay)}
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#B45309]/40 bg-white px-2.5 py-1 font-mono-code text-[10px] font-extrabold text-[#B45309] transition hover:bg-amber-50 dark:border-amber-700 dark:bg-[#111726] dark:text-amber-300"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Open Level {linkedDay}</span>
                            </button>
                          )}
                        </div>

                        {/* Student Message Quote */}
                        <blockquote className="mt-3 whitespace-pre-wrap rounded-md border border-stone-200 border-l-4 border-l-[#B45309] bg-[#F7F5EF] px-3.5 py-3 text-xs leading-relaxed text-stone-800 dark:border-slate-800 dark:bg-[#0B0F17] dark:text-slate-200">
                          {ticket.description}
                        </blockquote>

                        {/* Quick-Reply Presets + Admin Note */}
                        <div className="mt-3">
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                              <Sparkles className="h-3 w-3 text-[#B45309] dark:text-amber-400" />
                              Quick Presets:
                            </span>
                            {ADMIN_REPLY_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => handleApplyReplyPreset(ticket, preset)}
                                className="rounded border border-stone-300 bg-[#F7F5EF] px-2 py-0.5 text-[10px] font-semibold text-stone-700 transition hover:border-[#B45309] hover:text-[#111827] dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-300 dark:hover:border-amber-400"
                              >
                                + {preset}
                              </button>
                            ))}
                          </div>

                          <label className="block text-[10px] font-bold uppercase tracking-wide text-stone-600 dark:text-slate-300">
                            Admin Note
                            <textarea
                              rows={2}
                              maxLength={1500}
                              value={noteValue}
                              onChange={(event) =>
                                setTicketNotes((previous) => ({
                                  ...previous,
                                  [ticket.id]: event.target.value,
                                }))
                              }
                              placeholder="Add verification remarks or resolution details..."
                              className={`${inputSurface} mt-1.5 resize-y py-2 font-normal normal-case leading-relaxed`}
                            />
                          </label>
                        </div>

                        {/* Action Toolbar */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3 dark:border-slate-800">
                          <div className="flex items-center gap-1.5">
                            {isConfirmingDelete ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteTicket(ticket.id)}
                                  className="inline-flex min-h-9 items-center gap-1 rounded-md bg-rose-700 px-3 text-[11px] font-extrabold text-white transition hover:bg-rose-800 disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Confirm Delete?</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-9 rounded-md border border-stone-300 bg-white px-2.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDeleteId(ticket.id)}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 text-[11px] font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-[#0B0F17] dark:text-rose-400 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleSaveTicketNote(ticket)}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 text-[11px] font-bold text-[#111827] transition hover:bg-stone-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
                            >
                              <Send className="h-3 w-3" />
                              <span>Save Note</span>
                            </button>

                            {(ticket.status === 'resolved' || ticket.status === 'in_progress') && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleTicketStatus(ticket, 'open')}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-45 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Reopen</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={busy || ticket.status === 'in_progress'}
                              onClick={() => void handleTicketStatus(ticket, 'in_progress')}
                              className="min-h-9 rounded-md border border-sky-300 bg-sky-50 px-3 text-[11px] font-bold text-sky-900 transition hover:bg-sky-100 disabled:opacity-45 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                            >
                              In Progress
                            </button>

                            <button
                              type="button"
                              disabled={busy || ticket.status === 'resolved'}
                              onClick={() => void handleTicketStatus(ticket, 'resolved')}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 text-[11px] font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-45"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Mark Solved</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right (4 cols): Founder Triage Protocol, SLA Guide & M.R.S. Corporate Governance Seal */}
            <aside className="space-y-4 lg:col-span-4">
              <div className={`${cardSurface} border-t-2 border-t-[#B45309] p-4 sm:p-5`}>
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
                  Operational SLA
                </p>
                <h3 className="mt-0.5 font-serif text-base font-bold">
                  Founder Triage Protocol
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                  Route every student issue cleanly so textbook fixes and platform patches deploy within the 24-hour fellowship cycle.
                </p>

                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="rounded-md border border-stone-200 bg-[#F7F5EF] p-3 dark:border-slate-800 dark:bg-[#0B0F17]">
                    <p className="font-mono-code text-[10px] font-extrabold uppercase text-[#B45309] dark:text-amber-400">
                      Content Mistake
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-700 dark:text-slate-300">
                      Use <strong>Open Level X</strong> or Tab 02 (Topic Manager) to push a live textbook/video correction, then mark <strong>SOLVED</strong>.
                    </p>
                  </div>

                  <div className="rounded-md border border-stone-200 bg-[#F7F5EF] p-3 dark:border-slate-800 dark:bg-[#0B0F17]">
                    <p className="font-mono-code text-[10px] font-extrabold uppercase text-sky-700 dark:text-sky-400">
                      Portal Bug / AI Eval Issue
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-700 dark:text-slate-300">
                      Move ticket to <strong>In Progress</strong> while inspecting logs, attach a founder note preset, and close once verified.
                    </p>
                  </div>

                  <div className="rounded-md border border-stone-200 bg-[#F7F5EF] p-3 dark:border-slate-800 dark:bg-[#0B0F17]">
                    <p className="font-mono-code text-[10px] font-extrabold uppercase text-stone-700 dark:text-slate-300">
                      Quick Action Shortcuts
                    </p>
                    <ul className="mt-1 space-y-1 font-mono-code text-[10px] text-stone-600 dark:text-slate-400">
                      <li>• Esc — Exit Founder Suite to Student Portal</li>
                      <li>• Clear Solved — 2-step batch cleanup</li>
                      <li>• Delete — Inline double-confirm protection</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* M.R.S. Corporate Governance Seal */}
              <div className={`${cardSurface} bg-[#0F172A] p-5 text-white dark:bg-[#080C15]`}>
                <div className="h-0.5 w-10 bg-amber-400/80" />
                <div className="mt-3 min-w-0">
                  <p className="font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                    M.R.S. Corporate Governance
                  </p>
                  <p className="mt-0.5 truncate font-serif text-sm font-bold text-white">
                    {COMPANY_NAME}
                  </p>
                </div>

                <p className="mt-3 font-mono-code text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                  {BRAND_PHILOSOPHY}
                </p>
                <p className="mt-1 font-serif text-xs italic text-slate-300">
                  &ldquo;{BRAND_TAGLINE}&rdquo;
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 font-mono-code text-[10px] text-slate-300">
                  <span className="truncate" title={updatedBy}>
                    Admin: {updatedBy}
                  </span>
                  <span className="shrink-0 text-emerald-300">
                    {overrideCount} Overrides
                  </span>
                </div>
              </div>
            </aside>
          </section>
        ) : activeSection === 'topics' ? (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <section className={`${cardSurface} p-4 sm:p-6`}>
              <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3.5 dark:border-slate-800">
                <BookOpen className="h-4 w-4 text-[#B45309] dark:text-amber-400" />
                <div>
                  <h2 className="font-serif text-base font-bold">
                    Topic Video &amp; Textbook Manager
                  </h2>
                  <p className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400">
                    Changes stream to student readers immediately across all 730 Levels.
                  </p>
                </div>
              </div>
              <form onSubmit={handleSaveTopicOverride} className="mt-4 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Level
                    <select
                      value={selectedLevelId}
                      onChange={(event) => {
                        setSelectedLevelId(event.target.value);
                        setSelectedTopicId('');
                      }}
                      className={`${inputSurface} mt-1.5 min-h-10 font-normal`}
                    >
                      {DAY_CURRICULUM.map((day) => (
                        <option key={day.day} value={`day-${day.day}`}>
                          Level {day.day} · {day.topicTitle}
                        </option>
                      ))}
                      {MASTER_LEVEL_SPECS.map((master) => (
                        <option key={master.masterLevel} value={`master-${master.masterLevel}`}>
                          Master {master.masterLevel}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Topic
                    <select
                      value={selectedTopicId}
                      onChange={(event) => setSelectedTopicId(event.target.value)}
                      className={`${inputSurface} mt-1.5 min-h-10 font-normal`}
                    >
                      {topicOptions.map((topic) => (
                        <option key={topic.id} value={topic.id}>
                          {topic.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="rounded-md border border-stone-200 border-l-4 border-l-[#B45309] bg-[#F7F5EF] px-3 py-2 text-xs font-bold text-[#111827] dark:border-slate-800 dark:bg-[#0B0F17] dark:text-amber-200">
                  {selectedTopicTitle || 'Select a topic'}
                </p>
                <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                  Topic Video (YouTube URL)
                  <input
                    type="url"
                    value={topicVideoUrl}
                    onChange={(event) => setTopicVideoUrl(event.target.value)}
                    placeholder="Leave blank to clear the video override"
                    className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                  />
                </label>
                {topicVideoUrl && !topicVideoId && (
                  <p className="-mt-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                    Enter a valid YouTube watch, short, live, or embed URL.
                  </p>
                )}
                {topicVideoId && (
                  <div className="overflow-hidden rounded-md border border-stone-300 bg-black dark:border-slate-700">
                    <div className="aspect-video">
                      <iframe
                        title="Topic video preview"
                        src={buildYouTubeEmbedUrl(topicVideoId) ?? undefined}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        sandbox="allow-scripts allow-same-origin allow-presentation"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}
                <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                  Custom Video Lecture Title
                  <input
                    value={topicVideoTitle}
                    onChange={(event) => setTopicVideoTitle(event.target.value)}
                    className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Prescribed Textbook Title
                    <input
                      value={bookTitle}
                      onChange={(event) => setBookTitle(event.target.value)}
                      className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Author / Source Edition
                    <input
                      value={bookAuthor}
                      onChange={(event) => setBookAuthor(event.target.value)}
                      className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                    />
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Chapter / Pages Reference
                    <input
                      value={bookChapter}
                      onChange={(event) => setBookChapter(event.target.value)}
                      className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Optional Reference Link (URL)
                    <input
                      type="url"
                      value={bookUrl}
                      onChange={(event) => setBookUrl(event.target.value)}
                      className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy || !selectedTopicId || Boolean(topicVideoUrl && !topicVideoId)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#0F172A] px-4 text-xs font-bold text-white transition hover:bg-[#1E293B] disabled:opacity-45 dark:bg-[#B45309] dark:hover:bg-amber-700"
                  >
                    {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    <span>Save Topic Override</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy || !selectedOverride}
                    onClick={() => void handleResetTopicOverride()}
                    className="inline-flex min-h-10 items-center gap-2 rounded-md border border-stone-300 bg-white px-4 text-xs font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-45 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
                  >
                    Reset to Default
                  </button>
                </div>
              </form>
            </section>

            <section className={`${cardSurface} p-4 sm:p-6`}>
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-stone-200 pb-3.5 dark:border-slate-800">
                <div>
                  <p className="font-mono-code text-[10px] font-bold uppercase text-[#B45309] dark:text-amber-400">
                    Live Sync
                  </p>
                  <h2 className="font-serif text-base font-bold">Active Custom Overrides</h2>
                </div>
                <span className="font-mono-code text-[11px] font-bold text-stone-500 dark:text-slate-400">
                  {overrideCount} total
                </span>
              </div>
              <div className="mt-3 max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
                {overrideCount === 0 && (
                  <p className="py-10 text-center text-xs text-stone-500 dark:text-slate-400">
                    No custom topic overrides yet.
                  </p>
                )}
                {Object.values(topicOverrides).map((override) => (
                  <article
                    key={override.overrideKey}
                    className="rounded-md border border-stone-200 bg-[#F7F5EF] p-3.5 dark:border-slate-800 dark:bg-[#0B0F17]"
                  >
                    <p className="text-xs font-bold">{override.topicTitle}</p>
                    <p className="mt-0.5 font-mono-code text-[10px] text-stone-500 dark:text-slate-400">
                      {override.levelId} · {override.topicId}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-stone-600 dark:text-slate-400">
                      {override.videoTitle && (
                        <span className="inline-flex items-center gap-1">
                          <Video className="h-3 w-3 text-[#B45309] dark:text-amber-400" />
                          {override.videoTitle}
                        </span>
                      )}
                      {override.bookTitle && (
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3 w-3 text-[#B45309] dark:text-amber-400" />
                          {override.bookTitle}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLevelId(override.levelId);
                          setSelectedTopicId(override.topicId);
                          setActiveSection('topics');
                        }}
                        className="min-h-8 rounded border border-stone-300 bg-white px-3 text-[10px] font-bold text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-[#111726] dark:text-slate-200"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResetTopicOverride(override.overrideKey)}
                        className="min-h-8 rounded border border-rose-300 bg-white px-3 text-[10px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-[#111726] dark:text-rose-400"
                      >
                        Reset
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
            {/* Left Column: Podcast Broadcast & Archive */}
            <section className="space-y-5">
              <div className={`${cardSurface} p-4 sm:p-6`}>
                <div className="flex items-center gap-2 border-b border-stone-200 pb-3.5 dark:border-slate-800">
                  <Radio className="h-4 w-4 text-[#B45309] dark:text-amber-400" />
                  <h2 className="font-serif text-base font-bold">Broadcast IAS Officer Podcast</h2>
                </div>
                <form onSubmit={handlePublish} className="mt-4 space-y-3.5">
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Title
                    <input
                      required
                      maxLength={140}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    Officer / Speaker Name
                    <input
                      required
                      maxLength={100}
                      value={speaker}
                      onChange={(event) => setSpeaker(event.target.value)}
                      className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-bold text-stone-700 dark:text-slate-300">
                    YouTube URL
                    <input
                      required
                      type="url"
                      value={youtubeUrl}
                      onChange={(event) => setYoutubeUrl(event.target.value)}
                      placeholder="https://youtu.be/..."
                      className={`${inputSurface} mt-1.5 min-h-10 text-sm font-normal`}
                    />
                  </label>
                  {youtubeUrl && !videoId && (
                    <p className="-mt-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                      Use a valid YouTube watch, short, live, or embed URL.
                    </p>
                  )}
                  {videoId && (
                    <div className="overflow-hidden rounded-md border border-stone-300 bg-black dark:border-slate-700">
                      <div className="aspect-video">
                        <iframe
                          title="Podcast preview"
                          src={buildYouTubeEmbedUrl(videoId) ?? undefined}
                          className="h-full w-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                          sandbox="allow-scripts allow-same-origin allow-presentation"
                          allowFullScreen
                        />
                      </div>
                      <p className="px-3 py-2 font-mono-code text-[10px] text-slate-300">
                        Preview · Video ID {videoId}
                      </p>
                    </div>
                  )}
                  <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-md border border-stone-300 bg-[#F7F5EF] px-3 text-xs font-bold text-stone-700 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200">
                    <span className="inline-flex items-center gap-2">
                      {isLive ? (
                        <Radio className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-stone-500 dark:text-slate-400" />
                      )}
                      Live Now
                    </span>
                    <input
                      type="checkbox"
                      checked={isLive}
                      onChange={(event) => setIsLive(event.target.checked)}
                      className="h-4 w-4 accent-[#B45309]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy || !videoId}
                    className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#0F172A] px-4 text-xs font-bold text-white transition hover:bg-[#1E293B] disabled:opacity-45 dark:bg-[#B45309] dark:hover:bg-amber-700"
                  >
                    {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    <span>Publish to Student Screens</span>
                  </button>
                </form>
              </div>

              <div className={`${cardSurface} p-4 sm:p-6`}>
                <h2 className="font-serif text-base font-bold">Podcast Broadcasts</h2>
                <div className="mt-3 space-y-2.5">
                  {podcasts.length === 0 && (
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      No podcast broadcasts published.
                    </p>
                  )}
                  {podcasts.map((podcast) => (
                    <article
                      key={podcast.id}
                      className="flex flex-col gap-2 rounded-md border border-stone-200 bg-[#F7F5EF] p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#0B0F17]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{podcast.title}</p>
                        <p className="mt-0.5 text-[10px] text-stone-500 dark:text-slate-400">
                          {podcast.speaker} · {podcast.isLive ? 'Live now' : 'Recorded'} ·{' '}
                          {podcast.isActive ? 'Active' : 'Archived'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <a
                          href={buildYouTubeWatchUrl(podcast.videoId) ?? undefined}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Open podcast on YouTube"
                          className="inline-flex h-9 w-9 items-center justify-center rounded border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-[#111726] dark:text-slate-200"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handlePodcastAction(
                              () => setPodcastActive(podcast.id, !podcast.isActive),
                              podcast.isActive
                                ? 'Podcast archived.'
                                : 'Podcast activated for student screens.',
                            )
                          }
                          aria-label={podcast.isActive ? 'Archive podcast' : 'Activate podcast'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111726] dark:text-slate-200"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handlePodcastAction(
                              () => deletePodcast(podcast.id),
                              'Podcast deleted.',
                            )
                          }
                          aria-label="Delete podcast"
                          className="inline-flex h-9 w-9 items-center justify-center rounded border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-[#111726] dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* Right Column: Unclipped Live Student Presence */}
            <section className={`${cardSurface} p-4 sm:p-6`}>
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 pb-3.5 dark:border-slate-800">
                <div>
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
                    Real-time Presence
                  </p>
                  <h2 className="mt-0.5 font-serif text-base font-bold">Live Student Presence</h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono-code text-xs font-extrabold tabular-nums text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  {students.length} online
                </span>
              </div>

              <label className="relative mt-3.5 block">
                <Search className="absolute left-3 top-3 h-4 w-4 text-stone-400 dark:text-slate-500" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name or roll ID"
                  className={`${inputSurface} min-h-10 pl-9 pr-3`}
                />
              </label>

              {/* Mobile Stacked Cards (< 640px) — Zero Horizontal Clipping */}
              <div className="mt-3 space-y-2 sm:hidden">
                {visibleStudents.length === 0 ? (
                  <p className="rounded-md border border-dashed border-stone-300 px-3 py-8 text-center text-xs text-stone-500 dark:border-slate-700 dark:text-slate-400">
                    {students.length
                      ? 'No students match this search.'
                      : 'No fellows active in the last 90 seconds.'}
                  </p>
                ) : (
                  visibleStudents.map((student) => (
                    <div
                      key={student.uid}
                      className="rounded-md border border-stone-200 bg-[#F7F5EF] p-3 dark:border-slate-800 dark:bg-[#0B0F17]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="min-w-0 truncate text-xs font-bold">
                          {student.displayName || 'Student'}
                        </p>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono-code text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Online
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono-code text-[10px] text-stone-600 dark:text-slate-400">
                        <span>{student.rollId || '—'}</span>
                        <span>·</span>
                        <span>LVL {student.currentDay}</span>
                        <span className="rounded border border-stone-300 bg-white px-1.5 py-0.5 text-[9px] font-extrabold text-[#111827] dark:border-slate-700 dark:bg-[#111726] dark:text-amber-300">
                          {student.rankTier}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Tablet / Desktop Unclipped Table (sm+) — Zero Horizontal Scrollbar */}
              <div className="mt-3 hidden overflow-hidden rounded-md border border-stone-200 sm:block dark:border-slate-800">
                <table className="w-full table-fixed border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="bg-[#0F172A] font-mono-code text-[10px] uppercase text-white">
                      <th className="w-[30%] px-2.5 py-2">Name</th>
                      <th className="w-[26%] px-2.5 py-2">Roll ID</th>
                      <th className="w-[12%] px-2.5 py-2">Level</th>
                      <th className="w-[18%] px-2.5 py-2">Tier</th>
                      <th className="w-[14%] px-2.5 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleStudents.map((student) => (
                      <tr
                        key={student.uid}
                        className="border-b border-stone-200 odd:bg-[#F7F5EF] dark:border-slate-800 dark:odd:bg-[#0B0F17]"
                      >
                        <td
                          className="truncate px-2.5 py-2 font-semibold"
                          title={student.displayName}
                        >
                          {student.displayName || 'Student'}
                        </td>
                        <td
                          className="truncate px-2.5 py-2 font-mono-code text-[10px]"
                          title={student.rollId}
                        >
                          {student.rollId || '—'}
                        </td>
                        <td className="px-2.5 py-2 font-mono-code font-bold tabular-nums">
                          {student.currentDay}
                        </td>
                        <td className="truncate px-2.5 py-2">
                          <span className="inline-block rounded border border-stone-300 bg-white px-1.5 py-0.5 font-mono-code text-[9px] font-bold dark:border-slate-700 dark:bg-[#111726]">
                            {student.rankTier}
                          </span>
                        </td>
                        <td className="px-2.5 py-2">
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Online
                          </span>
                        </td>
                      </tr>
                    ))}
                    {visibleStudents.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-3 py-8 text-center text-xs text-stone-500 dark:text-slate-400"
                        >
                          {students.length
                            ? 'No students match this search.'
                            : 'No fellows active in the last 90 seconds.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <p className="mt-2.5 text-[10px] text-stone-500 dark:text-slate-400">
                Online presence expires from this count after 90 seconds without a heartbeat.
              </p>
            </section>
          </div>
        )}

        {/* Institutional Ledger Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-300 pt-4 text-[11px] text-stone-600 dark:border-slate-800 dark:text-slate-400">
          <span className="font-mono-code font-bold uppercase text-[#B45309] dark:text-amber-400">
            {COMPANY_NAME}
          </span>
          <span className="font-serif italic">&ldquo;{BRAND_TAGLINE}&rdquo;</span>
          <span className="font-mono-code text-[10px]">Verified Admin: {updatedBy}</span>
        </footer>
      </main>
    </div>,
    document.body,
  );
}
