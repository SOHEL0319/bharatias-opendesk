import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  Activity,
  Archive,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Compass,
  Download,
  ExternalLink,
  LoaderCircle,
  Lock,
  Megaphone,
  Radio,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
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
import { auth, db } from '../lib/firebase';
import {
  clearLiveAnnouncement,
  deletePodcast,
  DIRECTORY_PAGE_SIZE,
  IasPodcast,
  LiveAnnouncement,
  parseYouTubeVideoId,
  publishLiveAnnouncement,
  publishPodcast,
  setPodcastActive,
  StudentDirectoryRecord,
  subscribeToAllPodcasts,
  subscribeToLiveAnnouncement,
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
  formatTicketError,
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

function formatRelativeLastActive(ms: number, isOnline: boolean): string {
  if (isOnline) return 'Online now';
  if (!ms || ms <= 0) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Last active ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Last active ${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `Last active ${diffDays}d ago`;
  return new Date(ms).toLocaleDateString();
}

function escapeCsvCell(raw: string | number): string {
  const str = String(raw ?? '');
  const formulaSafe = /^[\s\t\r]*[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

const DIRECTORY_TIER_GROUPS: Array<{
  id: 'gold' | 'platinum' | 'diamond' | 'heroic' | 'master';
  label: string;
  rangeLabel: string;
  min: number;
  max: number;
  badgeClass: string;
}> = [
  {
    id: 'gold',
    label: 'Gold',
    rangeLabel: 'Lvl 1–180',
    min: 1,
    max: 180,
    badgeClass:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
  },
  {
    id: 'platinum',
    label: 'Platinum',
    rangeLabel: 'Lvl 181–420',
    min: 181,
    max: 420,
    badgeClass:
      'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
  },
  {
    id: 'diamond',
    label: 'Diamond',
    rangeLabel: 'Lvl 421–570',
    min: 421,
    max: 570,
    badgeClass:
      'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  {
    id: 'heroic',
    label: 'Heroic',
    rangeLabel: 'Lvl 571–730',
    min: 571,
    max: 730,
    badgeClass:
      'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
  },
  {
    id: 'master',
    label: 'Master',
    rangeLabel: 'M1–M5',
    min: 731,
    max: 735,
    badgeClass:
      'border-slate-300 bg-slate-900 text-white dark:border-indigo-500/40 dark:bg-indigo-600 dark:text-white',
  },
];

function getTierBadgeStyle(tier: StudentDirectoryRecord['rankTier']): string {
  return (
    DIRECTORY_TIER_GROUPS.find((g) => g.label.toLowerCase() === tier.toLowerCase())?.badgeClass ??
    DIRECTORY_TIER_GROUPS[0].badgeClass
  );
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
  const [liveAnnouncement, setLiveAnnouncement] = useState<LiveAnnouncement | null>(null);
  const [announcementDraft, setAnnouncementDraft] = useState('');
  const [directoryStudents, setDirectoryStudents] = useState<StudentDirectoryRecord[]>([]);
  const [directoryUsersNotice, setDirectoryUsersNotice] = useState<string | null>(null);
  const [directoryHasMore, setDirectoryHasMore] = useState(false);
  const [directoryLoadingMore, setDirectoryLoadingMore] = useState(false);
  const [directoryRefreshFn, setDirectoryRefreshFn] = useState<(() => Promise<void>) | null>(null);
  const [directoryLoadMoreFn, setDirectoryLoadMoreFn] = useState<(() => Promise<void>) | null>(null);
  const [directorySearch, setDirectorySearch] = useState('');
  const [directoryStatusFilter, setDirectoryStatusFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [directoryTierFilter, setDirectoryTierFilter] = useState<'all' | 'gold' | 'platinum' | 'diamond' | 'heroic' | 'master'>('all');
  const [directorySort, setDirectorySort] = useState<'active_first' | 'level_desc' | 'level_asc' | 'recent_desc'>('active_first');
  const [selectedStudentForBreakdown, setSelectedStudentForBreakdown] = useState<StudentDirectoryRecord | null>(null);
  const [breakdownFilter, setBreakdownFilter] = useState<'all' | 'completed' | 'unlocked' | 'locked'>('all');
  const [expandedBreakdownTier, setExpandedBreakdownTier] = useState<'gold' | 'platinum' | 'diamond' | 'heroic' | 'master' | null>('gold');
  const [topicOverrides, setTopicOverrides] = useState<Record<string, TopicOverride>>({});
  const [tickets, setTickets] = useState<StudentTicket[]>([]);
  const [ticketsSyncError, setTicketsSyncError] = useState<string | null>(null);
  const [ticketNotes, setTicketNotes] = useState<Record<string, string>>({});
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | StudentTicketStatus>('all');
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState<'all' | StudentTicketCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearSolved, setConfirmClearSolved] = useState(false);

  const [quickLevelQuery, setQuickLevelQuery] = useState('');
  const [mrsLogoFailed, setMrsLogoFailed] = useState(false);
  const [opendeskLogoFailed, setOpendeskLogoFailed] = useState(false);
  const { isClosing, requestClose } = useAnimatedPresence(true, 190);
  const {
    isClosing: breakdownClosing,
    requestClose: requestBreakdownClose,
  } = useAnimatedPresence(Boolean(selectedStudentForBreakdown), 190);

  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);
  const handleCloseBreakdown = useCallback(
    () => requestBreakdownClose(() => setSelectedStudentForBreakdown(null)),
    [requestBreakdownClose],
  );

  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isLive, setIsLive] = useState(false);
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
      if (event.key === 'Escape') {
        if (selectedStudentForBreakdown) {
          handleCloseBreakdown();
          return;
        }
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleClose, handleCloseBreakdown, selectedStudentForBreakdown]);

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
    const unsubscribeAnnouncement = subscribeToLiveAnnouncement((item) => {
      setLiveAnnouncement(item);
      if (item?.text) setAnnouncementDraft(item.text);
    });
    const directorySub = subscribeToStudentDirectory(
      (snap) => {
        setDirectoryStudents(snap.students);
        setDirectoryUsersNotice(snap.usersReadNotice);
        setDirectoryHasMore(snap.hasMoreUsers);
      },
      (subscriptionError) => setError(subscriptionError.message),
    );
    setDirectoryRefreshFn(() => directorySub.refreshUsers);
    setDirectoryLoadMoreFn(() => directorySub.loadMoreUsers);
    const unsubscribeOverrides = subscribeTopicOverrides(
      setTopicOverrides,
      (subscriptionError) => setError(subscriptionError.message),
    );
    const unsubscribeTickets = subscribeToAllTickets(
      (nextTickets) => {
        setTickets(nextTickets);
        setTicketsSyncError(null);
      },
      (subscriptionError) => {
        const msg = formatTicketError(subscriptionError, 'Unable to sync support tickets.');
        setTicketsSyncError(msg);
        setError(msg);
      },
    );
    return () => {
      unsubscribePodcasts();
      unsubscribeAnnouncement();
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

  const quickSearchResults = useMemo(() => {
    const q = quickLevelQuery.trim().toLowerCase();
    if (!q) return [];
    const exactNum = Number(q.replace(/[^0-9]/g, ''));
    const byNum =
      Number.isInteger(exactNum) && exactNum >= 1 && exactNum <= 730
        ? [getDayCurriculum(exactNum)]
        : [];
    const byText = DAY_CURRICULUM.filter(
      (d) =>
        d.topicTitle.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q) ||
        d.rotationSubjects.some((u) => u.topicFocus.toLowerCase().includes(q)),
    ).slice(0, 6);
    const merged = [...byNum];
    for (const item of byText) {
      if (!merged.some((m) => m.day === item.day)) merged.push(item);
    }
    return merged.slice(0, 6);
  }, [quickLevelQuery]);

  const onlineDirectoryCount = useMemo(
    () => directoryStudents.filter((s) => s.isOnline).length,
    [directoryStudents],
  );
  const offlineDirectoryCount = Math.max(0, directoryStudents.length - onlineDirectoryCount);
  const tierDistributionCounts = useMemo(() => {
    const counts = { gold: 0, platinum: 0, diamond: 0, heroic: 0, master: 0 };
    for (const s of directoryStudents) {
      const key = s.rankTier.toLowerCase() as keyof typeof counts;
      if (key in counts) counts[key] += 1;
    }
    return counts;
  }, [directoryStudents]);

  const filteredDirectoryStudents = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    const list = directoryStudents.filter((student) => {
      if (directoryStatusFilter === 'online' && !student.isOnline) return false;
      if (directoryStatusFilter === 'offline' && student.isOnline) return false;
      if (directoryTierFilter !== 'all') {
        const tierLower = student.rankTier.toLowerCase();
        if (directoryTierFilter === 'master') {
          if (!tierLower.includes('master') && student.currentLevel <= 730) return false;
        } else if (!tierLower.includes(directoryTierFilter)) {
          return false;
        }
      }
      if (!q) return true;
      return `${student.displayName} ${student.email} ${student.rollId} ${student.currentTopicTitle}`
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      if (directorySort === 'active_first') {
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        if (b.lastActiveMs !== a.lastActiveMs) return b.lastActiveMs - a.lastActiveMs;
        return b.currentLevel - a.currentLevel;
      }
      if (directorySort === 'level_desc') {
        if (b.currentLevel !== a.currentLevel) return b.currentLevel - a.currentLevel;
        if (b.completedLevelsCount !== a.completedLevelsCount) {
          return b.completedLevelsCount - a.completedLevelsCount;
        }
        return b.lastActiveMs - a.lastActiveMs;
      }
      if (directorySort === 'level_asc') {
        if (a.currentLevel !== b.currentLevel) return a.currentLevel - b.currentLevel;
        return b.lastActiveMs - a.lastActiveMs;
      }
      return b.lastActiveMs - a.lastActiveMs;
    });
  }, [directoryStudents, directorySearch, directoryStatusFilter, directoryTierFilter, directorySort]);

  const openStudentBreakdown = (student: StudentDirectoryRecord) => {
    setSelectedStudentForBreakdown(student);
    setBreakdownFilter('all');
    const tierKey = student.rankTier.toLowerCase() as 'gold' | 'platinum' | 'diamond' | 'heroic' | 'master';
    setExpandedBreakdownTier(tierKey || 'gold');
  };

  const handleExportStudentsCsv = () => {
    const header = ['Roll ID', 'Name', 'Email', 'Tier', 'Current Level', 'Status'];
    const rows = filteredDirectoryStudents.map((st) => [
      st.rollId,
      st.displayName,
      st.email || '—',
      st.rankTier,
      st.currentLevel > 730 ? `Master ${st.currentLevel - 730}` : `Level ${st.currentLevel}`,
      st.isOnline ? 'Online' : formatRelativeLastActive(st.lastActiveMs, false),
    ]);
    const csvBody = [header, ...rows]
      .map((line) => line.map(escapeCsvCell).join(','))
      .join('\r\n');
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bharatias-student-roster-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setMessage(`Exported ${filteredDirectoryStudents.length} student record(s) to CSV.`);
  };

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

  const handlePublishAnnouncement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await publishLiveAnnouncement(announcementDraft, updatedBy);
      setLiveAnnouncement({
        text: announcementDraft.trim(),
        active: true,
        updatedBy,
        updatedAtIso: new Date().toISOString(),
      });
      setMessage(
        res.syncedToFirestore
          ? 'Live announcement banner published to Firestore.'
          : 'Live announcement saved locally (Firestore offline fallback).',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish announcement.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearAnnouncement = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await clearLiveAnnouncement(updatedBy);
      setLiveAnnouncement(null);
      setAnnouncementDraft('');
      setMessage('Live announcement banner cleared.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear announcement.');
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

  const handleJumpToLevelEditor = (levelNum: number) => {
    const clamped = Math.max(1, Math.min(730, levelNum));
    const curr = getDayCurriculum(clamped);
    setSelectedLevelId(`day-${clamped}`);
    setSelectedTopicId(curr.rotationSubjects[0]?.unitId ?? '');
    setActiveSection('topics');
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
        'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
      rail: 'border-l-4 border-l-amber-500',
    },
    in_progress: {
      label: 'IN PROGRESS',
      badge:
        'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
      rail: 'border-l-4 border-l-sky-500',
    },
    resolved: {
      label: 'SOLVED',
      badge:
        'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
      rail: 'border-l-4 border-l-emerald-500',
    },
  };

  const ledgerTabs: Array<{
    id: 'inbox' | 'topics' | 'broadcast' | 'students';
    code: string;
    label: string;
    countBadge?: string | number;
    badgeTone?: 'amber' | 'emerald' | 'neutral';
  }> = [
    {
      id: 'inbox',
      code: '01',
      label: 'Student Issue & Mistake Inbox',
      countBadge: openTicketCount > 0 ? openTicketCount : undefined,
      badgeTone: 'amber',
    },
    {
      id: 'topics',
      code: '02',
      label: 'Topic Video & Textbook Manager',
      countBadge: overrideCount > 0 ? overrideCount : undefined,
      badgeTone: 'neutral',
    },
    {
      id: 'broadcast',
      code: '03',
      label: 'IAS Officer Podcast',
      countBadge: podcasts.length > 0 ? podcasts.length : undefined,
      badgeTone: 'neutral',
    },
    {
      id: 'students',
      code: '04',
      label: 'Student Directory & Levels',
      countBadge:
        directoryStudents.length > 0
          ? `${onlineDirectoryCount} / ${directoryStudents.length} online`
          : undefined,
      badgeTone: 'emerald',
    },
  ];

  const mrsLogoUrl = sanitizeAssetUrl('/mrs-logo.png');
  const opendeskLogoUrl = sanitizeAssetUrl('/ias-opendesk-logo.png');

  const cardSurface =
    'rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900';
  const inputSurface =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-desk-title"
      className={`${
        darkMode ? 'dark ' : ''
      }${isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'} fixed inset-0 z-[9999] overflow-y-auto overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100`}
    >
      {/* Executive Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black p-0.5 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700">
              {mrsLogoUrl && !mrsLogoFailed ? (
                <img
                  src={mrsLogoUrl}
                  alt="M.R.S. — Minds Reimagining Society"
                  onError={() => setMrsLogoFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-mono-code text-[10px] font-extrabold text-white">
                  M.R.S.
                </span>
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                M.R.S. · MINDS REIMAGINING SOCIETY
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  id="admin-desk-title"
                  className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl"
                >
                  Founder Command Suite
                </h1>
                <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 md:inline-block">
                  &ldquo;{BRAND_TAGLINE}&rdquo;
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800 sm:inline-flex">
              {opendeskLogoUrl && !opendeskLogoFailed && (
                <img
                  src={opendeskLogoUrl}
                  alt="BharatIAS OpenDesk"
                  onError={() => setOpendeskLogoFailed(true)}
                  className="h-5 w-5 shrink-0 rounded-full object-cover"
                />
              )}
              <span className="font-mono-code text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                BharatIAS OpenDesk
              </span>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Exit to Portal</span>
            </button>
          </div>
        </div>
      </header>

      {/* 4 Executive KPI Cards */}
      <section aria-label="Founder Telemetry Ribbon" className="mx-auto max-w-7xl px-4 pt-6 sm:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {/* 1. Curriculum Matrix */}
          <div className={`${cardSurface} border-t-4 border-t-indigo-500 p-4`}>
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Curriculum Matrix
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">
              730 Levels
            </p>
            <p className="mt-1 font-mono-code text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              2,190 Reading Units · Verified
            </p>
          </div>

          {/* 2. Support Triage Queue */}
          <button
            type="button"
            onClick={() => setActiveSection('inbox')}
            className={`${cardSurface} border-t-4 border-t-amber-500 p-4 text-left transition hover:border-amber-300 hover:shadow-md dark:hover:border-amber-500/50`}
          >
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Support Triage Queue
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">
              {openTicketCount} Open{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                / {solvedTicketCount} Solved
              </span>
            </p>
            <p className="mt-1 font-mono-code text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {tickets.length} Total Reports · Click to Triage
            </p>
          </button>

          {/* 3. Student Directory & Levels */}
          <button
            type="button"
            onClick={() => setActiveSection('students')}
            className={`${cardSurface} border-t-4 border-t-emerald-500 p-4 text-left transition hover:border-emerald-300 hover:shadow-md dark:hover:border-emerald-500/50`}
          >
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Student Directory &amp; Levels
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
              <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">
                {onlineDirectoryCount} / {directoryStudents.length} Online
              </p>
            </div>
            <p className="mt-1 font-mono-code text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              {offlineDirectoryCount} Offline · Click for Full Roster
            </p>
          </button>

          {/* 4. Broadcast Channel */}
          <button
            type="button"
            onClick={() => setActiveSection('broadcast')}
            className={`${cardSurface} border-t-4 border-t-sky-500 p-4 text-left transition hover:border-sky-300 hover:shadow-md dark:hover:border-sky-500/50`}
          >
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Broadcast Channel
            </p>
            <div className="mt-1 flex items-center gap-2">
              {livePodcast?.isLive ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-600" />
                  LIVE ON AIR
                </span>
              ) : liveAnnouncement?.active ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  BANNER ACTIVE
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  STANDBY
                </span>
              )}
            </div>
            <p className="mt-1.5 truncate font-mono-code text-[11px] font-medium text-slate-600 dark:text-slate-400">
              {livePodcast
                ? `${livePodcast.speaker} — ${livePodcast.title}`
                : liveAnnouncement?.active
                  ? liveAnnouncement.text
                  : 'No active broadcast queued'}
            </p>
          </button>
        </div>
      </section>

      {/* Clean Slate Tab Bar with Royal Indigo Underline */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-8">
        <nav
          aria-label="Founder Command Ledger Sections"
          className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800"
        >
          {ledgerTabs.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span className="font-mono-code text-[11px] font-bold opacity-80">
                  {tab.code} ·
                </span>
                <span>{tab.label}</span>
                {tab.countBadge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold leading-none ${
                      tab.badgeTone === 'amber'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        : tab.badgeTone === 'emerald'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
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

      {/* Main Executive Workspace */}
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-8">
        {(error || message) && (
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
              error
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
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
          <section className={`${cardSurface} anim-fade-up space-y-4 p-4 sm:p-6`}>
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
              <div className="min-w-0">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Full Registered Aspirant Roster &amp; Telemetry
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                  Student Directory &amp; Levels
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Real-time presence merged with saved level progression across all registered accounts. Click any row to inspect levels &amp; scores.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportStudentsCsv}
                  disabled={filteredDirectoryStudents.length === 0}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV ({filteredDirectoryStudents.length})</span>
                </button>
                {directoryRefreshFn && (
                  <button
                    type="button"
                    onClick={() => void directoryRefreshFn()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Refresh Firestore</span>
                  </button>
                )}
              </div>
            </div>

            {directoryUsersNotice && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
                {directoryUsersNotice}
              </p>
            )}

            {/* Summary KPI Bar + Tier Distribution Pills */}
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Total Students
                    </p>
                    <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {directoryStudents.length}
                    </p>
                  </div>
                  <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div>
                    <p className="font-mono-code text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      Active Now (≤90s)
                    </p>
                    <p className="text-xl font-bold tabular-nums text-emerald-800 dark:text-emerald-200">
                      {onlineDirectoryCount}
                    </p>
                  </div>
                  <span className="h-3 w-3 animate-pulse rounded-full bg-emerald-500" />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Offline / Inactive
                    </p>
                    <p className="text-xl font-bold tabular-nums text-slate-700 dark:text-slate-200">
                      {offlineDirectoryCount}
                    </p>
                  </div>
                  <span className="h-3 w-3 rounded-full bg-slate-400 dark:bg-slate-600" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="mr-1 font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Tier Distribution:
                </span>
                {DIRECTORY_TIER_GROUPS.map((tg) => {
                  const cnt = tierDistributionCounts[tg.id];
                  const active = directoryTierFilter === tg.id;
                  return (
                    <button
                      key={tg.id}
                      type="button"
                      onClick={() =>
                        setDirectoryTierFilter((prev) => (prev === tg.id ? 'all' : tg.id))
                      }
                      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 font-mono-code text-[10px] font-bold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : tg.badgeClass
                      }`}
                    >
                      <span>
                        {tg.label} ({tg.rangeLabel})
                      </span>
                      <span className="rounded-full bg-black/10 px-1.5 py-px font-extrabold dark:bg-white/15">
                        {cnt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search & Multi-Filter Controls */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <label className="relative min-w-0 flex-1 lg:max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={directorySearch}
                    onChange={(e) => setDirectorySearch(e.target.value)}
                    placeholder="Search by Name, Email, or Roll ID (e.g. IAS-2026-...)"
                    className={`${inputSurface} h-10 pl-9 pr-3 text-sm`}
                  />
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Status:
                  </span>
                  {(
                    [
                      { id: 'all', label: `All (${directoryStudents.length})` },
                      { id: 'online', label: `Active (${onlineDirectoryCount})` },
                      { id: 'offline', label: `Inactive (${offlineDirectoryCount})` },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setDirectoryStatusFilter(st.id)}
                      className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                        directoryStatusFilter === st.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Tier / Level:
                  </span>
                  <select
                    aria-label="Filter students by tier or level range"
                    value={directoryTierFilter}
                    onChange={(e) =>
                      setDirectoryTierFilter(
                        e.target.value as 'all' | 'gold' | 'platinum' | 'diamond' | 'heroic' | 'master',
                      )
                    }
                    className={`${inputSurface} h-10 w-full sm:w-auto`}
                  >
                    <option value="all">All Tiers (Lvl 1–730 + Master)</option>
                    <option value="gold">Gold (Lvl 1–180)</option>
                    <option value="platinum">Platinum (Lvl 181–420)</option>
                    <option value="diamond">Diamond (Lvl 421–570)</option>
                    <option value="heroic">Heroic (Lvl 571–730)</option>
                    <option value="master">Master (M1–M5)</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Sort By:
                  </span>
                  <select
                    aria-label="Sort student directory"
                    value={directorySort}
                    onChange={(e) =>
                      setDirectorySort(
                        e.target.value as 'active_first' | 'level_desc' | 'level_asc' | 'recent_desc',
                      )
                    }
                    className={`${inputSurface} h-10 w-full sm:w-auto`}
                  >
                    <option value="active_first">Active First</option>
                    <option value="level_desc">Highest Level</option>
                    <option value="level_asc">Lowest Level</option>
                    <option value="recent_desc">Recently Seen</option>
                  </select>
                  <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Showing {filteredDirectoryStudents.length} of {directoryStudents.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="space-y-3 md:hidden">
              {filteredDirectoryStudents.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No registered students match the active search or filters.
                </p>
              ) : (
                filteredDirectoryStudents.map((st) => {
                  const levelLabel =
                    st.currentLevel > 730
                      ? `Master ${st.currentLevel - 730}`
                      : `Level ${st.currentLevel} / 730`;
                  return (
                    <button
                      key={st.uid}
                      type="button"
                      onClick={() => openStudentBreakdown(st)}
                      className="block w-full min-w-0 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {st.displayName}
                          </p>
                          <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                            {st.email || 'Email hidden'}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                            st.isOnline
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              st.isOnline ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {st.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 font-mono-code text-[11px]">
                        <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-bold dark:border-slate-700 dark:bg-slate-900">
                          {st.rollId}
                        </span>
                        <span className="rounded bg-indigo-600 px-2 py-0.5 font-bold text-white">
                          {levelLabel}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 font-extrabold uppercase ${getTierBadgeStyle(st.rankTier)}`}
                        >
                          {st.rankTier}
                        </span>
                      </div>

                      <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                        Topic: {st.currentTopicTitle}
                      </p>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono-code text-[11px] font-bold">
                          <span>Completed: {st.completedLevelsCount} / 730</span>
                          <span>{st.progressPercent}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all duration-700 ease-out"
                            style={{ width: `${st.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                        <span>{formatRelativeLastActive(st.lastActiveMs, st.isOnline)}</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          Tap for Level Breakdown →
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto rounded-xl border border-slate-200/80 md:block dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-100 font-mono-code text-[10px] uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <th className="px-3.5 py-3">Name &amp; Email</th>
                    <th className="px-3.5 py-3">Roll ID</th>
                    <th className="px-3.5 py-3">Current Level &amp; Progress</th>
                    <th className="px-3.5 py-3">Tier</th>
                    <th className="px-3.5 py-3">Status &amp; Last Active</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDirectoryStudents.map((st) => {
                    const levelLabel =
                      st.currentLevel > 730
                        ? `Master ${st.currentLevel - 730}`
                        : `Level ${st.currentLevel}`;
                    return (
                      <tr
                        key={st.uid}
                        onClick={() => openStudentBreakdown(st)}
                        className="cursor-pointer border-b border-slate-200/70 transition odd:bg-slate-50/50 hover:bg-indigo-50/50 dark:border-slate-800 dark:odd:bg-slate-900 dark:hover:bg-indigo-500/10"
                      >
                        <td className="max-w-[240px] px-3.5 py-3">
                          <p className="truncate font-bold text-slate-900 dark:text-white">
                            {st.displayName}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {st.email || '—'}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-3">
                          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono-code text-[11px] font-bold dark:border-slate-700 dark:bg-slate-800">
                            {st.rollId}
                          </span>
                        </td>
                        <td className="min-w-[230px] px-3.5 py-3">
                          <div className="flex items-center justify-between gap-2 font-mono-code text-[11px] font-bold">
                            <span className="text-indigo-600 dark:text-indigo-400">
                              {levelLabel}
                            </span>
                            <span className="text-slate-600 dark:text-slate-300">
                              {st.completedLevelsCount}/730 ({st.progressPercent}%)
                            </span>
                          </div>
                          <p
                            className="mt-0.5 max-w-[250px] truncate text-[11px] text-slate-600 dark:text-slate-400"
                            title={st.currentTopicTitle}
                          >
                            {st.currentTopicTitle}
                          </p>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-indigo-600 transition-all duration-700 ease-out"
                              style={{ width: `${st.progressPercent}%` }}
                            />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-3">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase ${getTierBadgeStyle(st.rankTier)}`}
                          >
                            {st.rankTier}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-3">
                          <div className="flex flex-col gap-0.5">
                            <span
                              className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                                st.isOnline
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  st.isOnline ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'
                                }`}
                              />
                              {st.isOnline ? 'Online' : 'Offline'}
                            </span>
                            <span className="font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                              {formatRelativeLastActive(st.lastActiveMs, st.isOnline)}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredDirectoryStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                      >
                        No registered students match the active search or filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {directoryHasMore && directoryLoadMoreFn && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
                <span className="font-mono-code text-[11px] text-slate-600 dark:text-slate-400">
                  Loaded {directoryStudents.length} student record{directoryStudents.length === 1 ? '' : 's'} (batch size {DIRECTORY_PAGE_SIZE})
                </span>
                <button
                  type="button"
                  disabled={directoryLoadingMore}
                  onClick={() => {
                    setDirectoryLoadingMore(true);
                    void directoryLoadMoreFn().finally(() => setDirectoryLoadingMore(false));
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {directoryLoadingMore ? (
                    <>
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      <span>Loading more…</span>
                    </>
                  ) : (
                    <span>Load More Students (+{DIRECTORY_PAGE_SIZE})</span>
                  )}
                </button>
              </div>
            )}
          </section>
        ) : activeSection === 'inbox' ? (
          <section className="anim-fade-up grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left (8 cols): Filter Strip & Ticket Cards */}
            <div className="space-y-4 lg:col-span-8">
              <div className={`${cardSurface} p-4 sm:p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Student Support Ledger
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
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
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Confirm Clear ({solvedTicketCount})?</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmClearSolved(false)}
                            className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmClearSolved(true)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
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
                        activeCls: 'border-indigo-600 bg-indigo-600 text-white',
                        idleCls:
                          'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                      },
                      {
                        id: 'open',
                        label: 'Open',
                        count: openTicketCount,
                        activeCls: 'border-amber-600 bg-amber-600 text-white',
                        idleCls:
                          'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
                      },
                      {
                        id: 'in_progress',
                        label: 'In Progress',
                        count: inProgressTicketCount,
                        activeCls: 'border-sky-600 bg-sky-600 text-white',
                        idleCls:
                          'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
                      },
                      {
                        id: 'resolved',
                        label: 'Solved',
                        count: solvedTicketCount,
                        activeCls: 'border-emerald-600 bg-emerald-600 text-white',
                        idleCls:
                          'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
                      },
                    ] as const
                  ).map((pill) => {
                    const selected = ticketStatusFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setTicketStatusFilter(pill.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono-code text-[11px] font-bold tabular-nums transition ${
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
                    <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      value={ticketSearch}
                      onChange={(event) => setTicketSearch(event.target.value)}
                      placeholder="Search Ticket ID, Roll ID, student, subject, context..."
                      className={`${inputSurface} h-10 pl-9 pr-3`}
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
                      className={`${inputSurface} h-10 font-semibold`}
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

              {ticketsSyncError && (
                <div
                  role="alert"
                  className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
                >
                  Support inbox live-sync error: {ticketsSyncError}
                </div>
              )}

              {visibleTickets.length === 0 ? (
                <div className={`${cardSurface} p-6 sm:p-8`}>
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="mt-3.5 text-lg font-bold text-slate-900 dark:text-white">
                      {tickets.length
                        ? 'No Matching Tickets Under Active Filters'
                        : 'Inbox Clear — All Systems Nominal'}
                    </h3>
                    <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {tickets.length
                        ? 'Adjust the status pill, category dropdown, or search keywords to review archived or resolved student submissions.'
                        : 'Zero unresolved student reports are pending right now. Incoming textbook flags, AI evaluator tickets, and bug logs appear here in real time.'}
                    </p>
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
                              <span className="rounded bg-indigo-600 px-2 py-0.5 font-mono-code text-[10px] font-bold text-white">
                                {ticketCode}
                              </span>
                              {ticket.rollId && (
                                <span className="rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                                  {ticket.rollId}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                <CircleDot className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                                {ticketCategoryLabel[ticket.category] ?? 'Other'}
                              </span>
                              <span
                                className={`rounded border px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${meta.badge}`}
                              >
                                {meta.label}
                              </span>
                            </div>

                            <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                              {ticket.subject}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                              {ticket.studentName}{' '}
                              <span className="font-normal text-slate-500 dark:text-slate-400">
                                · {ticket.studentEmail || 'No email attached'} · {timestamp}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                          <div className="flex min-w-0 items-center gap-2 text-[11px]">
                            <Compass className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                            <span className="truncate font-mono-code font-medium text-slate-700 dark:text-slate-300">
                              {ticket.pageContext}
                            </span>
                          </div>
                          {linkedDay && onOpenDay && (
                            <button
                              type="button"
                              onClick={() => onOpenDay(linkedDay)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-mono-code text-[10px] font-bold text-indigo-600 transition hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Open Level {linkedDay}</span>
                            </button>
                          )}
                        </div>

                        <blockquote className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 border-l-4 border-l-indigo-500 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:border-l-indigo-400 dark:bg-slate-800/50 dark:text-slate-200">
                          {ticket.description}
                        </blockquote>

                        <div className="mt-3">
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              <Sparkles className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                              Quick Presets:
                            </span>
                            {ADMIN_REPLY_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => handleApplyReplyPreset(ticket, preset)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              >
                                + {preset}
                              </button>
                            ))}
                          </div>

                          <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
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

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                          <div className="flex items-center gap-1.5">
                            {isConfirmingDelete ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteTicket(ticket.id)}
                                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-rose-600 px-3 text-[11px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Confirm Delete?</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDeleteId(ticket.id)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400"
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
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <Send className="h-3 w-3" />
                              <span>Save Note</span>
                            </button>

                            {(ticket.status === 'resolved' || ticket.status === 'in_progress') && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleTicketStatus(ticket, 'open')}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-45 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Reopen</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={busy || ticket.status === 'in_progress'}
                              onClick={() => void handleTicketStatus(ticket, 'in_progress')}
                              className="h-9 rounded-xl border border-sky-200 bg-sky-50 px-3 text-[11px] font-semibold text-sky-800 transition hover:bg-sky-100 disabled:opacity-45 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300"
                            >
                              In Progress
                            </button>

                            <button
                              type="button"
                              disabled={busy || ticket.status === 'resolved'}
                              onClick={() => void handleTicketStatus(ticket, 'resolved')}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-45"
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

            {/* Right Rail (4 cols): Platform Health & Snapshot + Quick Level Jump + Operational SLA */}
            <aside className="space-y-4 lg:col-span-4">
              {/* Tool 2: Platform Health & Snapshot Card */}
              <div className={`${cardSurface} border-t-4 border-t-emerald-500 p-4 sm:p-5`}>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Platform Health &amp; Snapshot
                  </h3>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                    <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Firestore Listener
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                      <span className={`h-2 w-2 rounded-full ${db ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      {db ? 'Connected' : 'Offline'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                    <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Auth Service
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {auth?.currentUser ? 'Verified' : 'Standby'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                    <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Tickets Solved
                    </p>
                    <p className="mt-1 font-mono-code font-bold text-slate-900 dark:text-white">
                      {solvedTicketCount} Resolved
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                    <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Curriculum Units
                    </p>
                    <p className="mt-1 font-mono-code font-bold text-slate-900 dark:text-white">
                      2,190 Verified
                    </p>
                  </div>
                </div>
              </div>

              {/* Tool 4: Quick Level Jump / Content Search */}
              <div className={`${cardSurface} border-t-4 border-t-indigo-500 p-4 sm:p-5`}>
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Instant Content Override
                </p>
                <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                  Quick Level Jump (1–730)
                </h3>
                <div className="mt-2.5 flex gap-2">
                  <input
                    value={quickLevelQuery}
                    onChange={(e) => setQuickLevelQuery(e.target.value)}
                    placeholder="Level # (e.g. 42) or topic..."
                    className={`${inputSurface} h-9 flex-1`}
                  />
                </div>
                {quickSearchResults.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5">
                    {quickSearchResults.map((day) => (
                      <li key={day.day}>
                        <button
                          type="button"
                          onClick={() => handleJumpToLevelEditor(day.day)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-left text-xs transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-indigo-500/40"
                        >
                          <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                            L{day.day} · {day.topicTitle}
                          </span>
                          <span className="shrink-0 font-mono-code text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                            Edit →
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Operational SLA */}
              <div className={`${cardSurface} p-4 sm:p-5`}>
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Operational SLA
                </p>
                <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                  Founder Triage Protocol
                </h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                      Content Mistake
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      Use <strong>Open Level X</strong> or Tab 02 to push a live textbook/video correction, then mark <strong>SOLVED</strong>.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <p className="font-mono-code text-[10px] font-bold uppercase text-sky-700 dark:text-sky-400">
                      Portal Bug / AI Eval Issue
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      Move ticket to <strong>In Progress</strong> while inspecting logs, attach a note preset, and resolve once verified.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </section>
        ) : activeSection === 'topics' ? (
          <div className="anim-fade-up grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <section className={`${cardSurface} p-4 sm:p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Topic Video &amp; Textbook Manager
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Changes stream to student readers immediately across all 730 Levels.
                    </p>
                  </div>
                </div>

                {/* Quick Level Jump inside Tab 02 */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={730}
                    value={quickLevelQuery}
                    onChange={(e) => setQuickLevelQuery(e.target.value)}
                    placeholder="Jump L1–730"
                    className={`${inputSurface} h-9 w-28`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const n = Number(quickLevelQuery);
                      if (Number.isInteger(n) && n >= 1 && n <= 730) {
                        handleJumpToLevelEditor(n);
                      }
                    }}
                    className="h-9 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Go
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveTopicOverride} className="mt-4 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Level
                    <select
                      value={selectedLevelId}
                      onChange={(event) => {
                        setSelectedLevelId(event.target.value);
                        setSelectedTopicId('');
                      }}
                      className={`${inputSurface} mt-1.5 h-10 font-normal`}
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Topic
                    <select
                      value={selectedTopicId}
                      onChange={(event) => setSelectedTopicId(event.target.value)}
                      className={`${inputSurface} mt-1.5 h-10 font-normal`}
                    >
                      {topicOptions.map((topic) => (
                        <option key={topic.id} value={topic.id}>
                          {topic.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="rounded-xl border border-slate-200 border-l-4 border-l-indigo-500 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-800 dark:border-l-indigo-400 dark:bg-slate-800/50 dark:text-slate-100">
                  {selectedTopicTitle || 'Select a topic'}
                </p>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Topic Video (YouTube URL)
                  <input
                    type="url"
                    value={topicVideoUrl}
                    onChange={(event) => setTopicVideoUrl(event.target.value)}
                    placeholder="Leave blank to clear the video override"
                    className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                  />
                </label>
                {topicVideoUrl && !topicVideoId && (
                  <p className="-mt-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                    Enter a valid YouTube watch, short, live, or embed URL.
                  </p>
                )}
                {topicVideoId && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-700">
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
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Custom Video Lecture Title
                  <input
                    value={topicVideoTitle}
                    onChange={(event) => setTopicVideoTitle(event.target.value)}
                    className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Prescribed Textbook Title
                    <input
                      value={bookTitle}
                      onChange={(event) => setBookTitle(event.target.value)}
                      className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Author / Source Edition
                    <input
                      value={bookAuthor}
                      onChange={(event) => setBookAuthor(event.target.value)}
                      className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                    />
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Chapter / Pages Reference
                    <input
                      value={bookChapter}
                      onChange={(event) => setBookChapter(event.target.value)}
                      className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Optional Reference Link (URL)
                    <input
                      type="url"
                      value={bookUrl}
                      onChange={(event) => setBookUrl(event.target.value)}
                      className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy || !selectedTopicId || Boolean(topicVideoUrl && !topicVideoId)}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-45"
                  >
                    {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    <span>Save Topic Override</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy || !selectedOverride}
                    onClick={() => void handleResetTopicOverride()}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Reset to Default
                  </button>
                </div>
              </form>
            </section>

            <section className={`${cardSurface} p-4 sm:p-6`}>
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <div>
                  <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                    Live Sync
                  </p>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Active Custom Overrides
                  </h2>
                </div>
                <span className="font-mono-code text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {overrideCount} total
                </span>
              </div>
              <div className="mt-3 max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
                {overrideCount === 0 && (
                  <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    No custom topic overrides yet.
                  </p>
                )}
                {Object.values(topicOverrides).map((override) => (
                  <article
                    key={override.overrideKey}
                    className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{override.topicTitle}</p>
                    <p className="mt-0.5 font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                      {override.levelId} · {override.topicId}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-600 dark:text-slate-400">
                      {override.videoTitle && (
                        <span className="inline-flex items-center gap-1">
                          <Video className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                          {override.videoTitle}
                        </span>
                      )}
                      {override.bookTitle && (
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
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
                        className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResetTopicOverride(override.overrideKey)}
                        className="h-8 rounded-lg border border-rose-200 bg-white px-3 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400"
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
          /* Tab 03 · Broadcast Studio + Quick Broadcast Composer */
          <div className="anim-fade-up grid gap-5 lg:grid-cols-2">
            <section className={`${cardSurface} p-4 sm:p-6`}>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <Radio className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Broadcast IAS Officer Podcast
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Publish live or recorded officer sessions directly to aspirant desks.
                  </p>
                </div>
              </div>
              <form onSubmit={handlePublish} className="mt-4 space-y-3.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Title
                  <input
                    required
                    maxLength={140}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Officer / Speaker Name
                  <input
                    required
                    maxLength={100}
                    value={speaker}
                    onChange={(event) => setSpeaker(event.target.value)}
                    className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  YouTube URL
                  <input
                    required
                    type="url"
                    value={youtubeUrl}
                    onChange={(event) => setYoutubeUrl(event.target.value)}
                    placeholder="https://youtu.be/..."
                    className={`${inputSurface} mt-1.5 h-10 text-sm font-normal`}
                  />
                </label>
                {youtubeUrl && !videoId && (
                  <p className="-mt-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                    Use a valid YouTube watch, short, live, or embed URL.
                  </p>
                )}
                {videoId && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-700">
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
                <label className="flex h-10 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <span className="inline-flex items-center gap-2">
                    {isLive ? (
                      <Radio className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    )}
                    Live Now
                  </span>
                  <input
                    type="checkbox"
                    checked={isLive}
                    onChange={(event) => setIsLive(event.target.checked)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy || !videoId}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-45 sm:w-auto"
                >
                  {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  <span>Publish to Student Screens</span>
                </button>
              </form>
            </section>

            <div className="space-y-5">
              {/* Tool 1: Quick Broadcast Composer */}
              <section className={`${cardSurface} border-t-4 border-t-indigo-500 p-4 sm:p-6`}>
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <Megaphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Quick Broadcast Composer
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Publish or clear a live portal announcement banner across student study desks.
                    </p>
                  </div>
                </div>

                <form onSubmit={handlePublishAnnouncement} className="mt-3.5 space-y-3">
                  <textarea
                    rows={3}
                    maxLength={280}
                    value={announcementDraft}
                    onChange={(e) => setAnnouncementDraft(e.target.value)}
                    placeholder="e.g., Live Constitutional Law session at 7:00 PM IST today — check Interview & Mains Desk!"
                    className={`${inputSurface} resize-y py-2.5 leading-relaxed`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="submit"
                      disabled={busy || !announcementDraft.trim()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-45"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Publish Live Banner</span>
                    </button>
                    {liveAnnouncement?.active && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleClearAnnouncement()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Clear Banner</span>
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className={`${cardSurface} p-4 sm:p-6`}>
                <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                  <div>
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Broadcast History
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                      Podcast Broadcasts
                    </h2>
                  </div>
                  <span className="font-mono-code text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {podcasts.length} total
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {podcasts.length === 0 && (
                    <p className="rounded-xl border border-dashed border-slate-300 px-3 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      No podcast broadcasts published.
                    </p>
                  )}
                  {podcasts.map((podcast) => (
                    <article
                      key={podcast.id}
                      className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{podcast.title}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                          {podcast.speaker} · {podcast.isLive ? 'Live now' : 'Recorded'} ·{' '}
                          {podcast.isActive ? 'Active' : 'Archived'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <a
                          href={buildYouTubeWatchUrl(podcast.videoId) ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open podcast on YouTube"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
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
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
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
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* Clickable Student Level Breakdown Drawer/Modal */}
        {selectedStudentForBreakdown && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Level Breakdown for ${selectedStudentForBreakdown.displayName}`}
            className={`${breakdownClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'} fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs`}
            onClick={handleCloseBreakdown}
          >
            <div
              className={`${breakdownClosing ? 'anim-modal-out' : 'anim-modal-in'} relative max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-5xl overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-code text-[10px] font-bold dark:border-slate-700 dark:bg-slate-800">
                      {selectedStudentForBreakdown.rollId}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase ${getTierBadgeStyle(selectedStudentForBreakdown.rankTier)}`}
                    >
                      {selectedStudentForBreakdown.rankTier}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                        selectedStudentForBreakdown.isOnline
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {selectedStudentForBreakdown.isOnline
                        ? 'Online now'
                        : formatRelativeLastActive(selectedStudentForBreakdown.lastActiveMs, false)}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate text-lg font-bold text-slate-900 dark:text-white">
                    {selectedStudentForBreakdown.displayName} — Level Progression Breakdown
                  </h3>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {selectedStudentForBreakdown.email || 'Registered Aspirant'} · Current: Level{' '}
                    {selectedStudentForBreakdown.currentLevel > 730
                      ? `Master ${selectedStudentForBreakdown.currentLevel - 730}`
                      : `${selectedStudentForBreakdown.currentLevel} / 730`}{' '}
                    · Completed: {selectedStudentForBreakdown.completedLevelsCount}/730 (
                    {selectedStudentForBreakdown.progressPercent}%)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseBreakdown}
                  aria-label="Close student level breakdown"
                  className="btn-close-spin inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All Levels (1–730 + M1–M5)' },
                        { id: 'completed', label: 'Completed (65%+ Cleared)' },
                        { id: 'unlocked', label: 'Current Unlocked' },
                        { id: 'locked', label: 'Locked' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setBreakdownFilter(f.id)}
                        className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                          breakdownFilter === f.id
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    Pass Threshold: ≥65%
                  </span>
                </div>

                <div className="space-y-3">
                  {DIRECTORY_TIER_GROUPS.map((tg) => {
                    const isExpanded = expandedBreakdownTier === tg.id;
                    const completedSet = new Set(selectedStudentForBreakdown.completedDays);
                    const tierLevels: Array<{
                      lvlNum: number;
                      label: string;
                      status: 'completed' | 'unlocked' | 'locked';
                      scorePercent?: number;
                    }> = [];

                    for (let n = tg.min; n <= tg.max; n += 1) {
                      let status: 'completed' | 'unlocked' | 'locked' = 'locked';
                      let scorePercent: number | undefined;
                      if (n <= 730) {
                        const dp = selectedStudentForBreakdown.dayProgress[n];
                        const isDone = Boolean(dp?.completed || completedSet.has(n));
                        if (isDone) {
                          status = 'completed';
                          scorePercent = dp?.bestScorePercent;
                        } else if (n <= selectedStudentForBreakdown.unlockedUpToDay) {
                          status = 'unlocked';
                          scorePercent = dp?.bestScorePercent;
                        }
                      } else {
                        const masterIdx = n - 730;
                        if (masterIdx <= selectedStudentForBreakdown.unlockedMasterLevel) {
                          status = 'unlocked';
                        }
                      }

                      if (breakdownFilter === 'all' || breakdownFilter === status) {
                        tierLevels.push({
                          lvlNum: n,
                          label: n > 730 ? `M${n - 730}` : `${n}`,
                          status,
                          scorePercent,
                        });
                      }
                    }

                    const tierCompletedCount = tierLevels.filter(
                      (x) => x.status === 'completed',
                    ).length;

                    return (
                      <div
                        key={tg.id}
                        className="overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBreakdownTier((prev) => (prev === tg.id ? null : tg.id))
                          }
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded border px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase ${tg.badgeClass}`}
                            >
                              {tg.label}
                            </span>
                            <span className="font-mono-code text-xs font-bold">
                              {tg.rangeLabel}
                            </span>
                            <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                              ({tierLevels.length} shown · {tierCompletedCount} cleared)
                            </span>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        <div
                          className="anim-accordion"
                          data-open={isExpanded ? 'true' : 'false'}
                          aria-hidden={!isExpanded}
                        >
                          <div className="anim-accordion-inner">
                            <div className="border-t border-slate-100 p-3 sm:p-4 dark:border-slate-800">
                              {tierLevels.length === 0 ? (
                                <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                                  No levels in {tg.label} match &ldquo;{breakdownFilter}&rdquo;.
                                </p>
                              ) : (
                                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-9 lg:grid-cols-10">
                                  {tierLevels.map((item) => (
                                    <div
                                      key={item.lvlNum}
                                      title={
                                        item.lvlNum > 730
                                          ? `Master Level ${item.lvlNum - 730}`
                                          : getDayCurriculum(item.lvlNum).topicTitle
                                      }
                                      className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center font-mono-code text-[10px] ${
                                        item.status === 'completed'
                                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                                          : item.status === 'unlocked'
                                            ? 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200'
                                            : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-600'
                                      }`}
                                    >
                                      <span className="font-extrabold">
                                        {item.lvlNum > 730 ? item.label : `L${item.label}`}
                                      </span>
                                      {item.status === 'completed' ? (
                                        <span className="mt-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                          {typeof item.scorePercent === 'number' && item.scorePercent > 0
                                            ? `${Math.round(item.scorePercent)}% ✓`
                                            : 'Cleared ✓'}
                                        </span>
                                      ) : item.status === 'unlocked' ? (
                                        <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-bold text-indigo-600 dark:text-indigo-300">
                                          <Award className="h-2.5 w-2.5" /> Open
                                        </span>
                                      ) : (
                                        <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px]">
                                          <Lock className="h-2.5 w-2.5" />
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Executive Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span className="font-mono-code font-bold uppercase text-indigo-600 dark:text-indigo-400">
            {COMPANY_NAME} · {BRAND_PHILOSOPHY}
          </span>
          <span className="italic">&ldquo;{BRAND_TAGLINE}&rdquo;</span>
          <span className="font-mono-code text-[10px]">Verified Admin: {updatedBy}</span>
        </footer>
      </main>
    </div>,
    document.body,
  );
}
