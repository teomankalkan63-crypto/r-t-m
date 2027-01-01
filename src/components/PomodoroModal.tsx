import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, Plus, RotateCcw, SkipForward, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { PlannerBlock } from '../types';
import {
  clampPomodoroMinutes,
  formatCountdown,
  getBlockColorClasses,
  POMODORO_PRESETS,
} from '../utils/planner';
import type { PlannerStrings } from '../utils/plannerI18n';

interface PomodoroModalProps {
  open: boolean;
  block: PlannerBlock | null;
  hasNextBlock: boolean;
  ps: PlannerStrings;
  strings: TranslationStrings;
  onClose: () => void;
  onCompleteBlock: (block: PlannerBlock) => Promise<void>;
  onNextBlock: () => void;
}

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.15);
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 1400);
  } catch {
    // Ignore audio API errors on restricted browsers
  }
}

export function PomodoroModal({
  open,
  block,
  hasNextBlock,
  ps,
  strings,
  onClose,
  onCompleteBlock,
  onNextBlock,
}: PomodoroModalProps) {
  const initialMins = clampPomodoroMinutes(block?.durationMinutes ?? 25);
  const [totalSeconds, setTotalSeconds] = useState(initialMins * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(initialMins * 60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [editingMinutes, setEditingMinutes] = useState(false);
  const [minuteDraft, setMinuteDraft] = useState(String(initialMins));
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const mins = clampPomodoroMinutes(block?.durationMinutes ?? 25);
    setTotalSeconds(mins * 60);
    setRemainingSeconds(mins * 60);
    setMinuteDraft(String(mins));
    setRunning(false);
    setFinished(false);
    setEditingMinutes(false);
  }, [open, block?.id, block?.durationMinutes]);

  useEffect(() => {
    if (!open || !running) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          setFinished(true);
          playSoftChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, running]);

  useEffect(() => {
    if (editingMinutes) {
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 20);
    }
  }, [editingMinutes]);

  if (!open) return null;

  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - remainingSeconds / totalSeconds)) : 0;
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const colorStyle = getBlockColorClasses(block?.color ?? 'forest');

  function applyMinutes(nextMinutes: number) {
    const clean = clampPomodoroMinutes(nextMinutes);
    setRunning(false);
    setFinished(false);
    setTotalSeconds(clean * 60);
    setRemainingSeconds(clean * 60);
    setMinuteDraft(String(clean));
  }

  function commitMinuteDraft() {
    const parsed = Number(minuteDraft.replace(/[^0-9]/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      applyMinutes(parsed);
    } else {
      setMinuteDraft(String(Math.max(1, Math.round(totalSeconds / 60))));
    }
    setEditingMinutes(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pomodoro-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-paper-sheet border border-paper-rule rounded-xl p-6 md:p-7 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-mono text-ink-muted flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${colorStyle.dot}`} aria-hidden="true" />
              <span>{ps.pomodoroTitle}</span>
            </p>
            <h2
              id="pomodoro-modal-title"
              className="font-display text-2xl font-medium text-ink leading-snug truncate mt-0.5"
            >
              {block ? block.title : ps.pomodoroTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-paper-soft transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Circular Timer — tap to open numeric keyboard and enter custom minutes */}
        <div className="flex flex-col items-center">
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg className="w-56 h-56 -rotate-90" viewBox="0 0 216 216" aria-hidden="true">
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                stroke="var(--color-paper-rule-soft)"
                strokeWidth="8"
              />
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                stroke={finished ? '#d97706' : 'var(--color-forest)'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
              {editingMinutes ? (
                <div className="flex items-center gap-1.5">
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={3}
                    value={minuteDraft}
                    aria-label={ps.durationLabel}
                    onChange={(e) => setMinuteDraft(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                    onBlur={commitMinuteDraft}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitMinuteDraft();
                      if (e.key === 'Escape') setEditingMinutes(false);
                    }}
                    className="w-24 h-14 text-center font-mono text-4xl font-medium text-ink bg-paper border-2 border-forest rounded-md focus:outline-none tabular-nums"
                  />
                  <span className="text-sm font-mono text-ink-muted">{ps.minutesShort}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setMinuteDraft(String(Math.max(1, Math.round(remainingSeconds / 60))));
                    setEditingMinutes(true);
                  }}
                  title={ps.pomodoroCustomHint}
                  className="px-3 py-1 rounded-md hover:bg-paper-soft transition-colors focus-visible:outline-2 focus-visible:outline-forest"
                >
                  <span className="font-mono text-5xl font-medium text-ink tabular-nums tracking-tight">
                    {formatCountdown(remainingSeconds)}
                  </span>
                </button>
              )}
              <span className="text-[11px] text-ink-muted text-center px-4">
                {finished ? ps.pomodoroFinished : ps.pomodoroCustomHint}
              </span>
            </div>
          </div>

          {/* Preset duration chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {POMODORO_PRESETS.map((preset) => {
              const isSelected = totalSeconds === preset * 60;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyMinutes(preset)}
                  className={`min-h-[34px] px-3 text-xs font-mono rounded-md border transition-colors tabular-nums ${
                    isSelected
                      ? 'bg-ink text-paper border-ink'
                      : 'bg-paper text-ink-secondary border-paper-rule hover:border-forest'
                  }`}
                >
                  {preset} {ps.minutesShort}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main playback controls */}
        <div className="flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => applyMinutes(Math.max(1, Math.round(totalSeconds / 60)))}
            aria-label={ps.pomodoroReset}
            className="w-11 h-11 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (remainingSeconds === 0) {
                setRemainingSeconds(totalSeconds);
                setFinished(false);
              }
              setRunning((prev) => !prev);
            }}
            className="min-h-[48px] px-8 inline-flex items-center justify-center gap-2 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors"
          >
            {running ? (
              <>
                <Pause className="w-4 h-4" aria-hidden="true" />
                <span>{ps.pomodoroPause}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>{ps.pomodoroStart}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setFinished(false);
              setTotalSeconds((prev) => Math.min(240 * 60, prev + 300));
              setRemainingSeconds((prev) => Math.min(240 * 60, prev + 300));
            }}
            className="min-h-[44px] px-3 text-xs font-mono rounded-md border border-paper-rule bg-paper text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors whitespace-nowrap"
          >
            {ps.pomodoroPlusFive}
          </button>
        </div>

        {/* Block completion & next in sequence */}
        <div className="pt-4 border-t border-paper-rule-soft flex flex-wrap items-center justify-between gap-2">
          {block ? (
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                void onCompleteBlock(block);
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-medium text-forest bg-forest-tint border border-forest/30 rounded-md hover:bg-forest hover:text-white transition-colors"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ps.pomodoroMarkDone}</span>
            </button>
          ) : (
            <span />
          )}

          {hasNextBlock ? (
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                onNextBlock();
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-medium text-ink bg-paper border border-paper-rule rounded-md hover:bg-paper-soft transition-colors"
            >
              <span>{ps.pomodoroNextBlock}</span>
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <span className="text-[11px] text-ink-muted">{ps.pomodoroQueueEmpty}</span>
          )}
        </div>
      </div>
    </div>
  );
}
