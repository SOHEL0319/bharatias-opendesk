import { Heart } from 'lucide-react';
import { useId } from 'react';

export interface PartnerHeartbeatLoaderProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  compact?: boolean;
  className?: string;
}

export function PartnerHeartbeatLoader({
  label,
  size = 'md',
  compact = false,
  className = '',
}: PartnerHeartbeatLoaderProps) {
  const gradId = useId();
  const resolvedSize = compact ? 'sm' : size;

  if (resolvedSize === 'sm') {
    return (
      <span
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-1.5 ${className}`.trim()}
      >
        <Heart
          aria-hidden="true"
          className="partner-heartbeat-icon h-3.5 w-3.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]"
          strokeWidth={1.75}
        />
        <svg
          width="24"
          height="12"
          viewBox="0 0 28 14"
          fill="none"
          aria-hidden="true"
          className="shrink-0 overflow-visible"
        >
          <path
            d="M1 7 H7 L10 3 L13 11 L16 2 L19 10 L21 7 H27"
            stroke="rgba(255, 77, 141, 0.25)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M1 7 H7 L10 3 L13 11 L16 2 L19 10 L21 7 H27"
            pathLength="260"
            stroke="#ff4d8d"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="partner-ecg-wave"
          />
        </svg>
        {label ? <span>{label}</span> : null}
      </span>
    );
  }

  const isLarge = resolvedSize === 'lg';
  const boxSizeClass = isLarge ? 'h-16 w-16' : 'h-14 w-14';
  const heartSizeClass = isLarge ? 'h-7 w-7' : 'h-6 w-6';
  const ringInsetClass = isLarge ? 'h-16 w-16' : 'h-14 w-14';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-center ${className}`.trim()}
    >
      <div className={`relative flex ${boxSizeClass} items-center justify-center`}>
        <span
          aria-hidden="true"
          className={`partner-heart-ring pointer-events-none absolute ${ringInsetClass} rounded-full border border-[#ff4d8d]/45 bg-[#ff4d8d]/15`}
        />
        <span
          aria-hidden="true"
          style={{ animationDelay: '0.75s' }}
          className={`partner-heart-ring pointer-events-none absolute ${ringInsetClass} rounded-full border border-[#f472b6]/40 bg-[#f472b6]/10`}
        />
        <span
          className={`relative z-10 flex ${boxSizeClass} items-center justify-center rounded-full border border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-pink-50 shadow-[0_0_24px_rgba(255,77,141,0.28)] dark:border-rose-500/35 dark:from-rose-950/60 dark:via-zinc-900 dark:to-pink-950/50`}
        >
          <Heart
            aria-hidden="true"
            className={`partner-heartbeat-icon ${heartSizeClass} fill-[#ff4d8d] text-[#ff4d8d] drop-shadow-[0_0_8px_rgba(255,77,141,0.5)]`}
            strokeWidth={1.75}
          />
        </span>
      </div>

      <svg
        width="180"
        height="36"
        viewBox="0 0 180 36"
        fill="none"
        aria-hidden="true"
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff4d8d" />
            <stop offset="52%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>
        </defs>
        <path
          d="M4 18 H44 L54 11 L61 25 L69 5 L78 31 L85 18 H102 L109 13 L115 23 L121 7 L128 29 L134 18 H176"
          stroke="rgba(255, 77, 141, 0.18)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 18 H44 L54 11 L61 25 L69 5 L78 31 L85 18 H102 L109 13 L115 23 L121 7 L128 29 L134 18 H176"
          pathLength="260"
          stroke={`url(#${gradId})`}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="partner-ecg-wave"
        />
      </svg>

      {label ? (
        <p className="text-xs font-medium tracking-wide text-rose-700 dark:text-rose-200">
          {label}
        </p>
      ) : null}
    </div>
  );
}
