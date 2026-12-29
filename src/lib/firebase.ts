import { FirebaseApp, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  Firestore,
  getDoc,
  getDocs,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { DayProgressRecord, MalpracticeLogEntry, StudentCadreProfile, WeeklyMockRecord } from '../types/curriculum';
import {
  buildPartnerPresetCadreProfile,
  computeProfileCompletionPercent,
  DEFAULT_CADRE_PROFILE,
  resolveAspirantDisplayName,
  sanitizeCadreProfile,
} from '../utils/cadreProfile';
import { sanitizeHttpsUrl } from '../utils/security';
import { isPartnerProfileAccount } from '../utils/specialMode';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const requiredFirebaseConfig = [
  ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
  ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
  ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
  ['VITE_FIREBASE_STORAGE_BUCKET', firebaseConfig.storageBucket],
  ['VITE_FIREBASE_MESSAGING_SENDER_ID', firebaseConfig.messagingSenderId],
  ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
] as const;
const missingFirebaseVariables = requiredFirebaseConfig
  .filter(([, value]) => !value?.trim())
  .map(([name]) => name);
const hasPlaceholderConfig = requiredFirebaseConfig.some(([, value]) =>
  /your_(api_key|project_id|auth_domain|app_id)/i.test(value ?? ''),
);

if (missingFirebaseVariables.length > 0) {
  console.warn(
    `[BharatIAS Firebase] Missing required .env setting(s): ${missingFirebaseVariables.join(', ')}. Google Sign-In requires all VITE_FIREBASE_* settings.`,
  );
}

export const isFirebaseConfigured = missingFirebaseVariables.length === 0 && !hasPlaceholderConfig;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Offline persistence so rural aspirants can keep studying even when internet drops
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
}

export { auth, db, getRedirectResult, onAuthStateChanged };

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const OAUTH_REDIRECT_TS_KEY = 'bharatias_oauth_redirect_ts_v1';

export interface StudentProfile {
  uid: string;
  aspirantRollId: string;
  displayName: string;
  email: string;
  photoURL: string;
  unlockedUpToDay: number;
  currentDay: number;
  unlockedMasterLevel?: number;
  completedDays: number[];
  totalStudyMinutes: number;
  cadre: StudentCadreProfile;
}

export async function saveCadreProfile(uid: string, cadre: StudentCadreProfile): Promise<void> {
  if (!db) throw new Error('Firestore is not configured.');
  if (!auth?.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Sign in with your Google account to save your cadre profile.');
  }
  // Only sanitized cadre fields are written. uid, email and aspirantRollId are never included.
  const clean = sanitizeCadreProfile({
    ...cadre,
    profileUpdatedAt: cadre.profileUpdatedAt || new Date().toISOString(),
  });
  const payload: Record<string, unknown> = {
    academicStage: clean.academicStage,
    institutionName: clean.institutionName,
    streamOrClass: clean.streamOrClass ?? '',
    homeState: clean.homeState,
    district: clean.district ?? '',
    targetAttemptYear: clean.targetAttemptYear,
    optionalSubject: clean.optionalSubject,
    examMedium: clean.examMedium,
    dailyTargetHours: clean.dailyTargetHours,
    careerGoalNote: clean.careerGoalNote ?? '',
    profileUpdatedAt: clean.profileUpdatedAt ?? new Date().toISOString(),
    cadreUpdatedAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  };
  if (clean.displayName && clean.displayName.length >= 2) {
    payload.displayName = clean.displayName;
  }
  await setDoc(doc(db, 'users', uid, 'profile', 'main'), payload, { merge: true });
}

export interface StudentCloudHydration {
  profile: StudentProfile;
  dayProgress: Record<number, DayProgressRecord>;
  masterProgress: Record<number, DayProgressRecord>;
  weeklyMocks: Record<number, WeeklyMockRecord>;
  microNotes: Record<number, string>;
  mainsAnswers: Record<number, string>;
  bookChecklist: Record<string, boolean>;
}

export type GoogleSignInResult =
  | { kind: 'signed-in'; profile: StudentProfile }
  | { kind: 'redirecting' };

