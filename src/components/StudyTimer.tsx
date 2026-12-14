import { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';

interface StudyTimerProps {
  onMinutesLogged: (minutes: number) => void;
  totalMinutesLogged: number;
  darkMode: boolean;
}

type SlotPreset = {
  id: 'full' | 'slot1' | 'slot2' | 'slot3' | 'slot4';
  label: string;
  shortLabel: string;
  minutes: number;
};

const PRESETS: SlotPreset[] = [
  { id: 'full', label: 'Full 3-Hr Session (180m)', shortLabel: '180m', minutes: 180 },
  { id: 'slot1', label: 'Slot 1: Editorial (45m)', shortLabel: '45m', minutes: 45 },
  { id: 'slot2', label: 'Slot 2: Static Book (90m)', shortLabel: '90m', minutes: 90 },
  { id: 'slot3', label: 'Slot 3: Video + Map (30m)', shortLabel: '30m', minutes: 30 },
  { id: 'slot4', label: 'Slot 4: Quiz + Mains (15m)', shortLabel: '15m', minutes: 15 },
];

export function StudyTimer({ onMinutesLogged, totalMinutesLogged, darkMode }: StudyTimerProps) {
  const [selectedPreset, setSelectedPreset] = useState<SlotPreset>(PRESETS[0]);
  const [secondsLeft, setSecondsLeft] = useState<number>(PRESETS[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [secondTicker, setSecondTicker] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
      setSecondTicker((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (secondTicker > 0 && secondTicker % 60 === 0) {
      onMinutesLogged(1);
    }
  }, [secondTicker, onMinutesLogged]);

  const handleSelectPreset = (preset: SlotPreset) => {
    setRunning(false);
    setSelectedPreset(preset);
    setSecondsLeft(preset.minutes * 60);
  };

  const totalSeconds = selectedPreset.minutes * 60;
  const elapsedPercent = Math.min(100, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100));

  const hours = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const formatted =
    hours > 0
      ? `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        darkMode
          ? 'border-slate-700 bg-slate-900/90 text-slate-100'
          : 'border-amber-200/80 bg-gradient-to-br from-white via-amber-50/40 to-orange-50/30 text-slate-900 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Flexible 3-Hour Level Timer
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {selectedPreset.label} • Logged: <span className="font-semibold">{totalMinutesLogged} mins</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-code text-2xl font-bold tracking-tight sm:text-3xl">{formatted}</span>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{running ? 'Pause' : 'Start'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(selectedPreset.minutes * 60);
            }}
            aria-label="Reset timer"
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition ${
              darkMode
                ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 transition-all duration-300"
          style={{ width: `${elapsedPercent}%` }}
        />
      </div>

      {/* Preset pills */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => {
          const active = preset.id === selectedPreset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : darkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-white/90 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {preset.id === 'full' ? 'Full 180m' : `${preset.id.toUpperCase()} (${preset.shortLabel})`}
            </button>
          );
        })}
      </div>
    </div>
  );
}
