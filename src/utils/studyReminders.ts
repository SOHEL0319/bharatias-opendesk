import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';

export type ReminderTimeSlot = '06:00' | '08:00' | '19:00' | '21:00';

export const REMINDER_TIME_SLOTS: Array<{ value: ReminderTimeSlot; label: string }> = [
  { value: '06:00', label: '06:00 AM' },
  { value: '08:00', label: '08:00 AM' },
  { value: '19:00', label: '07:00 PM' },
  { value: '21:00', label: '09:00 PM' },
];

export interface WebPushSubscriptionPayload {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface StudyReminderPrefs {
  enabled: boolean;
  timeSlot: ReminderTimeSlot;
  lastSentDate?: string;
  cloudSynced?: boolean;
  pushSubscribed?: boolean;
}

export type ReminderPermissionSupportState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'ios_install_required'
  | 'unsupported';

const DEFAULT_PREFS: StudyReminderPrefs = {
  enabled: false,
  timeSlot: '08:00',
};

function getReminderKey(scope: string | null | undefined): string {
  const safeScope = scope?.trim() || 'local';
  return `bharatias_study_reminder_v1_${safeScope}`;
}

function getTodayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isIosNonStandaloneBrowser(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIosDevice =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIosDevice) return false;
  const navStandalone = Boolean((navigator as { standalone?: boolean }).standalone);
  const displayStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return !navStandalone && !displayStandalone;
}

export function getReminderSupportState(): ReminderPermissionSupportState {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'unsupported';
  }
  if (isIosNonStandaloneBrowser()) {
    return 'ios_install_required';
  }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'default';
}

export function loadReminderPrefs(scope: string | null | undefined): StudyReminderPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(getReminderKey(scope));
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<StudyReminderPrefs>;
    const validSlot = REMINDER_TIME_SLOTS.some((s) => s.value === parsed.timeSlot)
      ? (parsed.timeSlot as ReminderTimeSlot)
      : '08:00';
    return {
      enabled: Boolean(parsed.enabled),
      timeSlot: validSlot,
      lastSentDate: typeof parsed.lastSentDate === 'string' ? parsed.lastSentDate : undefined,
      cloudSynced: typeof parsed.cloudSynced === 'boolean' ? parsed.cloudSynced : undefined,
      pushSubscribed: typeof parsed.pushSubscribed === 'boolean' ? parsed.pushSubscribed : undefined,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveReminderPrefs(
  scope: string | null | undefined,
  prefs: StudyReminderPrefs,
): StudyReminderPrefs {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getReminderKey(scope), JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }
  return prefs;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function serializePushSubscription(sub: PushSubscription | null): WebPushSubscriptionPayload | null {
  if (!sub) return null;
  const json = typeof sub.toJSON === 'function' ? sub.toJSON() : null;
  const endpoint = json?.endpoint || sub.endpoint || '';
  const p256dh = json?.keys?.p256dh || '';
  const authKey = json?.keys?.auth || '';
  if (!endpoint || !p256dh || !authKey) return null;
  return {
    endpoint,
    expirationTime: typeof json?.expirationTime === 'number' ? json.expirationTime : null,
    keys: {
      p256dh,
      auth: authKey,
    },
  };
}

async function ensureActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    let reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    }
    const readyReg = await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready,
      new Promise<ServiceWorkerRegistration | null>((resolve) =>
        window.setTimeout(() => resolve(reg ?? null), 3500),
      ),
    ]);
    return readyReg || reg || null;
  } catch {
    return null;
  }
}

export async function requestReminderPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported' | 'ios_install_required'
> {
  const support = getReminderSupportState();
  if (support === 'ios_install_required' || support === 'unsupported') {
    return support;
  }
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    const res = await Notification.requestPermission();
    return res;
  } catch {
    return Notification.permission;
  }
}

export async function registerAndSubscribeStudyPush(): Promise<{
  permissionState: 'granted' | 'denied' | 'default' | 'unsupported' | 'ios_install_required';
  subscription: WebPushSubscriptionPayload | null;
  fcmToken: string | null;
}> {
  const permissionState = await requestReminderPermission();
  if (permissionState !== 'granted') {
    return { permissionState, subscription: null, fcmToken: null };
  }

  const reg = await ensureActiveServiceWorkerRegistration();
  if (!reg) {
    return { permissionState: 'granted', subscription: null, fcmToken: null };
  }

  const vapidPublicKey = (
    import.meta.env.VITE_FIREBASE_VAPID_KEY ||
    import.meta.env.VITE_WEB_PUSH_VAPID_KEY ||
    ''
  ).trim();

  let subscription: WebPushSubscriptionPayload | null = null;
  if ('pushManager' in reg) {
    try {
      const existingSub = await reg.pushManager.getSubscription();
      if (existingSub) {
        subscription = serializePushSubscription(existingSub);
      } else if (vapidPublicKey) {
        const freshSub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
        subscription = serializePushSubscription(freshSub);
      }
    } catch {
      // PushManager subscription requires valid VAPID key & secure origin
    }
  }

  let fcmToken: string | null = null;
  if (isFirebaseConfigured && vapidPublicKey && auth?.app) {
    try {
      const messagingMod = await import('firebase/messaging');
      const supported = await messagingMod.isSupported().catch(() => false);
      if (supported) {
        const messaging = messagingMod.getMessaging(auth.app);
        const token = await messagingMod.getToken(messaging, {
          vapidKey: vapidPublicKey,
          serviceWorkerRegistration: reg,
        });
        if (typeof token === 'string' && token.trim().length > 0) {
          fcmToken = token.trim();
        }
      }
    } catch {
      // Fall back to standard Web Push subscription if FCM registration fails
    }
  }

  return { permissionState: 'granted', subscription, fcmToken };
}