export async function consumeGoogleRedirectResult(): Promise<{
  user: User;
  profile: StudentProfile;
} | null> {
  if (!auth || !db) return null;
  try {
    const result = await getRedirectResult(auth);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(OAUTH_REDIRECT_TS_KEY);
    }
    if (!result?.user) return null;
    const profile = await ensureStudentRecord(result.user);
    return { user: result.user, profile };
  } catch (error) {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(OAUTH_REDIRECT_TS_KEY);
    }
    throw error;
  }
}

function wasRecentRedirectAttempt(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(OAUTH_REDIRECT_TS_KEY);
    if (!raw) return false;
    const elapsed = Date.now() - Number(raw);
    return Number.isFinite(elapsed) && elapsed >= 0 && elapsed < 45_000;
  } catch {
    return false;
  }
}

function markRedirectAttempt(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(OAUTH_REDIRECT_TS_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }
}

export async function loginWithGoogle(): Promise<GoogleSignInResult> {
  if (!auth || !db) {
    throw new Error(
      'Firebase is not configured yet. Add your VITE_FIREBASE_* keys in .env to enable Google Sign-In.'
    );
  }
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    await credential.user.getIdToken().catch(() => undefined);
    return { kind: 'signed-in', profile: await ensureStudentRecord(credential.user) };
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';

    const shouldTryRedirect =
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      (code === 'auth/internal-error' && !wasRecentRedirectAttempt());

    if (shouldTryRedirect) {
      markRedirectAttempt();
      await signInWithRedirect(auth, googleProvider);
      return { kind: 'redirecting' };
    }
    throw error;
  }
}

export async function logoutStudent(): Promise<void> {
  if (!auth) return;
  if (auth.currentUser) {
    await signOut(auth);
  }
}

const inFlightEnsureRecord = new Map<string, Promise<StudentProfile>>();

function buildFallbackStudentProfile(user: User): StudentProfile {
  const isPartnerPreset = isPartnerProfileAccount(
    user.email,
    user.emailVerified !== false,
  );
  if (isPartnerPreset) {
    return {
      uid: user.uid,
      aspirantRollId: `IAS-${new Date().getFullYear()}-${user.uid.slice(0, 6).toUpperCase()}`,
      displayName: 'Mrs Naziya',
      email: user.email || '',
      photoURL: sanitizeHttpsUrl(user.photoURL) ?? '',
      unlockedUpToDay: 1,
      currentDay: 1,
      completedDays: [],
      totalStudyMinutes: 0,
      cadre: buildPartnerPresetCadreProfile(),
    };
  }
  const safeName = resolveAspirantDisplayName(user.displayName, user.email);
  const displayName = safeName.length >= 2 ? safeName : 'UPSC Aspirant';
  return {
    uid: user.uid,
    aspirantRollId: `IAS-${new Date().getFullYear()}-${user.uid.slice(0, 6).toUpperCase()}`,
    displayName,
    email: user.email || '',
    photoURL: sanitizeHttpsUrl(user.photoURL) ?? '',
    unlockedUpToDay: 1,
    currentDay: 1,
    completedDays: [],
    totalStudyMinutes: 0,
    cadre: DEFAULT_CADRE_PROFILE,
  };
}

function isFirestorePermissionError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return code === 'permission-denied' || /Missing or insufficient permissions/i.test(msg);
}

