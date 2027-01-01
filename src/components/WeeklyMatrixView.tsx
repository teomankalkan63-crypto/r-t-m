import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { Habit, HabitLog, LanguageCode } from '../types';
import {
  addDays,
  formatDayMonth,
  formatWeekRange,
  getDayNumber,
  getShortDayLabel,
  getWeekDates,
} from '../utils/dates';
import {
  calculateCurrentStreak,
  calculateDailySummary,
  computeNextNumericValue,
  formatFrequencySummary,
  getHabitCompletionRatio,
  getLogForHabitDate,
  isEveryDay,
  isHabitCompleted,
  isHabitScheduledOnDate,
} from '../utils/habits';
import { LIMITS, parseNumericDraft } from '../utils/validation';

interface WeeklyMatrixViewProps {
  habits: Habit[];
  logsMap: Record<string, HabitLog>;
  weekStart: string;
  todayKey: string;
  language: LanguageCode;
  strings: TranslationStrings;
  onChangeWeek: (nextWeekStart: string) => void;
  onGoCurrentWeek: () => void;
  onToggleBoolean: (habit: Habit, dateKey: string) => void;
  onAdjustNumeric: (habit: Habit, dateKey: string, nextValue: number, completed: boolean) => void;
  onOpenNew: () => void;
}

