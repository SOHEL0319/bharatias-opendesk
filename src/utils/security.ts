const YOUTUBE_VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;
const APP_URL_BASE = 'https://bharatias.invalid';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export function sanitizeHttpsUrl(value: unknown): string | null {
  if (!isNonEmptyString(value) || !/^https:\/\//i.test(value.trim())) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function sanitizeYouTubeEmbedUrl(value: unknown): string | null {
  const safeUrl = sanitizeHttpsUrl(value);
  if (!safeUrl) return null;

  try {
    const url = new URL(safeUrl);
    if (
      url.hostname !== 'www.youtube-nocookie.com' ||
      url.port ||
      !/^\/embed\/[a-zA-Z0-9_-]{11}$/.test(url.pathname) ||
      url.hash
    ) {
      return null;
    }

    const allowedParams = new Set(['rel', 'start', 'end', 'autoplay', 'modestbranding', 'playsinline']);
    const seenParams = new Set<string>();
    for (const [key, paramValue] of url.searchParams) {
      if (!allowedParams.has(key) || seenParams.has(key) || !/^\d{1,8}$/.test(paramValue)) return null;
      if (['rel', 'autoplay', 'modestbranding', 'playsinline'].includes(key) && !['0', '1'].includes(paramValue)) {
        return null;
      }
      seenParams.add(key);
    }
    return url.href;
  } catch {
    return null;
  }
}

export function buildYouTubeEmbedUrl(
  videoId: unknown,
  options: {
    start?: number;
    end?: number;
    autoplay?: boolean;
    modestbranding?: boolean;
    playsinline?: boolean;
    noRelated?: boolean;
  } = {},
): string | null {
  if (typeof videoId !== 'string' || !YOUTUBE_VIDEO_ID.test(videoId)) return null;
  const url = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
  if (options.noRelated) url.searchParams.set('rel', '0');
  if (options.modestbranding) url.searchParams.set('modestbranding', '1');
  if (options.playsinline) url.searchParams.set('playsinline', '1');
  if (Number.isSafeInteger(options.start) && (options.start ?? -1) >= 0) {
    url.searchParams.set('start', String(options.start));
  }
  if (Number.isSafeInteger(options.end) && (options.end ?? -1) >= 0) {
    url.searchParams.set('end', String(options.end));
  }
  if (options.autoplay) url.searchParams.set('autoplay', '1');
  return sanitizeYouTubeEmbedUrl(url.href);
}

export function buildYouTubeWatchUrl(
  videoId: unknown,
  startSeconds?: number,
): string | null {
  if (typeof videoId !== 'string' || !YOUTUBE_VIDEO_ID.test(videoId)) return null;
  const start =
    typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
      ? Math.floor(startSeconds)
      : 0;
  return sanitizeHttpsUrl(
    start > 0
      ? `https://www.youtube.com/watch?v=${videoId}&t=${start}s`
      : `https://www.youtube.com/watch?v=${videoId}`,
  );
}

export function resolveDirectYouTubeWatchUrl(
  rawYoutubeUrl: unknown,
  videoId: unknown,
  startSeconds?: number,
): string | null {
  const fromId = buildYouTubeWatchUrl(videoId, startSeconds);
  const safeRaw = sanitizeHttpsUrl(rawYoutubeUrl);
  if (!safeRaw) return fromId;
  try {
    const parsed = new URL(safeRaw);
    const start =
      typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
        ? Math.floor(startSeconds)
        : 0;
    if (start > 0 && !parsed.searchParams.has('t') && !parsed.searchParams.has('start')) {
      parsed.searchParams.set('t', `${start}s`);
    }
    return sanitizeHttpsUrl(parsed.href) ?? fromId;
  } catch {
    return fromId;
  }
}

export function sanitizeAssetUrl(value: unknown): string | null {
  if (!isNonEmptyString(value)) return null;
  const raw = value.trim();
  const safeHttpsUrl = sanitizeHttpsUrl(raw);
  if (safeHttpsUrl) return safeHttpsUrl;
  if (raw.startsWith('//') || raw.includes('\\') || /^[a-z][a-z\d+.-]*:/i.test(raw)) {
    if (!raw.toLowerCase().startsWith('blob:') || typeof window === 'undefined') return null;
    try {
      const url = new URL(raw);
      return url.origin === window.location.origin ? url.href : null;
    } catch {
      return null;
    }
  }
  if (!raw.startsWith('/')) return null;
  try {
    const url = new URL(raw, APP_URL_BASE);
    return url.origin === APP_URL_BASE ? `${url.pathname}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
}

export function sanitizeDownloadUrl(value: unknown): string | null {
  if (!isNonEmptyString(value) || typeof window === 'undefined') return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'blob:' && url.origin === window.location.origin ? url.href : null;
  } catch {
    return null;
  }
}

function stripUnsafeKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripUnsafeKeys);
  if (typeof value !== 'object' || value === null) return value;

  const safe: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    safe[key] = stripUnsafeKeys(entry);
  }
  return safe;
}

export function parseSafeJson(value: string): unknown {
  return stripUnsafeKeys(JSON.parse(value) as unknown);
}