async function runEnsureStudentRecord(user: User, retriedAfterTokenRefresh = false): Promise<StudentProfile> {
  if (!db) {
    throw new Error('Firestore not initialized');
  }

  await user.getIdToken().catch(() => undefined);

  const profileRef = doc(db, 'users', user.uid, 'profile', 'main');
  const progressRef = doc(db, 'users', user.uid, 'progress', 'state');

  try {
    const [profileSnap, progressSnap] = await Promise.all([
      getDoc(profileRef),
      getDoc(progressRef),
    ]);

    const rollId = `IAS-${new Date().getFullYear()}-${user.uid.slice(0, 6).toUpperCase()}`;
    const safeEmail = (user.email || '').trim();
    const isPartnerPreset = isPartnerProfileAccount(
      safeEmail,
      user.emailVerified !== false,
    );
    const resolvedBaseName = isPartnerPreset
      ? 'Mrs Naziya'
      : resolveAspirantDisplayName(user.displayName, user.email);
    const safeDisplayName = resolvedBaseName.length >= 2 ? resolvedBaseName : 'UPSC Aspirant';
    const safePhotoUrl = sanitizeHttpsUrl(user.photoURL) ?? '';
    const partnerPresetCadre = isPartnerPreset
      ? buildPartnerPresetCadreProfile()
      : null;

    const pendingWrites: Promise<unknown>[] = [];

    if (!profileSnap.exists()) {
      const newProfile = {
        uid: user.uid,
        aspirantRollId: rollId,
        rollId,
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: safePhotoUrl,
        currentLevel: 1,
        tier: 'Gold',
        ...(partnerPresetCadre
          ? {
              academicStage: partnerPresetCadre.academicStage,
              institutionName: partnerPresetCadre.institutionName,
              streamOrClass: partnerPresetCadre.streamOrClass,
              homeState: partnerPresetCadre.homeState,
              district: partnerPresetCadre.district,
              targetAttemptYear: partnerPresetCadre.targetAttemptYear,
              optionalSubject: partnerPresetCadre.optionalSubject,
              examMedium: partnerPresetCadre.examMedium,
              dailyTargetHours: partnerPresetCadre.dailyTargetHours,
              careerGoalNote: partnerPresetCadre.careerGoalNote,
              profileUpdatedAt: partnerPresetCadre.profileUpdatedAt,
              cadreUpdatedAt: serverTimestamp(),
            }
          : {}),
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
        lastSeen: serverTimestamp(),
      };
      pendingWrites.push(setDoc(profileRef, newProfile));
    }

    if (!progressSnap.exists()) {
      const initialProgress = {
        unlockedUpToDay: 1,
        currentDay: 1,
        completedDays: [] as number[],
        totalStudyMinutes: 0,
        streakDays: 1,
        dayProgress: {} as Record<string, DayProgressRecord>,
        bookChecklist: {} as Record<string, boolean>,
        updatedAt: serverTimestamp(),
      };
      pendingWrites.push(setDoc(progressRef, initialProgress));
    }

    if (pendingWrites.length > 0) {
      await Promise.all(pendingWrites);
    }

    if (!profileSnap.exists() && !progressSnap.exists()) {
      return {
        uid: user.uid,
        aspirantRollId: rollId,
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: safePhotoUrl,
        unlockedUpToDay: 1,
        currentDay: 1,
        completedDays: [],
        totalStudyMinutes: 0,
        cadre: partnerPresetCadre ?? DEFAULT_CADRE_PROFILE,
      };
    }

    const pData = profileSnap.exists() ? profileSnap.data() : {};
    const sData = progressSnap.exists() ? progressSnap.data() : {};

    const existingSanitizedCadre = sanitizeCadreProfile({
      ...(pData as Partial<StudentCadreProfile>),
      displayName:
        (typeof pData.displayName === 'string' && pData.displayName) || safeDisplayName,
    });

    if (profileSnap.exists()) {
      if (
        isPartnerPreset &&
        (computeProfileCompletionPercent(existingSanitizedCadre, 'Mrs Naziya') < 100 ||
          pData.displayName !== 'Mrs Naziya')
      ) {
        const syncedPartnerCadre = buildPartnerPresetCadreProfile(existingSanitizedCadre);
        void setDoc(
          profileRef,
          {
            displayName: 'Mrs Naziya',
            academicStage: syncedPartnerCadre.academicStage,
            institutionName: syncedPartnerCadre.institutionName,
            streamOrClass: syncedPartnerCadre.streamOrClass,
            homeState: syncedPartnerCadre.homeState,
            district: syncedPartnerCadre.district,
            targetAttemptYear: syncedPartnerCadre.targetAttemptYear,
            optionalSubject: syncedPartnerCadre.optionalSubject,
            examMedium: syncedPartnerCadre.examMedium,
            dailyTargetHours: syncedPartnerCadre.dailyTargetHours,
            careerGoalNote: syncedPartnerCadre.careerGoalNote,
            profileUpdatedAt: syncedPartnerCadre.profileUpdatedAt,
            cadreUpdatedAt: serverTimestamp(),
            lastActiveAt: serverTimestamp(),
          },
          { merge: true },
        ).catch(() => {});
      } else {
        void setDoc(profileRef, { lastActiveAt: serverTimestamp() }, { merge: true }).catch(() => {});
      }
    }

    const resolvedName = isPartnerPreset
      ? 'Mrs Naziya'
      : resolveAspirantDisplayName(
          (typeof pData.displayName === 'string' && pData.displayName) || user.displayName,
          (typeof pData.email === 'string' && pData.email) || user.email,
        );
    const resolvedCadre = isPartnerPreset
      ? buildPartnerPresetCadreProfile(existingSanitizedCadre)
      : sanitizeCadreProfile({
          ...(pData as Partial<StudentCadreProfile>),
          displayName: resolvedName,
        });
    return {
      uid: user.uid,
      aspirantRollId:
        typeof pData.aspirantRollId === 'string' && pData.aspirantRollId.trim()
          ? pData.aspirantRollId
          : rollId,
      displayName: resolvedName,
      email: (typeof pData.email === 'string' && pData.email) || safeEmail,
      photoURL:
        sanitizeHttpsUrl(typeof pData.photoURL === 'string' ? pData.photoURL : undefined) ??
        safePhotoUrl,
      unlockedUpToDay: typeof sData.unlockedUpToDay === 'number' ? sData.unlockedUpToDay : 1,
      currentDay:
        typeof sData.currentDay === 'number'
          ? sData.currentDay
          : typeof sData.unlockedUpToDay === 'number'
            ? sData.unlockedUpToDay
            : 1,
      unlockedMasterLevel:
        typeof sData.unlockedMasterLevel === 'number'
          ? Math.max(0, Math.min(5, sData.unlockedMasterLevel))
          : 0,
      completedDays: Array.isArray(sData.completedDays) ? sData.completedDays : [],
      totalStudyMinutes: typeof sData.totalStudyMinutes === 'number' ? sData.totalStudyMinutes : 0,
      cadre: resolvedCadre,
    };
  } catch (error) {
    if (!retriedAfterTokenRefresh && isFirestorePermissionError(error)) {
      await user.getIdToken(true).catch(() => undefined);
      return runEnsureStudentRecord(user, true);
    }
    if (isFirestorePermissionError(error)) {
      console.warn(
        '[BharatIAS Firebase] Cloud profile/progress read or create was denied by Firestore rules; falling back to local verified session.',
        error,
      );
      return buildFallbackStudentProfile(user);
    }
    throw error;
  }
}

