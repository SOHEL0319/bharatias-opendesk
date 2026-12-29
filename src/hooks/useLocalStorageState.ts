import { useCallback, useEffect, useRef, useState } from 'react';
import {
  auth,
  consumeGoogleRedirectResult,
  isFirebaseConfigured,
  loadMistakeVaultFromCloud,
  loadStudentHydration,
  loginWithGoogle,
  logoutStudent,
  onAuthStateChanged,
  saveCadreProfile,
  StudentProfile,
  syncMicroNoteToCloud,
  syncMistakeVaultEntryToCloud,
  syncProfileProgressMetadata,
  syncQuizAttemptToCloud,
  syncStudentProgressState,
  syncWeeklyMockToCloud,
} from '../lib/firebase';
import {
  markStudentOffline,
} from '../services/podcastAndPresenceService';
import {
  getMistakeVaultEntries,
  mergeMistakeVaultEntries,
  MistakeVaultEntry,
  replaceMistakeVaultEntries,
  setActiveMistakeVaultUid,
  setMistakeVaultCloudSyncHandler,
} from '../services/mistakeVaultService';
import { getRankForLevel, MASTER_RANK_META } from '../data/rankSystem';
import { AppUserState, DayProgressRecord, MalpracticeLogEntry, StudentCadreProfile, WeeklyMockRecord } from '../types/curriculum';
import {
  buildNextDayProgressAfterQuiz,
  buildNextMasterProgressAfterQuiz,
  getDefaultDayProgress,
  normalizeScoreOutOf30,
} from '../utils/unlockGate';
import { parseSafeJson } from '../utils/security';
import { clearAllResumeDraftsForScope } from '../utils/sessionResumeStore';
import { getStudyHeatmapSummary } from '../utils/studyStreak';
import {
  buildPartnerPresetCadreProfile,
  sanitizeCadreProfile,
} from '../utils/cadreProfile';
import { isPartnerProfileAccount } from '../utils/specialMode';
import { DailyStudyHoursOption, saveDailyStudyHours } from '../utils/paceEstimator';
import {
  clearConnectedAIMemoryState,
  syncConnectedAIStatus,
} from '../services/aiConnectionService';

const BASE_STORAGE_KEY = 'bharatias_opendesk_state_v2';

const DEFAULT_STATE: AppUserState = {
  currentDay: 1,
  unlockedUpToDay: 1,
  unlockedMasterLevel: 0,
  activeMasterLevel: null,
  dayProgress: {},
  masterProgress: {},
  weeklyMocks: {},
  microNotes: {},
  mainsAnswers: {},
  bookChecklist: {},
  studyStreakDays: 1,
  totalMinutesLogged: 0,
  darkMode: false,
};

export type GoogleSignInSource = 'header' | 'hero';

function formatGoogleAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';
  const rawMessage = error instanceof Error ? error.message : '';
  const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  if (code === 'auth/internal-error' || /signInWithIdp|identitytoolkit/i.test(rawMessage)) {
    return (
      'Google Sign-In hit auth/internal-error during OAuth verification (signInWithIdp). ' +
      'Verify: (1) Firebase Console → Authentication → Sign-in method → Google has a valid Web Client ID & Client Secret; ' +
      '(2) Google Cloud Console → APIs & Services → Credentials → VITE_FIREBASE_API_KEY permits Identity Toolkit API & Token Service API; ' +
      `(3) ${currentDomain} is listed under Authorized domains and third-party cookies/storage are enabled.`
    );
  }

  switch (code) {
    case 'auth/unauthorized-domain':
      return `This domain (${currentDomain}) is not authorized. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/operation-not-allowed':
      return 'Google sign-in is disabled for this Firebase project. Enable the Google provider in Firebase Console → Authentication → Sign-in method.';
    case 'auth/invalid-api-key':
      return 'The Firebase API key is invalid. Check VITE_FIREBASE_API_KEY in .env and restart the development server.';
    case 'auth/network-request-failed':
      return 'Google sign-in could not reach Firebase. Check your internet connection, browser privacy settings, or network filters, then try again.';
    case 'auth/cancelled-popup-request':
      return 'A Google sign-in request is already in progress. Wait for it to finish before trying again.';
    case 'auth/popup-closed-by-user':
      return 'The sign-in window was closed before completion. Please try signing in with Google again.';
    default:
      return rawMessage || 'Google sign-in could not be completed. Please try again.';
  }
}

function getStorageKey(uid: string | null): string {
  return uid ? `${BASE_STORAGE_KEY}_${uid}` : `${BASE_STORAGE_KEY}_local`;
}

function persistLocalState(uid: string | null, nextState: AppUserState): void {
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(nextState));
  } catch {
    // Ignore quota issues in restricted modes
  }
}

function readLocalState(uid: string | null): AppUserState {
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    if (!raw) return DEFAULT_STATE;
    const parsed = parseSafeJson(raw) as Partial<AppUserState> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_STATE;
    const unlocked = Math.max(1, Math.min(730, parsed.unlockedUpToDay ?? 1));
    const dayProgress = parsed.dayProgress ?? {};
    const cleared730 = Boolean(dayProgress[730]?.completed);
    const unlockedMaster = Math.max(
      cleared730 ? 1 : 0,
      Math.min(5, parsed.unlockedMasterLevel ?? 0)
    );
    const activeMaster =
      parsed.activeMasterLevel && parsed.activeMasterLevel >= 1 && parsed.activeMasterLevel <= unlockedMaster
        ? parsed.activeMasterLevel
        : null;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      dayProgress,
      masterProgress: parsed.masterProgress ?? {},
      weeklyMocks: parsed.weeklyMocks ?? {},
      unlockedUpToDay: unlocked,
      unlockedMasterLevel: unlockedMaster,
      activeMasterLevel: activeMaster,
      currentDay: Math.max(1, Math.min(unlocked, parsed.currentDay ?? 1)),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const BACKUP_MAX_BYTES = 2 * 1024 * 1024;
const APP_STATE_KEYS = [
  'currentDay',
  'unlockedUpToDay',
  'unlockedMasterLevel',
  'activeMasterLevel',
  'dayProgress',
  'masterProgress',
  'weeklyMocks',
  'microNotes',
  'mainsAnswers',
  'bookChecklist',
  'studyStreakDays',
  'totalMinutesLogged',
  'darkMode',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<string, unknown>,
  requiredKeys: string[],
  optionalKeys: string[] = [],
): boolean {
  const keys = Object.keys(value);
  return requiredKeys.every((key) => keys.includes(key))
    && keys.every((key) => requiredKeys.includes(key) || optionalKeys.includes(key));
}

function isBoundedString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length <= maxLength;
}

function isBoundedNumber(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function isStringArray(value: unknown, maxItems: number, maxLength: number): value is string[] {
  return Array.isArray(value)
    && value.length <= maxItems
    && value.every((item) => isBoundedString(item, maxLength));
}

function isBooleanRecord(value: unknown, maxEntries: number): value is Record<string, boolean> {
  return isRecord(value)
    && Object.keys(value).length <= maxEntries
    && Object.values(value).every((entry) => typeof entry === 'boolean');
}

function isDayProgressRecord(value: unknown): value is DayProgressRecord {
  if (!isRecord(value) || !hasExactKeys(
    value,
    ['completed', 'bestScorePercent', 'lastScorePercent', 'attempts', 'slotChecks'],
    ['completedAt'],
  )) return false;
  const slots = value.slotChecks;
  if (!isRecord(slots) || !hasExactKeys(slots, ['slot1', 'slot2', 'slot3', 'slot4'])) return false;
  return typeof value.completed === 'boolean'
    && isBoundedNumber(value.bestScorePercent, 0, 100)
    && isBoundedNumber(value.lastScorePercent, 0, 100)
    && Number.isInteger(value.attempts) && isBoundedNumber(value.attempts, 0, 100000)
    && (value.completedAt === undefined || isBoundedString(value.completedAt, 40))
    && Object.values(slots).every((entry) => typeof entry === 'boolean');
}

function isNumericRecord(
  value: unknown,
  minKey: number,
  maxKey: number,
  isValueValid: (entry: unknown) => boolean,
  maxEntries: number,
): value is Record<string, unknown> {
  if (!isRecord(value) || Object.keys(value).length > maxEntries) return false;
  return Object.entries(value).every(([key, entry]) => {
    const numberKey = Number(key);
    return /^\d+$/.test(key) && Number.isInteger(numberKey)
      && numberKey >= minKey && numberKey <= maxKey && isValueValid(entry);
  });
}

function isWeeklyMockRecord(value: unknown): value is WeeklyMockRecord {
  if (!isRecord(value) || !hasExactKeys(
    value,
    [
      'weekNumber', 'scoreOutOf250', 'accuracyPercent', 'correctCount',
      'wrongCount', 'unattemptedCount', 'passed', 'attemptedAt',
    ],
    ['warningCount', 'malpracticeLogs', 'terminatedByMalpractice'],
  )) return false;
  return Number.isInteger(value.weekNumber) && isBoundedNumber(value.weekNumber, 1, 105)
    && isBoundedNumber(value.scoreOutOf250, 0, 250)
    && isBoundedNumber(value.accuracyPercent, 0, 100)
    && Number.isInteger(value.correctCount) && isBoundedNumber(value.correctCount, 0, 250)
    && Number.isInteger(value.wrongCount) && isBoundedNumber(value.wrongCount, 0, 250)
    && Number.isInteger(value.unattemptedCount) && isBoundedNumber(value.unattemptedCount, 0, 250)
    && typeof value.passed === 'boolean'
    && isBoundedString(value.attemptedAt, 40)
    && (value.warningCount === undefined || (Number.isInteger(value.warningCount) && isBoundedNumber(value.warningCount, 0, 100000)))
    && (value.terminatedByMalpractice === undefined || typeof value.terminatedByMalpractice === 'boolean')
    && (value.malpracticeLogs === undefined || (
      Array.isArray(value.malpracticeLogs)
      && value.malpracticeLogs.length <= 100
      && value.malpracticeLogs.every((log) => isRecord(log)
        && hasExactKeys(log, ['type', 'timestamp'])
        && isBoundedString(log.type, 160)
        && isBoundedString(log.timestamp, 40))
    ));
}

function isRubricCriterion(value: unknown): boolean {
  return isRecord(value)
    && hasExactKeys(value, ['score', 'maxScore', 'remark'])
    && isBoundedNumber(value.score, 0, 15)
    && isBoundedNumber(value.maxScore, 1, 15)
    && value.score <= value.maxScore
    && isBoundedString(value.remark, 2000);
}

function isMainsSubmission(value: unknown): boolean {
  if (!isRecord(value) || !hasExactKeys(value, [
    'submissionId', 'dayNumber', 'questionId', 'format', 'questionPrompt',
    'sheetCount', 'sheetNames', 'timeTakenSec', 'submittedWithinGrace', 'evaluation',
  ])) return false;
  const evaluation = value.evaluation;
  if (!isRecord(evaluation) || !hasExactKeys(evaluation, [
    'marksAwarded', 'maxMarks', 'rubricScores', 'ocrTranscriptionSummary',
    'whatWentWell', 'missingPointsArticlesData', 'modelTopperFramework',
    'examinerVerdict', 'evaluatedByModel', 'keySlotUsed', 'evaluatedAt',
  ], ['evaluationMode', 'fallbackReason'])) return false;
  const rubric = evaluation.rubricScores;
  const framework = evaluation.modelTopperFramework;
  if (!isRecord(rubric) || !hasExactKeys(rubric, [
    'introduction', 'directiveAndContent', 'presentationAndDiagrams', 'wayForwardAndConclusion',
  ]) || !Object.values(rubric).every(isRubricCriterion)) return false;
  if (!isRecord(framework) || !hasExactKeys(framework, ['intro', 'bodyPoints', 'diagramIdea', 'wayForward'])) return false;
  return isBoundedString(value.submissionId, 120)
    && Number.isInteger(value.dayNumber) && isBoundedNumber(value.dayNumber, 1, 735)
    && isBoundedString(value.questionId, 160)
    && (value.format === '10M' || value.format === '15M')
    && isBoundedString(value.questionPrompt, 5000)
    && Number.isInteger(value.sheetCount) && isBoundedNumber(value.sheetCount, 0, 4)
    && isStringArray(value.sheetNames, 4, 255)
    && value.sheetNames.length === value.sheetCount
    && Number.isInteger(value.timeTakenSec) && isBoundedNumber(value.timeTakenSec, 0, 86400)
    && typeof value.submittedWithinGrace === 'boolean'
    && isBoundedNumber(evaluation.marksAwarded, 0, 15)
    && (evaluation.maxMarks === 10 || evaluation.maxMarks === 15)
    && evaluation.marksAwarded <= evaluation.maxMarks
    && isBoundedString(evaluation.ocrTranscriptionSummary, 10000)
    && isStringArray(evaluation.whatWentWell, 50, 2000)
    && isStringArray(evaluation.missingPointsArticlesData, 50, 2000)
    && isBoundedString(framework.intro, 2000)
    && isStringArray(framework.bodyPoints, 50, 2000)
    && isBoundedString(framework.diagramIdea, 2000)
    && isBoundedString(framework.wayForward, 2000)
    && isBoundedString(evaluation.examinerVerdict, 5000)
    && isBoundedString(evaluation.evaluatedByModel, 160)
    && isBoundedString(evaluation.keySlotUsed, 160)
    && isBoundedString(evaluation.evaluatedAt, 40);
}

function isMistakeVaultEntry(value: unknown): value is MistakeVaultEntry {
  if (!isRecord(value) || !hasExactKeys(value, [
    'id', 'source', 'levelNumber', 'gsPaper', 'topic', 'questionStem',
    'options', 'correctIndex', 'selectedIndex', 'explanation',
    'missedCount', 'mastered', 'lastMissedAt', 'reviewIntervalDays', 'nextReviewAt',
  ])) return false;
  return isBoundedString(value.id, 120)
    && (value.source === 'prelims' || value.source === 'mains')
    && Number.isInteger(value.levelNumber) && isBoundedNumber(value.levelNumber, 1, 735)
    && isBoundedString(value.gsPaper, 120)
    && isBoundedString(value.topic, 300)
    && isBoundedString(value.questionStem, 3000)
    && isStringArray(value.options, 8, 1000)
    && (value.correctIndex === null || (Number.isInteger(value.correctIndex) && isBoundedNumber(value.correctIndex, 0, 7)))
    && (value.selectedIndex === null || (Number.isInteger(value.selectedIndex) && isBoundedNumber(value.selectedIndex, 0, 7)))
    && isBoundedString(value.explanation, 5000)
    && Number.isInteger(value.missedCount) && isBoundedNumber(value.missedCount, 1, 10000)
    && typeof value.mastered === 'boolean'
    && isBoundedString(value.lastMissedAt, 40)
    && isBoundedNumber(value.reviewIntervalDays, 0, 365)
    && isBoundedString(value.nextReviewAt, 40);
}

interface ImportedBackup {
  progressState: AppUserState;
  readUnits: Record<string, boolean>;
  mainsSubmissions: unknown[];
  mistakeVault?: MistakeVaultEntry[];
}

function validateBackup(value: unknown): value is {
  fileType: string;
  version: number;
  exportedAt: string;
  student: { name: string; rollId: string };
  includedData: string[];
  progressState: AppUserState;
  readUnits: Record<string, boolean>;
  mainsSubmissions: unknown[];
  mistakeVault?: MistakeVaultEntry[];
} {
  if (!isRecord(value) || !hasExactKeys(value, [
    'fileType', 'version', 'exportedAt', 'student', 'includedData',
    'progressState', 'readUnits', 'mainsSubmissions',
  ], ['mistakeVault'])) return false;
  const student = value.student;
  const progress = value.progressState;
  if (!isRecord(student) || !hasExactKeys(student, ['name', 'rollId'])) return false;
  if (!isRecord(progress) || !hasExactKeys(progress, APP_STATE_KEYS)) return false;
  return value.fileType === 'BharatIAS OpenDesk Portable Restore File'
    && value.version === 1
    && isBoundedString(value.exportedAt, 40)
    && Number.isFinite(Date.parse(value.exportedAt))
    && isBoundedString(student.name, 120)
    && isBoundedString(student.rollId, 64)
    && Array.isArray(value.includedData)
    && value.includedData.length >= 3
    && value.includedData.length <= 4
    && new Set(value.includedData).size === value.includedData.length
    && value.includedData.every((item) => ['progressState', 'readUnits', 'mainsSubmissions', 'mistakeVault'].includes(String(item)))
    && Number.isInteger(progress.currentDay) && isBoundedNumber(progress.currentDay, 1, 730)
    && Number.isInteger(progress.unlockedUpToDay) && isBoundedNumber(progress.unlockedUpToDay, 1, 730)
    && progress.currentDay <= progress.unlockedUpToDay
    && Number.isInteger(progress.unlockedMasterLevel) && isBoundedNumber(progress.unlockedMasterLevel, 0, 5)
    && (progress.activeMasterLevel === null || (
      Number.isInteger(progress.activeMasterLevel)
      && isBoundedNumber(progress.activeMasterLevel, 1, progress.unlockedMasterLevel)
    ))
    && isNumericRecord(progress.dayProgress, 1, 730, isDayProgressRecord, 730)
    && isNumericRecord(progress.masterProgress, 1, 5, isDayProgressRecord, 5)
    && isNumericRecord(progress.weeklyMocks, 1, 105, isWeeklyMockRecord, 105)
    && isNumericRecord(progress.microNotes, 1, 735, (entry) => isBoundedString(entry, 20000), 735)
    && isNumericRecord(progress.mainsAnswers, 1, 735, (entry) => isBoundedString(entry, 20000), 735)
    && isBooleanRecord(progress.bookChecklist, 1000)
    && Number.isInteger(progress.studyStreakDays) && isBoundedNumber(progress.studyStreakDays, 0, 100000)
    && isBoundedNumber(progress.totalMinutesLogged, 0, 100000000)
    && typeof progress.darkMode === 'boolean'
    && isBooleanRecord(value.readUnits, 5000)
    && Array.isArray(value.mainsSubmissions)
    && value.mainsSubmissions.length <= 1000
    && value.mainsSubmissions.every(isMainsSubmission)
    && (
      value.mistakeVault === undefined
      || (
        Array.isArray(value.mistakeVault)
        && value.mistakeVault.length <= 2000
        && value.mistakeVault.every(isMistakeVaultEntry)
      )
    );
}

export function useAppUserState() {
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorSource, setAuthErrorSource] = useState<GoogleSignInSource>('hero');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState<boolean>(false);

  const [state, setState] = useState<AppUserState>(() => readLocalState(null));
  const activeUidRef = useRef<string | null>(null);
  const signInInProgressRef = useRef(false);

  const reportAuthError = useCallback((error: unknown, source: GoogleSignInSource = 'hero') => {
    setAuthError(formatGoogleAuthError(error));
    setAuthErrorSource(source);
    setAuthLoading(false);
    setIsSigningIn(false);
    signInInProgressRef.current = false;
  }, []);

  const dismissAuthError = useCallback(() => setAuthError(null), []);

  const updateCadreProfile = async (cadre: StudentCadreProfile): Promise<void> => {
    const uid = activeUidRef.current;
    if (!uid) throw new Error('Sign in to save your cadre profile.');
    const clean = sanitizeCadreProfile({
      ...cadre,
      profileUpdatedAt: new Date().toISOString(),
    });
    await saveCadreProfile(uid, clean);
    saveDailyStudyHours(clean.dailyTargetHours as DailyStudyHoursOption, uid);
    setStudentProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName:
              clean.displayName && clean.displayName.length >= 2 ? clean.displayName : prev.displayName,
            cadre: clean,
          }
        : prev
    );
  };

  const updateDailyStudyHours = (hours: DailyStudyHoursOption): void => {
    const uid = activeUidRef.current;
    saveDailyStudyHours(hours, uid);
    setStudentProfile((prev) => {
      if (!prev) return prev;
      const nextCadre = sanitizeCadreProfile({
        ...prev.cadre,
        dailyTargetHours: hours,
        profileUpdatedAt: new Date().toISOString(),
      });
      if (uid && isFirebaseConfigured) {
        saveCadreProfile(uid, nextCadre).catch(() => {
          // Local cache already updated; cloud sync retries on next profile edit
        });
      }
      return {
        ...prev,
        cadre: nextCadre,
      };
    });
  };

  // Resolve any returning OAuth redirect BEFORE settling logged-out state, and listen to Google Auth state
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    let redirectCheckDone = false;

    consumeGoogleRedirectResult()
      .then((redirectOutcome) => {
        if (!mounted) return;
        if (redirectOutcome) {
          setAuthError(null);
        }
      })
      .catch((error: unknown) => {
        if (!mounted) return;
        reportAuthError(error, 'hero');
      })
      .finally(() => {
        redirectCheckDone = true;
        if (mounted && auth && !auth.currentUser) {
          setAuthLoading(false);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!mounted) return;
      if (!user) {
        activeUidRef.current = null;
        clearConnectedAIMemoryState();
        setActiveMistakeVaultUid(null);
        setMistakeVaultCloudSyncHandler(null);
        setStudentProfile(null);
        setState(readLocalState(null));
        if (redirectCheckDone) {
          setAuthLoading(false);
        }
        return;
      }

      setAuthLoading(true);
      setAuthError(null);
      activeUidRef.current = user.uid;
      setActiveMistakeVaultUid(user.uid);
      setMistakeVaultCloudSyncHandler((entry, targetUid) => {
        if (!isFirebaseConfigured) return;
        syncMistakeVaultEntryToCloud(targetUid, entry).catch(() => {
          // Offline-first fallback: entry remains safely stored locally
        });
      });

      try {
        // Ensure the Firebase Auth token is attached before issuing Firestore reads/writes
        await user.getIdToken().catch(() => undefined);
        // Hydrate per-student local cache immediately while fetching Firestore
        const cached = readLocalState(user.uid);
        setState(cached);

        const [cloud, cloudMistakeEntries] = await Promise.all([
          loadStudentHydration(user),
          loadMistakeVaultFromCloud(user.uid).catch(() => []),
          syncConnectedAIStatus(user).catch(() => null),
        ]);
        if (!mounted) return;
        const localBeforeMerge = getMistakeVaultEntries(user.uid);
        const mergedVault = mergeMistakeVaultEntries(cloudMistakeEntries, user.uid);
        const cloudIds = new Set(cloudMistakeEntries.map((item) => item.id));
        for (const localEntry of localBeforeMerge) {
          if (!cloudIds.has(localEntry.id)) {
            syncMistakeVaultEntryToCloud(user.uid, localEntry).catch(() => {});
          }
        }
        void mergedVault;
        saveDailyStudyHours(
          cloud.profile.cadre.dailyTargetHours as DailyStudyHoursOption,
          user.uid,
        );
        setStudentProfile(cloud.profile);

        setState((prev) => {
          const mergedUnlocked = Math.max(
            prev.unlockedUpToDay,
            cloud.profile.unlockedUpToDay
          );
          const mergedCurrent = Math.max(
            1,
            Math.min(mergedUnlocked, cloud.profile.currentDay || prev.currentDay)
          );
          const mergedUnlockedMaster = Math.max(
            prev.unlockedMasterLevel,
            cloud.profile.unlockedMasterLevel ?? 0
          );
          return {
            ...prev,
            unlockedUpToDay: mergedUnlocked,
            currentDay: mergedCurrent,
            unlockedMasterLevel: mergedUnlockedMaster,
            totalMinutesLogged: Math.max(
              prev.totalMinutesLogged,
              cloud.profile.totalStudyMinutes
            ),
            dayProgress: { ...prev.dayProgress, ...cloud.dayProgress },
            masterProgress: { ...prev.masterProgress, ...cloud.masterProgress },
            weeklyMocks: { ...prev.weeklyMocks, ...cloud.weeklyMocks },
            microNotes: { ...prev.microNotes, ...cloud.microNotes },
            mainsAnswers: { ...prev.mainsAnswers, ...cloud.mainsAnswers },
            bookChecklist: { ...prev.bookChecklist, ...cloud.bookChecklist },
          };
        });
      } catch (err) {
        if (!mounted) return;
        console.warn('[BharatIAS Auth] Cloud hydration failed; continuing with verified Google session.', err);
        const isPartnerPreset = isPartnerProfileAccount(
          user.email,
          user.emailVerified !== false,
        );
        setStudentProfile((prev) =>
          prev ?? {
            uid: user.uid,
            aspirantRollId: `IAS-${new Date().getFullYear()}-${user.uid.slice(0, 6).toUpperCase()}`,
            displayName: isPartnerPreset
              ? 'Mrs Naziya'
              : user.displayName?.trim() || user.email?.split('@')[0] || 'UPSC Aspirant',
            email: user.email || '',
            photoURL: user.photoURL || '',
            unlockedUpToDay: 1,
            currentDay: 1,
            completedDays: [],
            totalStudyMinutes: 0,
            cadre: isPartnerPreset
              ? buildPartnerPresetCadreProfile()
              : sanitizeCadreProfile(undefined),
          },
        );
      } finally {
        if (mounted) {
          setAuthLoading(false);
          setIsSigningIn(false);
          signInInProgressRef.current = false;
        }
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [reportAuthError]);

  // Persist locally scoped to active UID (so Naziya & Sohel caches never collide even offline)
  useEffect(() => {
    try {
      localStorage.setItem(getStorageKey(activeUidRef.current), JSON.stringify(state));
    } catch {
      // Ignore quota issues in restricted modes
    }
  }, [state]);

  const pushProgressToCloud = (nextState: AppUserState) => {
    const uid = activeUidRef.current;
    if (!uid || !isFirebaseConfigured) return;
    const completedDays = Object.entries(nextState.dayProgress)
      .filter(([, rec]) => rec.completed)
      .map(([day]) => Number(day))
      .sort((a, b) => a - b);

    setCloudSyncing(true);
    const activeLevel = nextState.activeMasterLevel
      ? 730 + nextState.activeMasterLevel
      : nextState.currentDay;
    const activeTier = nextState.activeMasterLevel
      ? MASTER_RANK_META.shortLabel
      : getRankForLevel(nextState.unlockedUpToDay).shortLabel;
    syncProfileProgressMetadata(uid, {
      currentLevel: activeLevel,
      tier: activeTier,
      rollId: studentProfile?.aspirantRollId,
    }).catch(() => {
      // Best-effort profile metadata sync
    });
    syncStudentProgressState(uid, {
      unlockedUpToDay: nextState.unlockedUpToDay,
      currentDay: nextState.currentDay,
      unlockedMasterLevel: nextState.unlockedMasterLevel,
      completedDays,
      totalStudyMinutes: nextState.totalMinutesLogged,
      streakDays: nextState.studyStreakDays,
      dayProgress: nextState.dayProgress,
      masterProgress: nextState.masterProgress,
      bookChecklist: nextState.bookChecklist,
    })
      .catch(() => {
        // Offline Firestore cache queues automatically
      })
      .finally(() => setCloudSyncing(false));
  };

  const handleGoogleSignIn = async (source: GoogleSignInSource = 'hero') => {
    if (signInInProgressRef.current) return;
    signInInProgressRef.current = true;
    setAuthError(null);
    setAuthErrorSource(source);
    setIsSigningIn(true);
    setAuthLoading(true);
    let redirecting = false;
    try {
      const result = await loginWithGoogle();
      if (result.kind === 'redirecting') {
        redirecting = true;
        return;
      }
      activeUidRef.current = result.profile.uid;
      setStudentProfile(result.profile);
    } catch (err) {
      reportAuthError(err, source);
    } finally {
      if (!redirecting) {
        signInInProgressRef.current = false;
        setIsSigningIn(false);
        setAuthLoading(false);
      }
    }
  };

  const handleSignOut = async () => {
    const uid = activeUidRef.current;
    clearAllResumeDraftsForScope(uid || 'local');
    if (uid && isFirebaseConfigured) {
      await markStudentOffline(uid).catch(() => {});
    }
    await logoutStudent();
    clearConnectedAIMemoryState();
    activeUidRef.current = null;
    setActiveMistakeVaultUid(null);
    setMistakeVaultCloudSyncHandler(null);
    setStudentProfile(null);
    setState(readLocalState(null));
  };

  const pushProgressToCloudRef = useRef(pushProgressToCloud);
  pushProgressToCloudRef.current = pushProgressToCloud;

  const setCurrentDay = useCallback((day: number, allowAdminAccess = false) => {
    setState((prev) => {
      const next: AppUserState = {
        ...prev,
        activeMasterLevel: null,
        currentDay: Math.max(1, Math.min(allowAdminAccess ? 730 : prev.unlockedUpToDay, day)),
      };
      persistLocalState(activeUidRef.current, next);
      if (!allowAdminAccess) pushProgressToCloudRef.current(next);
      return next;
    });
  }, []);

  const selectMasterLevel = useCallback((masterLevel: number | null, allowAdminAccess = false) => {
    setState((prev) => {
      if (masterLevel === null) {
        const next: AppUserState = { ...prev, activeMasterLevel: null };
        persistLocalState(activeUidRef.current, next);
        return next;
      }
      if (prev.unlockedMasterLevel <= 0 && !allowAdminAccess) return prev;
      const clamped = Math.max(1, Math.min(allowAdminAccess ? 5 : prev.unlockedMasterLevel, masterLevel));
      const next: AppUserState = {
        ...prev,
        activeMasterLevel: clamped,
      };
      persistLocalState(activeUidRef.current, next);
      return next;
    });
  }, []);

  const proceedToNextLevel = (nextLevel: number) => {
    setState((prev) => {
      if (nextLevel > 730) {
        // Unlocked after clearing Level 730 (Heroic) -> enters Master Level 1
        const nextMaster = Math.max(1, Math.min(5, prev.unlockedMasterLevel || 1));
        const next: AppUserState = {
          ...prev,
          unlockedUpToDay: 730,
          currentDay: 730,
          unlockedMasterLevel: nextMaster,
          activeMasterLevel: 1,
        };
        persistLocalState(activeUidRef.current, next);
        pushProgressToCloud(next);
        return next;
      }
      const clamped = Math.max(1, Math.min(730, nextLevel));
      const next: AppUserState = {
        ...prev,
        unlockedUpToDay: Math.max(prev.unlockedUpToDay, clamped),
        currentDay: clamped,
        activeMasterLevel: null,
      };
      persistLocalState(activeUidRef.current, next);
      pushProgressToCloud(next);
      return next;
    });
  };

  const proceedToNextMasterLevel = (nextMaster: number) => {
    setState((prev) => {
      const clamped = Math.max(1, Math.min(5, nextMaster));
      const next: AppUserState = {
        ...prev,
        unlockedMasterLevel: Math.max(prev.unlockedMasterLevel, clamped),
        activeMasterLevel: clamped,
      };
      persistLocalState(activeUidRef.current, next);
      pushProgressToCloud(next);
      return next;
    });
  };

  const recordMasterAttempt = (
    masterLevel: number,
    scorePercent: number,
    passed: boolean,
    terminatedByMalpractice = false,
    exactPercent?: number,
  ) => {
    setState((prev) => {
      const existing = prev.masterProgress[masterLevel] ?? getDefaultDayProgress();
      const transition = buildNextMasterProgressAfterQuiz({
        masterLevel,
        existing,
        scorePercent,
        exactPercent,
        passed,
        unlockedMasterLevel: prev.unlockedMasterLevel,
        terminatedByMalpractice,
      });
      const next: AppUserState = {
        ...prev,
        unlockedMasterLevel: transition.nextUnlockedMasterLevel,
        masterProgress: {
          ...prev.masterProgress,
          [masterLevel]: transition.updatedRecord,
        },
      };
      persistLocalState(activeUidRef.current, next);
      pushProgressToCloud(next);
      return next;
    });
  };

  const recordSubjectCompletionTimestamp = (
    day: number,
    revisionKey: string,
    isCompleted: boolean,
    isRevisionReview = false,
  ) => {
    setState((prev) => {
      const existing = prev.dayProgress[day] ?? getDefaultDayProgress();
      const nowIso = new Date().toISOString();
      const safeChecklist = { ...prev.bookChecklist };
      const checklistKey = `sr_${revisionKey}`.slice(0, 64);

      if (isCompleted) {
        if (checklistKey in safeChecklist || Object.keys(safeChecklist).length < 950) {
          safeChecklist[checklistKey] = true;
        }
      } else {
        delete safeChecklist[checklistKey];
      }

      const updatedRecord: DayProgressRecord = {
        ...existing,
        completedAt: isCompleted
          ? isRevisionReview
            ? nowIso
            : existing.completedAt ?? nowIso
          : existing.completedAt,
      };

      const next: AppUserState = {
        ...prev,
        dayProgress: {
          ...prev.dayProgress,
          [day]: updatedRecord,
        },
        bookChecklist: safeChecklist,
      };
      persistLocalState(activeUidRef.current, next);
      pushProgressToCloud(next);
      return next;
    });
  };

  const toggleSlotCheck = (day: number, slot: 'slot1' | 'slot2' | 'slot3' | 'slot4') => {
    setState((prev) => {
      const existing = prev.dayProgress[day] ?? getDefaultDayProgress();
      const next: AppUserState = {
        ...prev,
        dayProgress: {
          ...prev.dayProgress,
          [day]: {
            ...existing,
            slotChecks: {
              ...existing.slotChecks,
              [slot]: !existing.slotChecks[slot],
            },
          },
        },
      };
      pushProgressToCloud(next);
      return next;
    });
  };

  const noteSyncTimersRef = useRef<Record<string, number>>({});

  const updateMicroNote = (day: number, text: string, subject = 'General Studies') => {
    setState((prev) => ({
      ...prev,
      microNotes: {
        ...prev.microNotes,
        [day]: text,
      },
    }));
    const uid = activeUidRef.current;
    if (uid && isFirebaseConfigured) {
      const timerKey = `note_${uid}_${day}`;
      if (noteSyncTimersRef.current[timerKey]) {
        window.clearTimeout(noteSyncTimersRef.current[timerKey]);
      }
      noteSyncTimersRef.current[timerKey] = window.setTimeout(() => {
        syncMicroNoteToCloud(uid, { day, subject, contentMarkdown: text }).catch(() => {});
      }, 450);
    }
  };

  const updateMainsAnswer = (day: number, text: string, subject = 'General Studies') => {
    setState((prev) => ({
      ...prev,
      mainsAnswers: {
        ...prev.mainsAnswers,
        [day]: text,
      },
    }));
    const uid = activeUidRef.current;
    if (uid && isFirebaseConfigured) {
      const timerKey = `mains_${uid}_${day}`;
      if (noteSyncTimersRef.current[timerKey]) {
        window.clearTimeout(noteSyncTimersRef.current[timerKey]);
      }
      noteSyncTimersRef.current[timerKey] = window.setTimeout(() => {
        syncMicroNoteToCloud(uid, { day, subject, mainsAnswer: text }).catch(() => {});
      }, 450);
    }
  };

  const toggleBookChapter = (chapterId: string) => {
    setState((prev) => {
      const next = {
        ...prev,
        bookChecklist: {
          ...prev.bookChecklist,
          [chapterId]: !prev.bookChecklist[chapterId],
        },
      };
      pushProgressToCloud(next);
      return next;
    });
  };

  const recordQuizAttempt = (
    day: number,
    scorePercent: number,
    passed: boolean,
    nextUnlockedDay: number,
    weakTags: string[] = [],
    details?: {
      scoreOutOf30: number;
      correctCount?: number;
      totalQuestions?: number;
      exactPercent?: number;
      subjectScores: Array<{ subject: string; correct: number; total: number }>;
      timeTakenSec: number;
      warningCount?: number;
      malpracticeLogs?: MalpracticeLogEntry[];
      terminatedByMalpractice?: boolean;
    }
  ) => {
    setState((prev) => {
      const existing = prev.dayProgress[day] ?? getDefaultDayProgress();
      const transition = buildNextDayProgressAfterQuiz({
        day,
        existing,
        scorePercent,
        exactPercent: details?.exactPercent,
        passed,
        nextUnlockedDay,
        unlockedUpToDay: prev.unlockedUpToDay,
        unlockedMasterLevel: prev.unlockedMasterLevel,
        terminatedByMalpractice: details?.terminatedByMalpractice,
      });

      const realStreak = Math.max(
        1,
        getStudyHeatmapSummary(activeUidRef.current || studentProfile?.aspirantRollId || 'local').currentStreak,
      );
      const next: AppUserState = {
        ...prev,
        unlockedUpToDay: transition.nextUnlockedUpToDay,
        unlockedMasterLevel: transition.nextUnlockedMasterLevel,
        studyStreakDays: realStreak,
        dayProgress: {
          ...prev.dayProgress,
          [day]: transition.updatedRecord,
        },
      };

      const totalQ = details?.totalQuestions ?? 30;
      const rawCorrect = details?.correctCount ?? details?.scoreOutOf30 ?? Math.round((scorePercent / 100) * totalQ);
      const normalizedScoreOutOf30 = normalizeScoreOutOf30(rawCorrect, totalQ);

      persistLocalState(activeUidRef.current, next);
      const uid = activeUidRef.current;
      if (uid && isFirebaseConfigured) {
        syncQuizAttemptToCloud(uid, {
          day,
          scoreOutOf30: normalizedScoreOutOf30,
          ...(typeof details?.correctCount === 'number' ? { correctCount: details.correctCount } : {}),
          ...(typeof details?.totalQuestions === 'number' ? { totalQuestions: details.totalQuestions } : {}),
          subjectScores: details?.subjectScores ?? [],
          percentage: scorePercent,
          passed: transition.effectivePassed,
          weakTags,
          timeTakenSec: details?.timeTakenSec ?? 0,
          attempts: transition.updatedRecord.attempts,
          warningCount: details?.warningCount ?? 0,
          malpracticeLogs: details?.malpracticeLogs ?? [],
          terminatedByMalpractice: Boolean(details?.terminatedByMalpractice),
        }).catch(() => {});
        pushProgressToCloud(next);
      }

      return next;
    });
  };

  const recordWeeklyMockAttempt = (
    dayNumber: number,
    mock: WeeklyMockRecord & {
      totalQuestions?: number;
      timeTakenSec?: number;
      subjectBreakdown?: unknown;
    }
  ) => {
    setState((prev) => {
      const nextUnlocked =
        !mock.terminatedByMalpractice && (mock.passed || mock.accuracyPercent >= 65) && dayNumber < 730
          ? Math.max(prev.unlockedUpToDay, dayNumber + 1)
          : prev.unlockedUpToDay;
      const existing = prev.dayProgress[dayNumber] ?? getDefaultDayProgress();
      const nowCompleted = existing.completed || (!mock.terminatedByMalpractice && (mock.passed || mock.accuracyPercent >= 65));
      const next: AppUserState = {
        ...prev,
        unlockedUpToDay: nextUnlocked,
        weeklyMocks: {
          ...prev.weeklyMocks,
          [mock.weekNumber]: {
            weekNumber: mock.weekNumber,
            scoreOutOf250: mock.scoreOutOf250,
            accuracyPercent: mock.accuracyPercent,
            correctCount: mock.correctCount,
            wrongCount: mock.wrongCount,
            unattemptedCount: mock.unattemptedCount,
            passed: mock.passed,
            attemptedAt: mock.attemptedAt,
            warningCount: mock.warningCount ?? 0,
            malpracticeLogs: mock.malpracticeLogs ?? [],
            terminatedByMalpractice: Boolean(mock.terminatedByMalpractice),
          },
        },
        dayProgress: {
          ...prev.dayProgress,
          [dayNumber]: {
            ...existing,
            completed: nowCompleted,
            bestScorePercent: Math.max(existing.bestScorePercent, mock.accuracyPercent),
            lastScorePercent: mock.accuracyPercent,
            attempts: existing.attempts + 1,
            completedAt: nowCompleted ? existing.completedAt ?? mock.attemptedAt : undefined,
            slotChecks: {
              ...existing.slotChecks,
              slot4: mock.passed ? true : existing.slotChecks.slot4,
            },
          },
        },
      };

      persistLocalState(activeUidRef.current, next);
      const uid = activeUidRef.current;
      if (uid && isFirebaseConfigured) {
        syncWeeklyMockToCloud(uid, mock).catch(() => {});
        pushProgressToCloud(next);
      }
      return next;
    });
  };

  const addStudyMinutes = (minutes: number) => {
    setState((prev) => {
      const next = {
        ...prev,
        totalMinutesLogged: prev.totalMinutesLogged + minutes,
      };
      if (next.totalMinutesLogged % 5 === 0) {
        pushProgressToCloud(next);
      }
      return next;
    });
  };

  const toggleDarkMode = () => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const exportBackupJson = (): string => {
    const rollId = studentProfile?.aspirantRollId || 'local';
    const readStoredValue = <T,>(key: string, fallback: T): T => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
      } catch {
        return fallback;
      }
    };

    return JSON.stringify(
      {
        fileType: 'BharatIAS OpenDesk Portable Restore File',
        version: 1,
        exportedAt: new Date().toISOString(),
        student: {
          name: studentProfile?.displayName ?? 'Aspirant',
          rollId,
        },
        includedData: ['progressState', 'readUnits', 'mainsSubmissions', 'mistakeVault'],
        progressState: state,
        readUnits: readStoredValue<Record<string, boolean>>(
          `bharatias_read_units_v1_${rollId}`,
          {},
        ),
        mainsSubmissions: readStoredValue<unknown[]>(
          `bharatias_mains_submissions_v1_${rollId}`,
          [],
        ),
        mistakeVault: getMistakeVaultEntries(activeUidRef.current),
      },
      null,
      2,
    );
  };

  const importBackupJson = (rawJson: string): boolean => {
    try {
      if (new Blob([rawJson]).size > BACKUP_MAX_BYTES) return false;
      const parsed: unknown = parseSafeJson(rawJson);
      if (!validateBackup(parsed)) return false;
      const backup: ImportedBackup = parsed;
      const restoredState = backup.progressState;
      const unlocked = Math.max(1, Math.min(730, restoredState.unlockedUpToDay));
      const nextState: AppUserState = {
        ...DEFAULT_STATE,
        ...restoredState,
        unlockedUpToDay: unlocked,
        currentDay: Math.max(1, Math.min(unlocked, restoredState.currentDay ?? 1)),
      };

      const rollId = studentProfile?.aspirantRollId || 'local';
      localStorage.setItem(`bharatias_read_units_v1_${rollId}`, JSON.stringify(backup.readUnits));
      localStorage.setItem(
        `bharatias_mains_submissions_v1_${rollId}`,
        JSON.stringify(backup.mainsSubmissions),
      );
      if (Array.isArray(backup.mistakeVault)) {
        const restoredVault = replaceMistakeVaultEntries(backup.mistakeVault, activeUidRef.current);
        if (activeUidRef.current && isFirebaseConfigured) {
          for (const entry of restoredVault) {
            syncMistakeVaultEntryToCloud(activeUidRef.current, entry).catch(() => {});
          }
        }
      }
      setState(nextState);
      pushProgressToCloud(nextState);
      return true;
    } catch {
      return false;
    }
  };

  const resetProgress = () => {
    const uid = activeUidRef.current;
    const rollId = studentProfile?.aspirantRollId || 'local';
    clearAllResumeDraftsForScope(uid || 'local');
    clearAllResumeDraftsForScope(rollId);
    try {
      localStorage.removeItem(`bharatias_read_units_v1_${rollId}`);
      localStorage.removeItem(`bharatias_checked_bullets_v1_${rollId}`);
      localStorage.removeItem(`bharatias_checked_subheadings_v1_${rollId}`);
    } catch {
      // ignore storage errors
    }
    setState(DEFAULT_STATE);
    persistLocalState(uid, DEFAULT_STATE);
    pushProgressToCloud(DEFAULT_STATE);
  };

  return {
    state,
    studentProfile,
    authLoading,
    authError,
    authErrorSource,
    isSigningIn,
    cloudSyncing,
    isFirebaseConfigured,
    handleGoogleSignIn,
    reportAuthError,
    dismissAuthError,
    handleSignOut,
    updateCadreProfile,
    updateDailyStudyHours,
    setCurrentDay,
    selectMasterLevel,
    proceedToNextLevel,
    proceedToNextMasterLevel,
    recordMasterAttempt,
    toggleSlotCheck,
    recordSubjectCompletionTimestamp,
    updateMicroNote,
    updateMainsAnswer,
    toggleBookChapter,
    recordQuizAttempt,
    recordWeeklyMockAttempt,
    addStudyMinutes,
    toggleDarkMode,
    exportBackupJson,
    importBackupJson,
    resetProgress,
  };
}
