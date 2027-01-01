import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Home, Plus, Trash2, Unlink, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { Goal, GoalPeriod, GoalStage, Habit, HabitLog, LanguageCode } from '../types';
import { formatEditorialDate } from '../utils/dates';
import {
  computeInfinityPoints,
  getGoalSlotIndexForDate,
  getGoalStats,
  GOAL_SLOT_COUNT,
  nextGoalStage,
  percentToGoalStage,
} from '../utils/goals';
import {
  computeNextNumericValue,
  getHabitCompletionRatio,
  getLogForHabitDate,
  isHabitCompleted,
} from '../utils/habits';
import { LIMITS, VALID_GOAL_PERIODS } from '../utils/validation';
import { SunMoonGlyph } from './SunMoonGlyph';

interface GoalsViewProps {
  goals: Goal[];
  habits: Habit[];
  logsMap: Record<string, HabitLog>;
  todayKey: string;
  selectedDate: string;
  language: LanguageCode;
  strings: TranslationStrings;
  onCreateGoal: (input: {
    title: string;
    why: string;
    period: GoalPeriod;
    createdDate: string;
    habitIds?: string[];
    showOnHome?: boolean;
  }) => Promise<string>;
  onUpdateGoalMeta: (goalId: string, updates: { habitIds?: string[]; showOnHome?: boolean }) => Promise<void>;
  onUpdateGoalCells: (goal: Goal, nextCells: Record<string, GoalStage>) => Promise<void>;
  onDeleteGoal: (goalId: string, deleteLinkedHabits?: boolean) => Promise<void>;
  onDeleteHabit: (habit: Habit) => void;
  onToggleBoolean: (habit: Habit, dateKey: string) => void;
  onAdjustNumeric: (habit: Habit, dateKey: string, nextValue: number, completed: boolean) => void;
  onOpenNewHabitForGoal: (goalId: string) => void;
}