// Guarantees returning students (e.g., Day 30) load their saved day while new students start at Day 1
export function ensureStudentRecord(user: User): Promise<StudentProfile> {
  const existing = inFlightEnsureRecord.get(user.uid);
  if (existing) return existing;

  const task = runEnsureStudentRecord(user).finally(() => {
    if (inFlightEnsureRecord.get(user.uid) === task) {
      inFlightEnsureRecord.delete(user.uid);
    }
  });
  inFlightEnsureRecord.set(user.uid, task);
  return task;
}

export async function loadStudentHydration(user: User): Promise<StudentCloudHydration> {
  const profile = await ensureStudentRecord(user);
  if (!db || !auth?.currentUser || auth.currentUser.uid !== user.uid) {
    return {
      profile,
      dayProgress: {},
      masterProgress: {},
      weeklyMocks: {},
      microNotes: {},
      mainsAnswers: {},
      bookChecklist: {},
    };
  }

  const progressRef = doc(db, 'users', user.uid, 'progress', 'state');
  const quizCol = collection(db, 'users', user.uid, 'quiz_attempts');
  const mocksCol = collection(db, 'users', user.uid, 'weekly_mocks');
  const notesCol = collection(db, 'users', user.uid, 'micro_notes');

  const [progressSnap, quizSnaps, mockSnaps, noteSnaps] = await Promise.all([
    getDoc(progressRef).catch(() => null),
    getDocs(quizCol).catch(() => null),
    getDocs(mocksCol).catch(() => null),
    getDocs(notesCol).catch(() => null),
  ]);

  const progressData = progressSnap && progressSnap.exists() ? progressSnap.data() : {};
  const dayProgress: Record<number, DayProgressRecord> = {};
  if (progressData.dayProgress && typeof progressData.dayProgress === 'object') {
    Object.assign(dayProgress, progressData.dayProgress);
  }
  const masterProgress: Record<number, DayProgressRecord> = {};
  if (progressData.masterProgress && typeof progressData.masterProgress === 'object') {
    Object.assign(masterProgress, progressData.masterProgress);
  }

  quizSnaps?.forEach((snap) => {
    const d = snap.data();
    if (typeof d.day === 'number') {
      const existing = dayProgress[d.day];
      dayProgress[d.day] = {
        completed: Boolean(d.passed || existing?.completed),
        bestScorePercent: Math.max(existing?.bestScorePercent ?? 0, d.percentage ?? 0),
        lastScorePercent: d.percentage ?? existing?.lastScorePercent ?? 0,
        attempts: d.attempts ?? existing?.attempts ?? 1,
        completedAt: existing?.completedAt,
        slotChecks: existing?.slotChecks ?? {
          slot1: false,
          slot2: false,
          slot3: false,
          slot4: Boolean(d.passed),
        },
      };
    }
  });

  const weeklyMocks: Record<number, WeeklyMockRecord> = {};
  mockSnaps?.forEach((snap) => {
    const m = snap.data();
    if (typeof m.weekNumber === 'number') {
      weeklyMocks[m.weekNumber] = {
        weekNumber: m.weekNumber,
        scoreOutOf250: m.scoreOutOf250 ?? 0,
        accuracyPercent: m.accuracyPercent ?? 0,
        correctCount: m.correctCount ?? 0,
        wrongCount: m.wrongCount ?? 0,
        unattemptedCount: m.unattemptedCount ?? 0,
        passed: Boolean(m.passed),
        attemptedAt: m.attemptedAt ?? new Date().toISOString(),
      };
    }
  });

  const microNotes: Record<number, string> = {};
  const mainsAnswers: Record<number, string> = {};
  noteSnaps?.forEach((snap) => {
    const n = snap.data();
    if (typeof n.day === 'number') {
      if (typeof n.contentMarkdown === 'string') microNotes[n.day] = n.contentMarkdown;
      if (typeof n.mainsAnswer === 'string') mainsAnswers[n.day] = n.mainsAnswer;
    }
  });

  return {
    profile,
    dayProgress,
    masterProgress,
    weeklyMocks,
    microNotes,
    mainsAnswers,
    bookChecklist: (progressData.bookChecklist as Record<string, boolean>) ?? {},
  };
}

