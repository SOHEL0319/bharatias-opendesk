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

export async function sendStudyReminderNotification(
  title: string,
  body: string,
): Promise<{ ok: boolean; statusText: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      ok: false,
      statusText: 'Notifications are not supported in this browser.',
    };
  }

  if (Notification.permission !== 'granted') {
    return {
      ok: false,
      statusText:
        Notification.permission === 'denied'
          ? 'Browser notifications are blocked for this site. Enable them in browser settings if desired.'
          : 'Grant notification permission first to receive local study reminders.',
    };
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/ias-opendesk-logo.png',
          badge: '/ias-opendesk-logo.png',
          tag: 'bharatias-daily-study-reminder',
        });
        return { ok: true, statusText: 'Reminder sent via BharatIAS OpenDesk PWA.' };
      }
    }
  } catch {
    // fall through cleanly to direct Notification API
  }

  try {
    new Notification(title, {
      body,
      icon: '/ias-opendesk-logo.png',
      tag: 'bharatias-daily-study-reminder',
    });
    return { ok: true, statusText: 'Local browser reminder delivered.' };
  } catch {
    return {
      ok: false,
      statusText: 'Unable to display system notification in this browser context.',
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

  const res = await sendStudyReminderNotification(
    `BharatIAS OpenDesk · Level ${currentLevel} Session`,
    `Stay consistent today: complete your 3 reading units, review flashcards, and clear Level ${currentLevel}.`,
  );

  if (res.ok) {
    saveReminderPrefs(scope, { ...prefs, lastSentDate: today });
    return true;
  }
  return false;
}