export function GoalsView({
  goals,
  habits,
  logsMap,
  todayKey,
  selectedDate,
  language,
  strings,
  onCreateGoal,
  onUpdateGoalMeta,
  onUpdateGoalCells,
  onDeleteGoal,
  onDeleteHabit,
  onToggleBoolean,
  onAdjustNumeric,
  onOpenNewHabitForGoal,
}: GoalsViewProps) {
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [linkPickerOpen, setLinkPickerOpen] = useState(false);
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [why, setWhy] = useState('');
  const [period, setPeriod] = useState<GoalPeriod>('weekly');
  const [showOnHomeDraft, setShowOnHomeDraft] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived && !h.inTrash),
    [habits]
  );

  useEffect(() => {
    if (goals.length === 0) {
      setSelectedGoalId(null);
    } else if (!selectedGoalId || !goals.some((g) => g.id === selectedGoalId)) {
      setSelectedGoalId(goals[0].id);
    }
  }, [goals, selectedGoalId]);

  const activeGoal = goals.find((g) => g.id === selectedGoalId) ?? null;

  const slotCount = activeGoal ? GOAL_SLOT_COUNT[activeGoal.period] : 7;
  const stats = activeGoal ? getGoalStats(activeGoal) : null;

  const linkedHabits = useMemo(() => {
    if (!activeGoal) return [];
    return (activeGoal.habitIds ?? [])
      .map((id) => activeHabits.find((h) => h.id === id))
      .filter((h): h is Habit => Boolean(h));
  }, [activeGoal, activeHabits]);

  const todaySlotIdx = activeGoal ? getGoalSlotIndexForDate(activeGoal, selectedDate) : 0;

  const linkedCompletionPercent = useMemo(() => {
    if (linkedHabits.length === 0) return 0;
    const sum = linkedHabits.reduce(
      (acc, h) => acc + getHabitCompletionRatio(h, getLogForHabitDate(logsMap, h.id, selectedDate)),
      0
    );
    return Math.round((sum / linkedHabits.length) * 100);
  }, [linkedHabits, logsMap, selectedDate]);

  const viewWidth = activeGoal?.period === 'yearly' ? 920 : 800;
  const viewHeight = activeGoal?.period === 'yearly' ? 390 : 340;
  const padX = activeGoal?.period === 'weekly' ? 120 : 74;
  const padY = activeGoal?.period === 'weekly' ? 84 : 62;

  const infinityPoints = useMemo(() => {
    if (!activeGoal) return [];
    return computeInfinityPoints(slotCount, viewWidth, viewHeight, padX, padY);
  }, [activeGoal, slotCount, viewWidth, viewHeight, padX, padY]);

  const guidePath = useMemo(() => {
    const guidePts = computeInfinityPoints(96, viewWidth, viewHeight, padX, padY);
    if (guidePts.length === 0) return '';
    return guidePts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
  }, [viewWidth, viewHeight, padX, padY]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError(strings.goalTitleLabel);
      return;
    }
    if (!why.trim()) {
      setFormError(strings.whyPlaceholder);
      return;
    }
    setSaving(true);
    try {
      const id = await onCreateGoal({
        title: title.trim(),
        why: why.trim(),
        period,
        createdDate: todayKey,
        habitIds: [],
        showOnHome: showOnHomeDraft,
      });
      setSelectedGoalId(id);
      setTitle('');
      setWhy('');
      setPeriod('weekly');
      setShowOnHomeDraft(false);
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : strings.save);
    } finally {
      setSaving(false);
    }
  }

  function handleCycleCell(index: number) {
    if (!activeGoal) return;
    const current = (activeGoal.cells?.[String(index)] ?? 0) as GoalStage;
    const next = nextGoalStage(current);
    const updatedCells: Record<string, GoalStage> = { ...(activeGoal.cells ?? {}) };
    if (next === 0) {
      delete updatedCells[String(index)];
    } else {
      updatedCells[String(index)] = next;
    }
    void onUpdateGoalCells(activeGoal, updatedCells);
  }

  function handleToggleLinkedHabitId(habitId: string) {
    if (!activeGoal) return;
    const current = activeGoal.habitIds ?? [];
    const next = current.includes(habitId)
      ? current.filter((id) => id !== habitId)
      : [...current, habitId];
    void onUpdateGoalMeta(activeGoal.id, { habitIds: next });
  }

  const nodeSize = activeGoal?.period === 'weekly' ? 54 : activeGoal?.period === 'monthly' ? 38 : 28;
  const glyphSize = activeGoal?.period === 'weekly' ? 38 : activeGoal?.period === 'monthly' ? 28 : 21;

  const deleteDialogLinkedCount = confirmDeleteGoal
    ? (confirmDeleteGoal.habitIds ?? []).filter((id) => activeHabits.some((h) => h.id === id)).length
    : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">{strings.goalsSubtitle}</p>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink">
            {strings.goalsTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{strings.newGoal}</span>
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="mt-8 bg-paper-sheet border border-paper-rule p-8 md:p-12 max-w-2xl">
          <p className="font-display text-2xl text-ink mb-3">{strings.goalEmptyTitle}</p>
          <p className="text-sm text-ink-secondary leading-relaxed mb-6">
            {strings.goalEmptyDesc}
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors"
          >
            {strings.newGoal}
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 pt-8">
          {/* Active goal infinity folio */}
          <div className="lg:col-span-9 min-w-0 space-y-6">
            {activeGoal && stats ? (
              <div className="bg-paper-sheet border border-paper-rule p-6 md:p-9">
                {/* "Neden?" sits prominently at the very top */}
                <div className="pb-6 border-b border-paper-rule">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-amber-600 mb-2">
                        {strings.whyLabel}
                      </p>
                      <blockquote className="font-display italic text-xl md:text-2xl text-ink leading-snug max-w-2xl">
                        “{activeGoal.why}”
                      </blockquote>
                      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-mono text-ink-muted">
                        <span className="font-sans font-medium text-sm text-ink">{activeGoal.title}</span>
                        <span aria-hidden="true">·</span>
                        <span>{strings.goalPeriods[activeGoal.period]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatEditorialDate(activeGoal.createdDate, language)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateGoalMeta(activeGoal.id, {
                            showOnHome: !activeGoal.showOnHome,
                          })
                        }
                        aria-pressed={Boolean(activeGoal.showOnHome)}
                        className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                          activeGoal.showOnHome
                            ? 'bg-forest text-white border-forest'
                            : 'bg-paper text-ink-secondary border-paper-rule hover:border-forest hover:text-ink'
                        }`}
                      >
                        <Home className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{activeGoal.showOnHome ? strings.pinnedOnHome : strings.pinToHome}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGoal(activeGoal)}
                        aria-label={`${strings.delete}: ${activeGoal.title}`}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-rust hover:bg-rust-tint shrink-0 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress summary ribbon */}
                <dl className="grid grid-cols-3 gap-4 py-5 border-b border-paper-rule-soft">
                  <div>
                    <dt className="text-xs text-ink-muted">{strings.completionLabel}</dt>
                    <dd className="font-mono text-2xl text-amber-600 mt-0.5 tabular-nums">
                      %{stats.averagePercent}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-muted">{strings.fullSunLabel}</dt>
                    <dd className="font-mono text-2xl text-forest mt-0.5 tabular-nums">
                      {stats.fullSunCount}
                      <span className="text-xs text-ink-muted ml-1">/ {stats.totalSlots}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-muted">{strings.restDayLabel}</dt>
                    <dd className="font-mono text-2xl text-ink-secondary mt-0.5 tabular-nums">
                      {stats.restSlots}
                    </dd>
                  </div>
                </dl>

                {/* Linked Habits section inside Goal */}
                <div className="py-5 border-b border-paper-rule-soft space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xs font-mono text-ink-muted">
                      {strings.linkedHabitsLabel}{' '}
                      {linkedHabits.length > 0
                        ? `(${linkedHabits.length} · ${strings.navToday} %${linkedCompletionPercent})`
                        : `(${strings.optional})`}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLinkPickerOpen((prev) => !prev)}
                        className="text-xs text-ink-secondary hover:text-ink underline-offset-2 hover:underline"
                      >
                        {linkPickerOpen ? strings.hidePicker : strings.pickExistingHabit}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenNewHabitForGoal(activeGoal.id)}
                        className="inline-flex items-center gap-1 min-h-[32px] px-2.5 text-xs font-medium text-forest bg-forest-tint border border-forest/25 rounded-md hover:bg-forest hover:text-white transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{strings.addHabitToGoal}</span>
                      </button>
                    </div>
                  </div>

                  {linkPickerOpen ? (
                    <div className="p-3 bg-paper rounded-md border border-paper-rule-soft">
                      {activeHabits.length === 0 ? (
                        <p className="text-xs text-ink-muted">{strings.noActiveHabitsHint}</p>
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-2">
                          {activeHabits.map((h) => {
                            const checked = (activeGoal.habitIds ?? []).includes(h.id);
                            return (
                              <label
                                key={h.id}
                                className="flex items-center gap-2 text-xs text-ink cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => handleToggleLinkedHabitId(h.id)}
                                  className="accent-forest w-4 h-4 shrink-0"
                                />
                                <span className="truncate">{h.title}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : null}

                  {linkedHabits.length > 0 ? (
                    <ul className="divide-y divide-paper-rule-soft bg-paper rounded-md border border-paper-rule-soft px-3.5">
                      {linkedHabits.map((h) => {
                        const hLog = getLogForHabitDate(logsMap, h.id, selectedDate);
                        const hDone = isHabitCompleted(h, hLog);
                        const hRatio = Math.round(getHabitCompletionRatio(h, hLog) * 100);
                        return (
                          <li key={h.id} className="py-2.5 flex items-center justify-between gap-2">
                            {h.trackingType === 'boolean' ? (
                              <button
                                type="button"
                                onClick={() => onToggleBoolean(h, selectedDate)}
                                className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                              >
                                <span
                                  className={`w-6 h-6 rounded border shrink-0 flex items-center justify-center transition-colors ${
                                    hDone
                                      ? 'bg-forest border-forest text-white'
                                      : 'bg-paper-sheet border-paper-rule text-transparent hover:border-forest'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                                </span>
                                <span className={`text-sm truncate ${hDone ? 'line-through text-ink-muted' : 'text-ink'}`}>
                                  {h.title}
                                </span>
                              </button>
                            ) : (
                              <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
                                <span className="text-sm text-ink truncate">{h.title}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = computeNextNumericValue(h, hLog?.value ?? 0, h.stepValue);
                                    onAdjustNumeric(h, selectedDate, next.value, next.completed);
                                  }}
                                  className="px-2.5 py-1 rounded border border-paper-rule bg-paper-sheet font-mono text-xs tabular-nums text-ink hover:border-forest shrink-0"
                                >
                                  +{h.stepValue} {h.unit} ({hRatio}%)
                                </button>
                              </div>
                            )}

                            {/* Unlink or Delete linked habit right inside the goal */}
                            <div className="flex items-center gap-1 shrink-0 pl-1">
                              <button
                                type="button"
                                title={strings.unlinkHabit}
                                aria-label={`${strings.unlinkHabit}: ${h.title}`}
                                onClick={() => handleToggleLinkedHabitId(h.id)}
                                className="w-7 h-7 inline-flex items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-paper-soft transition-colors"
                              >
                                <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                title={strings.delete}
                                aria-label={`${strings.delete}: ${h.title}`}
                                onClick={() => {
                                  handleToggleLinkedHabitId(h.id);
                                  onDeleteHabit(h);
                                }}
                                className="w-7 h-7 inline-flex items-center justify-center rounded text-ink-muted hover:text-rust hover:bg-rust-tint transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-xs text-ink-muted">{strings.freeModeHint}</p>
                  )}
                </div>

                {/* Infinity (∞) SVG Tracker Canvas */}
                <div className="pt-6 overflow-x-auto">
                  <div className="relative mx-auto" style={{ minWidth: activeGoal.period === 'yearly' ? 680 : 520, maxWidth: viewWidth }}>
                    <svg
                      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
                      className="w-full h-auto block"
                      role="group"
                      aria-label={`${activeGoal.title} — ${strings.goalPeriods[activeGoal.period]}`}
                    >
                      <path
                        d={guidePath}
                        fill="none"
                        stroke="var(--color-paper-rule)"
                        strokeWidth="2"
                        strokeDasharray="4 6"
                      />
                    </svg>

                    {infinityPoints.map((pt, idx) => {
                      const rawStage = (activeGoal.cells?.[String(idx)] ?? 0) as GoalStage;
                      const stage =
                        linkedHabits.length > 0 && idx === todaySlotIdx
                          ? percentToGoalStage(linkedCompletionPercent)
                          : rawStage;
                      const unitLabel =
                        activeGoal.period === 'yearly'
                          ? `${idx + 1}. ${strings.weekSuffix}`
                          : `${idx + 1}. ${strings.daySuffix}`;
                      const isTodaySlot = idx === todaySlotIdx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleCycleCell(idx)}
                          title={`${unitLabel}: ${strings.goalStages[stage]}`}
                          aria-label={`${unitLabel}: ${strings.goalStages[stage]}`}
                          style={{
                            left: `${(pt.x / viewWidth) * 100}%`,
                            top: `${(pt.y / viewHeight) * 100}%`,
                            width: nodeSize,
                            height: nodeSize,
                            transform: 'translate(-50%, -50%)',
                          }}
                          className={`absolute rounded-full flex items-center justify-center border transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                            isTodaySlot ? 'ring-2 ring-forest/45 ring-offset-1 ring-offset-paper-sheet' : ''
                          } ${
                            stage === 100
                              ? 'bg-amber-500/20 border-amber-500'
                              : stage > 0
                              ? 'bg-amber-500/10 border-amber-500/50'
                              : 'bg-paper border-paper-rule hover:border-ink-muted'
                          }`}
                        >
                          <SunMoonGlyph stage={stage} size={glyphSize} />
                          {activeGoal.period === 'weekly' ? (
                            <span className="absolute -bottom-5 text-[10px] font-mono text-ink-muted tabular-nums">
                              {idx + 1}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stage legend */}
                <div className="mt-8 pt-5 border-t border-paper-rule-soft flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-ink-secondary">
                  {([0, 25, 50, 75, 100] as GoalStage[]).map((st) => (
                    <span key={st} className="inline-flex items-center gap-1.5">
                      <SunMoonGlyph stage={st} size={18} />
                      <span>{strings.goalStages[st]}</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Goal list rail */}
          <aside className="lg:col-span-3 border-t border-paper-rule pt-5">
            <h2 className="text-xs font-mono text-ink-muted mb-4">
              {strings.goalsTitle} · {goals.length}
            </h2>
            <ul className="divide-y divide-paper-rule-soft">
              {goals.map((g) => {
                const gs = getGoalStats(g);
                const selected = g.id === selectedGoalId;
                return (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedGoalId(g.id)}
                      className={`w-full text-left py-3 px-2 -mx-2 rounded-md transition-colors ${
                        selected ? 'bg-paper-soft text-ink' : 'hover:bg-paper-soft/60 text-ink-secondary'
                      }`}
                    >
                      <p className="text-sm font-medium text-ink truncate">
                        {g.title}
                        {g.showOnHome ? (
                          <span className="ml-1.5 text-[10px] font-mono text-forest">•</span>
                        ) : null}
                      </p>
                      <p className="text-[11px] font-mono text-ink-muted mt-0.5 tabular-nums">
                        {strings.goalPeriods[g.period]} · %{gs.averagePercent}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      )}

      {/* Confirm Delete Goal Modal (handles linked habits cleanly!) */}
      {confirmDeleteGoal ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDeleteGoal(null)}
        >
          <div
            className="w-full max-w-md bg-paper-sheet border border-paper-rule rounded-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-xl font-medium text-ink">
              {strings.confirmDeleteTitle}
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              <strong className="text-ink font-medium">{confirmDeleteGoal.title}</strong>
              {deleteDialogLinkedCount > 0 ? ` — ${strings.deleteGoalConfirmWithHabits} (${deleteDialogLinkedCount})` : ''}
            </p>
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteGoal(null)}
                className="min-h-[40px] px-4 text-sm text-ink-secondary border border-paper-rule bg-paper rounded-md hover:bg-paper-soft"
              >
                {strings.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteGoal.id;
                  setConfirmDeleteGoal(null);
                  await onDeleteGoal(id, false);
                }}
                className="min-h-[40px] px-4 text-sm font-medium text-ink border border-paper-rule bg-paper rounded-md hover:bg-paper-soft"
              >
                {deleteDialogLinkedCount > 0 ? strings.deleteGoalOnly : strings.delete}
              </button>
              {deleteDialogLinkedCount > 0 ? (
                <button
                  type="button"
                  onClick={async () => {
                    const id = confirmDeleteGoal.id;
                    setConfirmDeleteGoal(null);
                    await onDeleteGoal(id, true);
                  }}
                  className="min-h-[40px] px-4 text-sm font-medium text-white bg-rust rounded-md hover:opacity-90"
                >
                  {strings.deleteGoalAndHabits}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Create Goal Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-paper-sheet border border-paper-rule rounded-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="goal-modal-title" className="font-display text-xl font-medium text-ink">
                {strings.newGoal}
              </h2>
              <button
                type="button"
                aria-label={strings.close}
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-paper-soft"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="goal-title" className="block text-sm font-medium text-ink mb-1.5">
                  {strings.goalTitleLabel}
                </label>
                <input
                  id="goal-title"
                  type="text"
                  maxLength={LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={strings.goalTitlePlaceholder}
                  className="w-full min-h-[44px] px-3.5 bg-paper border border-paper-rule rounded-md text-sm text-ink focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label htmlFor="goal-why" className="block text-sm font-medium text-ink mb-1.5">
                  {strings.whyLabel}
                </label>
                <input
                  id="goal-why"
                  type="text"
                  maxLength={LIMITS.GOAL_WHY_MAX}
                  value={why}
                  onChange={(e) => setWhy(e.target.value)}
                  placeholder={strings.whyPlaceholder}
                  className="w-full min-h-[44px] px-3.5 bg-paper border border-paper-rule rounded-md text-sm text-ink focus:outline-none focus:border-forest"
                />
              </div>

              <fieldset>
                <legend className="block text-sm font-medium text-ink mb-2">
                  {strings.periodAndLayout}
                </legend>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-paper-soft border border-paper-rule-soft rounded-md">
                  {VALID_GOAL_PERIODS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p)}
                      className={`min-h-[40px] px-2 text-xs rounded transition-colors ${
                        period === p
                          ? 'bg-paper-sheet text-ink font-medium border border-paper-rule'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {strings.goalPeriods[p]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-md border border-paper-rule bg-paper cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOnHomeDraft}
                  onChange={(e) => setShowOnHomeDraft(e.target.checked)}
                  className="accent-forest w-4 h-4 shrink-0"
                />
                <span className="text-sm text-ink">{strings.pinToHomeCheckbox}</span>
              </label>

              {formError ? (
                <p role="alert" className="text-xs text-rust bg-rust-tint border border-rust/20 px-3 py-2 rounded-md">
                  {formError}
                </p>
              ) : null}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 text-sm text-ink-secondary border border-paper-rule bg-paper rounded-md"
                >
                  {strings.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 text-sm font-medium text-white bg-forest rounded-md hover:bg-forest-hover disabled:opacity-60"
                >
                  {saving ? strings.saving : strings.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
