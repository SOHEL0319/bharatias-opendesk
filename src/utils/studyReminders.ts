export type ReminderTimeSlot = '06:00' | '08:00' | '19:00' | '21:00';

export const REMINDER_TIME_SLOTS: Array<{ value: ReminderTimeSlot; label: string }> = [
  { value: '06:00', label: '06:00 AM' },
  { value: '08:00', label: '08:00 AM' },
  { value: '19:00', label: '07:00 PM' },
  { value: '21:00', label: '09:00 PM' },
];

export interface StudyReminderPrefs {
  enabled: boolean;
  timeSlot: ReminderTimeSlot;
  lastSentDate?: string;
}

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

export async function requestReminderPermission(): Promise<'granted' | 'denied' | 'default' | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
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

  if (typeof window === 'undefined' || !('Notification' in window)) {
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
      statusText:
        'Notifications are blocked in your browser. Click the site settings icon in the address bar -> Notifications -> Allow.',
      usedInAppFallback: true,
    };
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      statusText: 'Notification permission was dismissed. Click Allow when prompted to preview reminders.',
      usedInAppFallback: true,
    };
  }

  const notificationOptions: NotificationOptions & { renotify?: boolean } = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: uniqueTag,
    requireInteraction: true,
    renotify: true,
    silent: false,
  };

  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker?.getRegistration() : undefined;
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, notificationOptions);
      return {
        ok: true,
        statusText: "Test notification sent! Check your system tray if you didn't see a banner.",
      };
    }

    new Notification(title, notificationOptions);
    return {
      ok: true,
      statusText: "Test notification sent! Check your system tray if you didn't see a banner.",
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'System notification API threw an error.';
    return {
      ok: false,
      statusText: `Could not trigger OS banner (${reason}). Showing an in-app preview instead.`,
      usedInAppFallback: true,
    };
  }
}

/**
 * Checks whether an explicitly enabled opt-in daily reminder is due today.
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
    `bharatias-test-${Date.now()}`,
  );

  if (res.ok) {
    saveReminderPrefs(scope, { ...prefs, lastSentDate: today });
    return true;
  }
  return false;
}