export async function syncProfileProgressMetadata(
  uid: string,
  input: {
    currentLevel: number;
    tier: string;
    rollId?: string;
  },
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const clampedLevel = Math.max(1, Math.min(735, Math.round(input.currentLevel)));
  const payload: Record<string, unknown> = {
    currentLevel: clampedLevel,
    tier: input.tier.trim().slice(0, 80),
    lastSeen: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  };
  if (input.rollId && input.rollId.trim()) {
    payload.rollId = input.rollId.trim().slice(0, 64);
  }
  await setDoc(doc(db, 'users', uid, 'profile', 'main'), payload, { merge: true });
}

export async function syncStudentProgressState(
  uid: string,
  payload: {
    unlockedUpToDay: number;
    currentDay: number;
    unlockedMasterLevel?: number;
    completedDays: number[];
    totalStudyMinutes: number;
    streakDays: number;
    dayProgress: Record<number, DayProgressRecord>;
    masterProgress?: Record<number, DayProgressRecord>;
    bookChecklist: Record<string, boolean>;
  }
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const unlockedUpToDay = Math.max(1, Math.min(730, Math.round(payload.unlockedUpToDay || 1)));
  const currentDay = Math.max(1, Math.min(unlockedUpToDay, Math.round(payload.currentDay || 1)));
  const unlockedMasterLevel = Math.max(0, Math.min(5, Math.round(payload.unlockedMasterLevel || 0)));
  const progressRef = doc(db, 'users', uid, 'progress', 'state');
  await setDoc(
    progressRef,
    {
      unlockedUpToDay,
      currentDay,
      unlockedMasterLevel,
      completedDays: Array.isArray(payload.completedDays) ? payload.completedDays.slice(0, 730) : [],
      totalStudyMinutes: Math.max(0, Number(payload.totalStudyMinutes) || 0),
      streakDays: Math.max(0, Math.min(100000, Math.round(payload.streakDays || 0))),
      dayProgress: payload.dayProgress && typeof payload.dayProgress === 'object' ? payload.dayProgress : {},
      masterProgress:
        payload.masterProgress && typeof payload.masterProgress === 'object' ? payload.masterProgress : {},
      bookChecklist: payload.bookChecklist && typeof payload.bookChecklist === 'object' ? payload.bookChecklist : {},
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function syncQuizAttemptToCloud(
  uid: string,
  attempt: {
    day: number;
    scoreOutOf30: number;
    correctCount?: number;
    totalQuestions?: number;
    subjectScores: Array<{ subject: string; correct: number; total: number }>;
    percentage: number;
    passed: boolean;
    weakTags: string[];
    timeTakenSec: number;
    attempts: number;
    warningCount?: number;
    malpracticeLogs?: MalpracticeLogEntry[];
    terminatedByMalpractice?: boolean;
  }
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const ref = doc(db, 'users', uid, 'quiz_attempts', `day_${String(attempt.day).padStart(3, '0')}`);
  const safeNormalizedOutOf30 = Math.min(30, Math.max(0, attempt.scoreOutOf30));
  await setDoc(
    ref,
    {
      ...attempt,
      scoreOutOf30: safeNormalizedOutOf30,
      attemptedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function syncWeeklyMockToCloud(
  uid: string,
  mock: WeeklyMockRecord & {
    totalQuestions?: number;
    timeTakenSec?: number;
    subjectBreakdown?: unknown;
  }
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const ref = doc(
    db,
    'users',
    uid,
    'weekly_mocks',
    `week_${String(mock.weekNumber).padStart(3, '0')}`
  );
  await setDoc(
    ref,
    {
      totalQuestions: 250,
      ...mock,
    },
    { merge: true }
  );
}

export async function syncMicroNoteToCloud(
  uid: string,
  note: {
    day: number;
    subject: string;
    contentMarkdown?: string;
    mainsAnswer?: string;
  }
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const ref = doc(db, 'users', uid, 'micro_notes', `day_${String(note.day).padStart(3, '0')}`);
  await setDoc(
    ref,
    {
      ...note,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export interface InterviewReportCloudPayload {
  reportId: string;
  trackId: string;
  trackTitle: string;
  overallScore100: number;
  upscScale10: number;
  upscMarks275: number;
  passed: boolean;
  pillars: {
    contentDepth: number;
    pronunciationClarity: number;
    confidenceStructure: number;
    dafAlignment: number;
  };
  avgWpm: number;
  totalWords: number;
  totalFillers: number;
  flaggedWords: Array<{
    word: string;
    syllables: string;
    heardAs: string;
    confidencePercent: number;
  }>;
  turnBreakdowns: Array<{
    turnNumber: number;
    questioner: string;
    question: string;
    whatYouSaid: string;
    whatWentWrong: string;
    howToImproveNextTime: string;
    modelAnswer: string;
    wpm: number;
  }>;
  executiveSummary: string;
  sourceMode: 'live_ai' | 'offline_rubric';
}

export async function saveInterviewReportToCloud(
  uid: string,
  report: InterviewReportCloudPayload
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const ref = doc(db, 'users', uid, 'interview_reports', report.reportId);
  await setDoc(
    ref,
    {
      ...report,
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export interface MainsSubmissionCloudPayload {
  submissionId: string;
  dayNumber: number;
  questionId: string;
  format: '10M' | '15M';
  questionPrompt: string;
  sheetCount: number;
  sheetNames: string[];
  timeTakenSec: number;
  submittedWithinGrace: boolean;
  evaluation: Record<string, unknown>;
  createdAt?: string;
}

export async function syncMainsSubmissionToCloud(
  uid: string,
  submission: MainsSubmissionCloudPayload,
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const ref = doc(db, 'users', uid, 'mains_submissions', submission.submissionId);
  const nowIso = new Date().toISOString();
  await setDoc(
    ref,
    {
      ...submission,
      questionPrompt: submission.questionPrompt.slice(0, 5000),
      sheetNames: submission.sheetNames.slice(0, 4),
      createdAt: submission.createdAt || nowIso,
      updatedAt: nowIso,
    },
    { merge: true },
  );
}

export async function loadMainsSubmissionsFromCloud(
  uid: string,
): Promise<MainsSubmissionCloudPayload[]> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return [];
  const colRef = collection(db, 'users', uid, 'mains_submissions');
  let snaps;
  try {
    snaps = await getDocs(colRef);
  } catch {
    return [];
  }
  const items: MainsSubmissionCloudPayload[] = [];
  snaps.forEach((snap) => {
    const data = snap.data() as Partial<MainsSubmissionCloudPayload>;
    if (
      typeof data.submissionId === 'string' &&
      typeof data.dayNumber === 'number' &&
      data.evaluation &&
      typeof data.evaluation === 'object'
    ) {
      items.push(data as MainsSubmissionCloudPayload);
    }
  });
  return items.sort((a, b) => {
    const tA = Date.parse(a.createdAt || String((a.evaluation as Record<string, unknown>)?.evaluatedAt || ''));
    const tB = Date.parse(b.createdAt || String((b.evaluation as Record<string, unknown>)?.evaluatedAt || ''));
    return (Number.isFinite(tB) ? tB : 0) - (Number.isFinite(tA) ? tA : 0);
  });
}

export interface MistakeVaultCloudEntry {
  id: string;
  source: 'prelims' | 'mains';
  levelNumber: number;
  gsPaper: string;
  topic: string;
  questionStem: string;
  options: string[];
  correctIndex: number | null;
  selectedIndex: number | null;
  explanation: string;
  missedCount: number;
  mastered: boolean;
  lastMissedAt: string;
  reviewIntervalDays: number;
  nextReviewAt: string;
  updatedAt?: string;
}

export async function syncMistakeVaultEntryToCloud(
  uid: string,
  entry: MistakeVaultCloudEntry,
): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `mv_${Date.now()}`;
  const ref = doc(db, 'users', uid, 'mistake_vault', safeId);
  await setDoc(
    ref,
    {
      id: safeId,
      source: entry.source,
      levelNumber: Math.max(1, Math.min(735, Math.round(entry.levelNumber))),
      gsPaper: entry.gsPaper.slice(0, 120),
      topic: entry.topic.slice(0, 300),
      questionStem: entry.questionStem.slice(0, 3000),
      options: Array.isArray(entry.options) ? entry.options.slice(0, 8) : [],
      correctIndex: entry.correctIndex,
      selectedIndex: entry.selectedIndex,
      explanation: (entry.explanation || '').slice(0, 5000),
      missedCount: Math.max(1, Math.min(10000, Math.round(entry.missedCount || 1))),
      mastered: Boolean(entry.mastered),
      lastMissedAt: (entry.lastMissedAt || new Date().toISOString()).slice(0, 40),
      reviewIntervalDays: Math.max(0, Math.min(365, entry.reviewIntervalDays || 0)),
      nextReviewAt: (entry.nextReviewAt || '').slice(0, 40),
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );
}

export async function loadMistakeVaultFromCloud(
  uid: string,
): Promise<MistakeVaultCloudEntry[]> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return [];
  const colRef = collection(db, 'users', uid, 'mistake_vault');
  let snaps;
  try {
    snaps = await getDocs(colRef);
  } catch {
    return [];
  }
  const items: MistakeVaultCloudEntry[] = [];
  snaps.forEach((snap) => {
    const d = snap.data() as Partial<MistakeVaultCloudEntry>;
    if (
      typeof d.id === 'string' &&
      (d.source === 'prelims' || d.source === 'mains') &&
      typeof d.levelNumber === 'number' &&
      typeof d.questionStem === 'string'
    ) {
      items.push({
        id: d.id,
        source: d.source,
        levelNumber: d.levelNumber,
        gsPaper: typeof d.gsPaper === 'string' ? d.gsPaper : 'General Studies',
        topic: typeof d.topic === 'string' ? d.topic : '',
        questionStem: d.questionStem,
        options: Array.isArray(d.options) ? d.options : [],
        correctIndex: typeof d.correctIndex === 'number' ? d.correctIndex : null,
        selectedIndex: typeof d.selectedIndex === 'number' ? d.selectedIndex : null,
        explanation: typeof d.explanation === 'string' ? d.explanation : '',
        missedCount: typeof d.missedCount === 'number' ? d.missedCount : 1,
        mastered: Boolean(d.mastered),
        lastMissedAt: typeof d.lastMissedAt === 'string' ? d.lastMissedAt : '',
        reviewIntervalDays: typeof d.reviewIntervalDays === 'number' ? d.reviewIntervalDays : 0,
        nextReviewAt: typeof d.nextReviewAt === 'string' ? d.nextReviewAt : '',
        updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
      });
    }
  });
  return items;
}