export function WeeklyMatrixView({
  habits,
  logsMap,
  weekStart,
  todayKey,
  language,
  strings,
  onChangeWeek,
  onGoCurrentWeek,
  onToggleBoolean,
  onAdjustNumeric,
  onOpenNew,
}: WeeklyMatrixViewProps) {
  const [numericModal, setNumericModal] = useState<{ habit: Habit; dateKey: string } | null>(null);
  const [customValue, setCustomValue] = useState('');

  const activeHabits = habits.filter((h) => !h.archived && !h.inTrash);
  const weekDates = getWeekDates(weekStart);
  const dailySummaries = weekDates.map((d) => calculateDailySummary(activeHabits, logsMap, d));

  const totalScheduled = dailySummaries.reduce((sum, s) => sum + s.scheduledCount, 0);
  const totalRatio = dailySummaries.reduce((sum, s) => sum + s.ratioSum, 0);
  const weeklyAverage = totalScheduled > 0 ? Math.round((totalRatio / totalScheduled) * 100) : 0;

  function openNumericCell(habit: Habit, dateKey: string) {
    const existing = getLogForHabitDate(logsMap, habit.id, dateKey);
    const val = existing?.value ?? 0;
    setCustomValue(val === 0 ? '' : String(val));
    setNumericModal({ habit, dateKey });
  }

  function handleDraftChange(raw: string) {
    let cleaned = raw.replace(/[^\d.,]/g, '');
    if (/^0\d/.test(cleaned)) {
      cleaned = cleaned.replace(/^0+/, '') || '0';
    }
    setCustomValue(cleaned);
  }

  function applyCustomValue() {
    if (!numericModal) return;
    const parsed = customValue.trim() === '' ? 0 : parseNumericDraft(customValue);
    if (Number.isFinite(parsed) && parsed >= 0) {
      const clean = Math.min(LIMITS.VALUE_MAX, Math.round(parsed * 100) / 100);
      onAdjustNumeric(numericModal.habit, numericModal.dateKey, clean, clean >= numericModal.habit.targetValue);
    }
    setNumericModal(null);
  }

  const currentModalLog = numericModal
    ? getLogForHabitDate(logsMap, numericModal.habit.id, numericModal.dateKey)
    : undefined;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">{strings.matrixTitle}</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink">
              {formatWeekRange(weekStart, language)}
            </h1>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={strings.prevWeek}
                onClick={() => onChangeWeek(addDays(weekStart, -7))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={strings.nextWeek}
                onClick={() => onChangeWeek(addDays(weekStart, 7))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onGoCurrentWeek}
                className="ml-1 px-2.5 min-h-[36px] text-xs text-forest hover:underline underline-offset-4 whitespace-nowrap"
              >
                {strings.thisWeek}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-baseline gap-6">
          <div>
            <p className="text-xs text-ink-muted">{strings.weeklyRate}</p>
            <p className="font-mono text-2xl font-medium text-forest tabular-nums">
              %{weeklyAverage}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNew}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{strings.add}</span>
          </button>
        </div>
      </div>

      {activeHabits.length === 0 ? (
        <div className="py-16 text-center border-b border-paper-rule">
          <p className="font-display text-2xl text-ink mb-2">{strings.matrixEmptyTitle}</p>
          <p className="text-sm text-ink-muted mb-6">{strings.matrixEmptyDesc}</p>
          <button
            type="button"
            onClick={onOpenNew}
            className="min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors"
          >
            {strings.addFirstHabit}
          </button>
        </div>
      ) : (
        <div className="mt-6 bg-paper-sheet border border-paper-rule overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse">
            <thead>
              <tr className="border-b border-paper-rule bg-paper-soft/60">
                <th scope="col" className="text-left py-3.5 px-5 text-xs font-medium text-ink-secondary w-[260px]">
                  {strings.habitCol}
                </th>
                {weekDates.map((d) => {
                  const isToday = d === todayKey;
                  return (
                    <th
                      key={d}
                      scope="col"
                      className={`py-3 px-2 text-center font-normal w-[68px] ${
                        isToday ? 'text-forest font-semibold bg-forest-tint/70' : 'text-ink-muted'
                      }`}
                    >
                      <div className="text-[11px]">{getShortDayLabel(d, language)}</div>
                      <div className="font-mono text-sm tabular-nums mt-0.5">{getDayNumber(d)}</div>
                    </th>
                  );
                })}
                <th scope="col" className="py-3.5 px-4 text-right text-xs font-medium text-ink-secondary w-[84px]">
                  {strings.rateCol}
                </th>
                <th scope="col" className="py-3.5 px-4 text-right text-xs font-medium text-ink-secondary w-[72px]">
                  {strings.streakCol}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-paper-rule-soft">
              {activeHabits.map((habit) => {
                let rowScheduled = 0;
                let rowRatio = 0;
                for (const d of weekDates) {
                  if (!isHabitScheduledOnDate(habit, d)) continue;
                  rowScheduled += 1;
                  rowRatio += getHabitCompletionRatio(habit, getLogForHabitDate(logsMap, habit.id, d));
                }
                const rowPercent = rowScheduled > 0 ? Math.round((rowRatio / rowScheduled) * 100) : 0;
                const streak = calculateCurrentStreak(habit, logsMap, todayKey);

                return (
                  <tr key={habit.id} className="hover:bg-paper/60 transition-colors">
                    <th scope="row" className="text-left py-3.5 px-5 font-normal">
                      <p className="text-sm font-medium text-ink truncate max-w-[230px]">
                        {habit.title}
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {isEveryDay(habit.frequencyDays)
                          ? strings.everyDay
                          : formatFrequencySummary(habit.frequencyDays)}
                        {habit.trackingType === 'numeric'
                          ? ` · ${habit.targetValue} ${habit.unit}`
                          : ''}
                      </p>
                    </th>

                    {weekDates.map((d) => {
                      const scheduled = isHabitScheduledOnDate(habit, d);
                      const log = getLogForHabitDate(logsMap, habit.id, d);
                      const done = isHabitCompleted(habit, log);
                      const ratio = getHabitCompletionRatio(habit, log);
                      const isToday = d === todayKey;

                      return (
                        <td
                          key={d}
                          className={`py-2 px-1.5 text-center ${
                            isToday ? 'bg-forest-tint/40' : ''
                          }`}
                        >
                          {!scheduled ? (
                            <span
                              aria-label="-"
                              className="inline-block w-2 h-[1px] bg-paper-rule align-middle"
                            />
                          ) : habit.trackingType === 'boolean' ? (
                            <button
                              type="button"
                              onClick={() => onToggleBoolean(habit, d)}
                              aria-pressed={done}
                              aria-label={`${habit.title} — ${formatDayMonth(d, language)}`}
                              className={`w-10 h-10 mx-auto rounded-md border inline-flex items-center justify-center transition-colors ${
                                done
                                  ? 'bg-forest border-forest text-white'
                                  : 'bg-paper-sheet border-paper-rule text-transparent hover:border-forest'
                              }`}
                            >
                              <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openNumericCell(habit, d)}
                              aria-label={`${habit.title} — ${formatDayMonth(d, language)}: ${
                                log?.value ?? 0
                              } / ${habit.targetValue} ${habit.unit}`}
                              className={`relative w-10 h-10 mx-auto rounded-md border overflow-hidden inline-flex items-center justify-center font-mono text-[11px] tabular-nums transition-colors ${
                                done
                                  ? 'bg-forest border-forest text-white'
                                  : ratio > 0
                                  ? 'bg-lapis-tint border-lapis/30 text-lapis'
                                  : 'bg-paper-sheet border-paper-rule text-ink-muted hover:border-lapis'
                              }`}
                            >
                              {!done && ratio > 0 ? (
                                <span
                                  aria-hidden="true"
                                  className="absolute bottom-0 left-0 right-0 bg-lapis/15"
                                  style={{ height: `${Math.round(ratio * 100)}%` }}
                                />
                              ) : null}
                              <span className="relative z-10">
                                {done ? '✓' : ratio > 0 ? `${Math.round(ratio * 100)}` : '·'}
                              </span>
                            </button>
                          )}
                        </td>
                      );
                    })}

                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-ink">
                      %{rowPercent}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-forest">
                      {streak > 0 ? `${streak}` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot>
              <tr className="border-t border-paper-rule bg-paper-soft/50">
                <th scope="row" className="py-3 px-5 text-left text-xs font-medium text-ink-secondary">
                  {strings.dailyConsistency}
                </th>
                {dailySummaries.map((s) => (
                  <td
                    key={s.date}
                    className={`py-3 px-1.5 text-center font-mono text-xs tabular-nums ${
                      s.date === todayKey ? 'text-forest font-semibold bg-forest-tint/50' : 'text-ink-secondary'
                    }`}
                  >
                    %{s.ratePercent}
                  </td>
                ))}
                <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-forest tabular-nums">
                  %{weeklyAverage}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Compact inline modal for editing a numeric matrix cell */}
      {numericModal ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="matrix-numeric-title"
          onClick={() => setNumericModal(null)}
        >
          <div
            className="w-full max-w-sm bg-paper-sheet border border-paper-rule rounded-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-mono text-ink-muted">
                  {formatDayMonth(numericModal.dateKey, language)}
                </p>
                <h2 id="matrix-numeric-title" className="font-display text-lg font-medium text-ink mt-0.5">
                  {numericModal.habit.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label={strings.close}
                onClick={() => setNumericModal(null)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-paper-soft"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 my-5">
              <button
                type="button"
                aria-label="-"
                onClick={() => {
                  const cur = currentModalLog?.value ?? 0;
                  const next = computeNextNumericValue(
                    numericModal.habit,
                    cur,
                    -numericModal.habit.stepValue
                  );
                  setCustomValue(String(next.value));
                  onAdjustNumeric(numericModal.habit, numericModal.dateKey, next.value, next.completed);
                }}
                className="w-11 h-11 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper hover:bg-paper-soft"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>

              <input
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={customValue}
                onChange={(e) => handleDraftChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyCustomValue();
                }}
                aria-label={strings.dailyTarget}
                className="w-28 h-11 px-3 text-center font-mono text-base tabular-nums bg-paper border border-paper-rule rounded-md focus:outline-none focus:border-forest"
              />

              <button
                type="button"
                aria-label="+"
                onClick={() => {
                  const cur = currentModalLog?.value ?? 0;
                  const next = computeNextNumericValue(
                    numericModal.habit,
                    cur,
                    numericModal.habit.stepValue
                  );
                  setCustomValue(String(next.value));
                  onAdjustNumeric(numericModal.habit, numericModal.dateKey, next.value, next.completed);
                }}
                className="w-11 h-11 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper hover:bg-paper-soft"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-center text-xs text-ink-muted font-mono mb-5 tabular-nums">
              {strings.targetLabel}: {numericModal.habit.targetValue} {numericModal.habit.unit}
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setNumericModal(null)}
                className="min-h-[40px] px-4 py-2 text-sm text-ink-secondary border border-paper-rule rounded-md hover:bg-paper-soft"
              >
                {strings.close}
              </button>
              <button
                type="button"
                onClick={applyCustomValue}
                className="min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-forest rounded-md hover:bg-forest-hover"
              >
                {strings.save}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
