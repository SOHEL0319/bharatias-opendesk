import { useEffect, useState } from 'react';
import { RefreshCw, TrendingUp } from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import {
  fetchIndiaMacroSnapshot,
  getCachedMacroBaseline,
  MacroIndicator,
} from '../utils/indiaMacroIndicators';

interface IndiaMacroWidgetProps {
  darkMode: boolean;
}

export function IndiaMacroWidget({ darkMode }: IndiaMacroWidgetProps) {
  const partnerActive = useSpecialPartnerMode();
  const [indicators, setIndicators] = useState<MacroIndicator[]>(() => getCachedMacroBaseline());
  const [loading, setLoading] = useState(false);

  const refreshLive = async () => {
    setLoading(true);
    try {
      const live = await fetchIndiaMacroSnapshot();
      setIndicators(live);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshLive();
  }, []);

  const isLive = indicators.some((i) => i.source === 'Live World Bank API');

  return (
    <section
      className={`rounded-2xl border p-4 sm:p-5 ${
        darkMode
          ? 'border-emerald-900/60 bg-slate-900 text-slate-100'
          : 'border-emerald-200 bg-gradient-to-br from-white via-emerald-50/30 to-teal-50/40 text-slate-900 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold">
                World Bank Open Data — India Macro Snapshot (GS-III)
              </h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  isLive
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                {isLive ? 'Live API Connected' : 'Offline Baseline'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Zero-key official data from <span className="font-mono-code">api.worldbank.org/v2</span> for Economic Survey &amp; Mains substantiation.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refreshLive}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            darkMode
              ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
          }`}
        >
          {partnerActive && loading ? (
            <PartnerHeartbeatLoader compact />
          ) : (
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          )}
          <span>{loading ? 'Syncing...' : 'Refresh Live'}</span>
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {indicators.map((ind) => (
          <div
            key={ind.code}
            className={`rounded-xl border p-3 ${
              darkMode
                ? 'border-slate-800 bg-slate-950/70'
                : 'border-emerald-100 bg-white/90'
            }`}
          >
            <p className="text-[11px] font-semibold leading-snug text-slate-500 dark:text-slate-400">
              {ind.label}
            </p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="font-mono-code text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {ind.value}
                {ind.unit}
              </span>
              <span className="font-mono-code text-[10px] font-semibold text-slate-400">
                {ind.latestYear}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