export async function syncReminderToFirestore(
  uid: string | null | undefined,
  input: {
    enabled: boolean;
    timeSlot: ReminderTimeSlot;
    subscription?: WebPushSubscriptionPayload | null;
    fcmToken?: string | null;
  },
): Promise<boolean> {
  if (!uid || !db || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return false;
  }

  try {
    const payload: Record<string, unknown> = {
      uid,
      reminderEnabled: input.enabled,
      reminderTime: input.timeSlot,
      timezone: 'Asia/Kolkata',
      updatedAt: serverTimestamp(),
    };
    if (input.subscription !== undefined) {
      payload.subscription = input.subscription;
    }
    if (input.fcmToken !== undefined) {
      payload.fcmToken = input.fcmToken;
    }
    await setDoc(doc(db, 'studyReminders', uid), payload, { merge: true });
    return true;
  } catch {
    return false;
  }
}

export async function loadReminderFromFirestore(
  uid: string | null | undefined,
): Promise<{
  reminderEnabled: boolean;
  reminderTime: ReminderTimeSlot;
  hasPushChannel: boolean;
} | null> {
  if (!uid || !db || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'studyReminders', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const rawSlot = typeof data.reminderTime === 'string' ? data.reminderTime : '08:00';
    const validSlot = REMINDER_TIME_SLOTS.some((s) => s.value === rawSlot)
      ? (rawSlot as ReminderTimeSlot)
      : '08:00';
    return {
      reminderEnabled: Boolean(data.reminderEnabled),
      reminderTime: validSlot,
      hasPushChannel: Boolean(data.subscription || data.fcmToken),
    };
  } catch {
    return null;
  }
}

export const STUDY_REMINDER_EVENT = 'bharatias-study-reminder';

export interface StudyReminderBannerDetail {
  title: string;
  slotLabel: string;
  levelNumber?: number;
  message: string;
}

export function formatReminderSlotLabel(slot: ReminderTimeSlot): string {
  return REMINDER_TIME_SLOTS.find((s) => s.value === slot)?.label ?? slot;
}

export function emitStudyReminderBanner(detail: StudyReminderBannerDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<StudyReminderBannerDetail>(STUDY_REMINDER_EVENT, { detail }));
}

export async function sendStudyReminderNotification(
  title: string,
  body: string,
  tag?: string,
): Promise<{ ok: boolean; statusText: string; usedInAppFallback?: boolean }> {
  const uniqueTag = tag || `bharatias-test-${Date.now()}`;
  const supportState = getReminderSupportState();

  if (supportState === 'ios_install_required') {
    return {
      ok: false,
      statusText: 'Your browser requires installing the app to the Home Screen for push alerts.',
      usedInAppFallback: true,
    };
  }

  if (supportState === 'unsupported') {
    return {
      ok: false,
      statusText: 'Notifications are not supported in this browser.',
      usedInAppFallback: true,
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = Notification.permission;
    }
  }

  if (permission === 'denied') {
    return {
      ok: false,
      statusText: 'Phone notifications are blocked — enable them in browser/phone Settings.',
      usedInAppFallback: true,
    };
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      statusText: 'Notification permission was dismissed. Allow notifications to preview reminders.',
      usedInAppFallback: true,
    };
  }

  const notificationOptions: NotificationOptions & { renotify?: boolean } = {
    body,
    icon: '/icon-192.png',
    badge: '/mrs-logo.png',
    tag: uniqueTag,
    requireInteraction: true,
    renotify: true,
    silent: false,
    data: { url: '/' },
  };

  try {
    const reg = await ensureActiveServiceWorkerRegistration();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, notificationOptions);
      return {
        ok: true,
        statusText: 'Test notification sent via Service Worker! Check your notification shade.',
      };
    }

    return {
      ok: false,
      statusText:
        'Service Worker registration is still initializing. Reload once or install the PWA to receive OS notifications.',
      usedInAppFallback: true,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Service Worker notification failed.';
    return {
      ok: false,
      statusText: `Could not trigger Service Worker notification (${reason}). In-app preview shown.`,
      usedInAppFallback: true,
    };
  }
}

/**
 * Fallback in-app check for users already active on the page past their reminder window.
 * Strictly never triggers `requestPermission()` automatically.
 */
export async function checkAndFireDueReminder(
  scope: string | null | undefined,
  currentLevel: number,
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  const prefs = loadReminderPrefs(scope);
  if (!prefs.enabled || Notification.permission !== 'granted') return false;

  const today = getTodayDateString();
  if (prefs.lastSentDate === today) return false;

  const [hh, mm] = prefs.timeSlot.split(':').map(Number);
  const now = new Date();
  const dueMinuteOfDay = (hh || 8) * 60 + (mm || 0);
  const nowMinuteOfDay = now.getHours() * 60 + now.getMinutes();

  if (nowMinuteOfDay < dueMinuteOfDay) return false;

  const slotLabel = formatReminderSlotLabel(prefs.timeSlot);
  const message = `Stay consistent today: complete your 3 reading units, review flashcards, and clear Level ${currentLevel}.`;

  emitStudyReminderBanner({
    title: 'Daily Study Reminder',
    slotLabel,
    levelNumber: currentLevel,
    message,
  });

  const res = await sendStudyReminderNotification(
    `BharatIAS OpenDesk · Level ${currentLevel} Session`,
    message,
    `bharatias-study-reminder`,
  );

  if (res.ok) {
    saveReminderPrefs(scope, { ...prefs, lastSentDate: today });
    return true;
  }
  return false;
}
