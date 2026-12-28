import { useState, useEffect } from 'react';
import {
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  TIME_OF_DAY_LABELS,
  type Habit,
  type HabitLog,
  type SuggestedHabitTemplate,
} from '../types';
import {
  addDays,
  formatEditorialDate,
  formatWeekRange,
  getDayNumber,
  getFullDayLabel,
  getShortDayLabel,
  getWeekDates,
  getWeekStartMonday,
} from '../utils/dates';
import {
  calculateCurrentStreak,
  calculateDailySummary,
  calculateLongestStreak,
  computeNextNumericValue,
  formatFrequencySummary,
  getHabitCompletionRatio,
  getLogForHabitDate,
  groupHabitsByTimeOfDay,
  isHabitCompleted,
  isHabitScheduledOnDate,
  STARTER_TEMPLATES,
} from '../utils/habits';
import { LIMITS } from '../utils/validation';

interface TodayViewProps {
  habits: Habit[];
  logsMap: Record<string, HabitLog>;
  selectedDate: string;
  todayKey: string;
  reflectionNote: string;
  reflectionSaving: boolean;
  reflectionSavedAt: string | null;
  onSelectDate: (dateKey: string) => void;
  onToggleBoolean: (habit: Habit, dateKey: string) => void;
  onAdjustNumeric: (habit: Habit, dateKey: string, nextValue: number, completed: boolean) => void;
  onOpenNew: () => void;
  onEditHabit: (habit: Habit) => void;
  onToggleArchive: (habit: Habit) => void;
  onDeleteHabit: (habit: Habit) => void;
  onSeedTemplates: (templates: SuggestedHabitTemplate[]) => Promise<void>;
  onSaveReflection: (note: string) => void;
}

type ListFilter = 'scheduled' | 'all' | 'archived';

function formatNumberTr(value: number): string {
  return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(value);
}

export function TodayView({
  habits,
  logsMap,
  selectedDate,
  todayKey,
  reflectionNote,
  reflectionSaving,
  reflectionSavedAt,
  onSelectDate,
  onToggleBoolean,
  onAdjustNumeric,
  onOpenNew,
  onEditHabit,
  onToggleArchive,
  onDeleteHabit,
  onSeedTemplates,
  onSaveReflection,
}: TodayViewProps) {
  const [filter, setFilter] = useState<ListFilter>('scheduled');
  const [seeding, setSeeding] = useState(false);
  const [draftNote, setDraftNote] = useState(reflectionNote);
  const [editingNumericHabitId, setEditingNumericHabitId] = useState<string | null>(null);
  const [numericDraft, setNumericDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setDraftNote(reflectionNote);
  }, [reflectionNote, selectedDate]);

  const weekStart = getWeekStartMonday(selectedDate);
  const weekDates = getWeekDates(weekStart);
  const activeHabits = habits.filter((h) => !h.archived);
  const archivedHabits = habits.filter((h) => h.archived);
  const dailySummary = calculateDailySummary(activeHabits, logsMap, selectedDate);

  const visibleHabits =
    filter === 'archived'
      ? archivedHabits
      : filter === 'all'
      ? activeHabits
      : activeHabits.filter((h) => isHabitScheduledOnDate(h, selectedDate));

  const grouped = groupHabitsByTimeOfDay(visibleHabits);

  const bestStreak = activeHabits.reduce((max, h) => {
    const s = calculateLongestStreak(h, logsMap, todayKey);
    return Math.max(max, s);
  }, 0);

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dailySummary.ratePercent / 100);

  async function handleSeed() {
    setSeeding(true);
    try {
      await onSeedTemplates(STARTER_TEMPLATES);
    } finally {
      setSeeding(false);
    }
  }

  function handleNumericCommit(habit: Habit) {
    const parsed = Number(numericDraft.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed >= 0) {
      const clean = Math.min(1000000, Math.round(parsed * 100) / 100);
      onAdjustNumeric(habit, selectedDate, clean, clean >= habit.targetValue);
    }
    setEditingNumericHabitId(null);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      {/* Editorial date masthead + primary toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">
            {getFullDayLabel(selectedDate)}
            {selectedDate === todayKey ? ' · Bugün' : ''}
          </p>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink">
              {formatEditorialDate(selectedDate)}
            </h1>
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                aria-label="Önceki gün"
                onClick={() => onSelectDate(addDays(selectedDate, -1))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Sonraki gün"
                onClick={() => onSelectDate(addDays(selectedDate, 1))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              {selectedDate !== todayKey ? (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayKey)}
                  className="ml-1 px-2.5 min-h-[36px] text-xs text-forest hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Bugüne dön
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenNew}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Yeni alışkanlık</span>
        </button>
      </div>

      {/* Horizontal 7-day planner strip */}
      <div
        role="group"
        aria-label="Haftanın günleri"
        className="grid grid-cols-7 gap-1.5 sm:gap-2 py-5 border-b border-paper-rule-soft"
      >
        {weekDates.map((d) => {
          const isSelected = d === selectedDate;
          const isToday = d === todayKey;
          const summary = calculateDailySummary(activeHabits, logsMap, d);
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDate(d)}
              aria-pressed={isSelected}
              className={`min-h-[60px] px-1 py-2 rounded-md border flex flex-col items-center justify-center gap-1 transition-colors ${
                isSelected
                  ? 'bg-ink text-white border-ink'
                  : isToday
                  ? 'bg-forest-tint text-forest border-forest/30 hover:border-forest'
                  : 'bg-paper-sheet text-ink border-paper-rule-soft hover:border-paper-rule'
              }`}
            >
              <span
                className={`text-[11px] ${
                  isSelected ? 'text-white/80' : 'text-ink-muted'
                }`}
              >
                {getShortDayLabel(d)}
              </span>
              <span className="font-mono text-sm font-medium tabular-nums">
                {getDayNumber(d)}
              </span>
              <span
                className={`w-6 h-[2px] rounded-full ${
                  isSelected ? 'bg-white/25' : 'bg-paper-rule-soft'
                } overflow-hidden`}
              >
                <span
                  className={`block h-full ${isSelected ? 'bg-white' : 'bg-forest'}`}
                  style={{ width: `${summary.ratePercent}%` }}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Main asymmetric journal spread: 68% ruled folio + 32% margin rail */}
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 pt-8">
        <section className="lg:col-span-8 min-w-0">
          {/* Interactive filter segmented control */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="inline-flex items-center gap-1 p-1 bg-paper-soft rounded-md border border-paper-rule-soft">
              {(
                [
                  { id: 'scheduled', label: 'Bugünün planı' },
                  { id: 'all', label: `Tümü (${activeHabits.length})` },
                  { id: 'archived', label: `Arşiv (${archivedHabits.length})` },
                ] as { id: ListFilter; label: string }[]
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[34px] px-3 py-1.5 text-xs rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-paper-sheet text-ink font-medium border border-paper-rule'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-mono text-ink-muted tabular-nums">
              {dailySummary.completedCount} / {dailySummary.scheduledCount} tamamlandı
            </span>
          </div>

          {habits.length === 0 ? (
            <div className="bg-paper-sheet border border-paper-rule p-6 md:p-8">
              <h2 className="font-display text-2xl font-medium text-ink mb-2">
                İlk sayfanız hazır
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-lg mb-6">
                Kendi alışkanlıklarınızı ekleyebilir ya da dengeli bir başlangıç için aşağıdaki
                5 temel öneriyi tek tıkla ajandanıza aktarabilirsiniz.
              </p>

              <ul className="divide-y divide-paper-rule-soft border-y border-paper-rule-soft mb-6">
                {STARTER_TEMPLATES.map((tpl) => (
                  <li key={tpl.title} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{tpl.title}</p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {CATEGORY_LABELS[tpl.category]} · {TIME_OF_DAY_LABELS[tpl.timeOfDay]} ·{' '}
                        {tpl.trackingType === 'numeric'
                          ? `${formatNumberTr(tpl.targetValue)} ${tpl.unit}`
                          : 'Onay kutusu'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover disabled:opacity-60 transition-colors"
                >
                  {seeding ? 'Ekleniyor…' : 'Önerileri ajandaya ekle'}
                </button>
                <button
                  type="button"
                  onClick={onOpenNew}
                  className="min-h-[44px] px-5 py-2.5 bg-paper text-ink text-sm rounded-md border border-paper-rule hover:bg-paper-soft transition-colors"
                >
                  Kendim oluşturacağım
                </button>
              </div>
            </div>
          ) : visibleHabits.length === 0 ? (
            <div className="border-t border-b border-paper-rule py-12 text-center">
              <p className="font-display text-xl text-ink mb-2">
                {filter === 'archived'
                  ? 'Arşivlenmiş alışkanlık bulunmuyor'
                  : 'Bu gün için planlı alışkanlık yok'}
              </p>
              <p className="text-sm text-ink-muted mb-5">
                {filter === 'archived'
                  ? 'Arşivlediğiniz alışkanlıklar geçmiş kayıtlarını koruyarak burada listelenir.'
                  : 'Diğer alışkanlıkları görmek için Tümü sekmesine geçebilir veya yeni bir kayıt ekleyebilirsiniz.'}
              </p>
              {filter === 'scheduled' ? (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="text-sm font-medium text-forest hover:underline underline-offset-4"
                >
                  Tüm alışkanlıkları göster
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-8">
              {grouped.map((group) => (
                <div key={group.slot}>
                  <h2 className="text-xs font-mono text-ink-muted pb-2 border-b border-paper-rule">
                    {TIME_OF_DAY_LABELS[group.slot]} · {group.items.length} kayıt
                  </h2>

                  <ul className="divide-y divide-paper-rule-soft">
                    {group.items.map((habit) => {
                      const log = getLogForHabitDate(logsMap, habit.id, selectedDate);
                      const completed = isHabitCompleted(habit, log);
                      const ratio = getHabitCompletionRatio(habit, log);
                      const currentVal = log?.value ?? 0;
                      const streak = calculateCurrentStreak(habit, logsMap, todayKey);
                      const scheduledToday = isHabitScheduledOnDate(habit, selectedDate);
                      const isEditingNum = editingNumericHabitId === habit.id;
                      const isConfirmingDelete = confirmDeleteId === habit.id;

                      return (
                        <li
                          key={habit.id}
                          className="group py-4 flex flex-col gap-2.5 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-4">
                            {/* Left: Check button + info */}
                            <div className="flex items-start gap-3.5 min-w-0 flex-1">
                              {habit.trackingType === 'boolean' && !habit.archived ? (
                                <button
                                  type="button"
                                  onClick={() => onToggleBoolean(habit, selectedDate)}
                                  aria-pressed={completed}
                                  aria-label={`${habit.title} — ${completed ? 'tamamlandı, geri al' : 'tamamlandı olarak işaretle'}`}
                                  className={`mt-0.5 w-11 h-11 shrink-0 rounded-md border flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                                    completed
                                      ? 'bg-forest border-forest text-white'
                                      : 'bg-paper-sheet border-paper-rule text-transparent hover:border-forest'
                                  }`}
                                >
                                  <Check className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
                                </button>
                              ) : (
                                <div
                                  aria-hidden="true"
                                  className={`mt-0.5 w-11 h-11 shrink-0 rounded-md border flex items-center justify-center font-mono text-xs tabular-nums ${
                                    habit.archived
                                      ? 'bg-paper-soft border-paper-rule text-ink-muted'
                                      : completed
                                      ? 'bg-forest border-forest text-white'
                                      : 'bg-lapis-tint border-lapis/25 text-lapis'
                                  }`}
                                >
                                  {Math.round(ratio * 100)}%
                                </div>
                              )}

                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-2 flex-wrap">
                                  <span
                                    className={`text-base font-medium leading-snug ${
                                      completed && !habit.archived
                                        ? 'line-through decoration-forest/45 text-ink-secondary'
                                        : 'text-ink'
                                    }`}
                                  >
                                    {habit.title}
                                  </span>
                                  {!habit.archived && !scheduledToday ? (
                                    <span className="text-xs text-ink-muted">
                                      (bugün planlı değil)
                                    </span>
                                  ) : null}
                                </div>
                                {habit.description ? (
                                  <p className="text-sm text-ink-secondary mt-0.5 leading-snug">
                                    {habit.description}
                                  </p>
                                ) : null}
                                <p className="text-xs text-ink-muted mt-1.5 flex items-center gap-1.5 flex-wrap">
                                  <span>{CATEGORY_LABELS[habit.category]}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{formatFrequencySummary(habit.frequencyDays)}</span>
                                  {!habit.archived && streak > 0 ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono text-forest tabular-nums">
                                        {streak} gün seri
                                      </span>
                                    </>
                                  ) : null}
                                </p>
                              </div>
                            </div>

                            {/* Right: Numeric controls or action icons */}
                            <div className="flex flex-col items-end gap-2 shrink-0">
                              {habit.trackingType === 'numeric' && !habit.archived ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    aria-label={`${habit.title} azalt`}
                                    disabled={currentVal <= 0}
                                    onClick={() => {
                                      const next = computeNextNumericValue(
                                        habit,
                                        currentVal,
                                        -habit.stepValue
                                      );
                                      onAdjustNumeric(habit, selectedDate, next.value, next.completed);
                                    }}
                                    className="w-10 h-10 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft disabled:opacity-35 transition-colors"
                                  >
                                    <Minus className="w-4 h-4" aria-hidden="true" />
                                  </button>

                                  {isEditingNum ? (
                                    <input
                                      type="number"
                                      min={0}
                                      step="any"
                                      autoFocus
                                      aria-label={`${habit.title} değeri`}
                                      value={numericDraft}
                                      onChange={(e) => setNumericDraft(e.target.value)}
                                      onBlur={() => handleNumericCommit(habit)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleNumericCommit(habit);
                                        if (e.key === 'Escape') setEditingNumericHabitId(null);
                                      }}
                                      className="w-20 h-10 px-2 text-center font-mono text-sm tabular-nums bg-paper border border-forest rounded-md focus:outline-none"
                                    />
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setNumericDraft(String(currentVal));
                                        setEditingNumericHabitId(habit.id);
                                      }}
                                      title="Değeri doğrudan gir"
                                      className="min-w-[78px] h-10 px-2 rounded-md text-center font-mono text-xs tabular-nums text-ink hover:bg-paper-soft transition-colors"
                                    >
                                      <span className="font-medium text-sm">
                                        {formatNumberTr(currentVal)}
                                      </span>
                                      <span className="text-ink-muted">
                                        {' '}
                                        / {formatNumberTr(habit.targetValue)}
                                        {habit.unit ? ` ${habit.unit}` : ''}
                                      </span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    aria-label={`${habit.title} artır`}
                                    onClick={() => {
                                      const next = computeNextNumericValue(
                                        habit,
                                        currentVal,
                                        habit.stepValue
                                      );
                                      onAdjustNumeric(habit, selectedDate, next.value, next.completed);
                                    }}
                                    className="w-10 h-10 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
                                  >
                                    <Plus className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                </div>
                              ) : null}

                              <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => onEditHabit(habit)}
                                  aria-label={`Düzenle: ${habit.title}`}
                                  className="w-8 h-8 inline-flex items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-paper-soft transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleArchive(habit)}
                                  aria-label={
                                    habit.archived
                                      ? `Geri yükle: ${habit.title}`
                                      : `Arşivle: ${habit.title}`
                                  }
                                  className="w-8 h-8 inline-flex items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-paper-soft transition-colors"
                                >
                                  {habit.archived ? (
                                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                                {isConfirmingDelete ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteId(null);
                                      onDeleteHabit(habit);
                                    }}
                                    className="px-2 h-8 text-xs font-medium text-white bg-rust rounded hover:opacity-90"
                                  >
                                    Sil
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(habit.id)}
                                    aria-label={`Sil: ${habit.title}`}
                                    className="w-8 h-8 inline-flex items-center justify-center rounded text-ink-muted hover:text-rust hover:bg-rust-tint transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Thin hairline progress bar for numeric habits */}
                          {habit.trackingType === 'numeric' && !habit.archived ? (
                            <div className="ml-[58px] h-[3px] bg-paper-rule-soft overflow-hidden">
                              <div
                                className={`h-full transition-all duration-200 ${
                                  completed ? 'bg-forest' : 'bg-lapis'
                                }`}
                                style={{ width: `${Math.round(ratio * 100)}%` }}
                              />
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right margin rail: Daily completion ring, stats & weekly reflection note */}
        <aside className="lg:col-span-4 space-y-8">
          <div className="bg-paper-sheet border border-paper-rule p-6">
            <p className="text-xs font-mono text-ink-muted mb-5">Günün özeti</p>

            <div className="flex items-center gap-5 pb-6 border-b border-paper-rule-soft">
              <div className="relative w-24 h-24 shrink-0">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#E9E3D8"
                    strokeWidth="6"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#1B4332"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-200"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-mono text-xl font-medium text-ink tabular-nums">
                    %{dailySummary.ratePercent}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium text-ink tabular-nums">
                  {dailySummary.completedCount} / {dailySummary.scheduledCount} tamamlandı
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {dailySummary.scheduledCount === 0
                    ? 'Planlı kayıt yok'
                    : dailySummary.ratePercent === 100
                    ? 'Bugünkü tüm alışkanlıklar tamam.'
                    : 'Sayısal hedeflerde kısmi ilerleme orana dahil edilir.'}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 pt-5">
              <div>
                <dt className="text-xs text-ink-muted">Aktif alışkanlık</dt>
                <dd className="font-mono text-2xl text-ink mt-1 tabular-nums">
                  {activeHabits.length}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">En uzun seri</dt>
                <dd className="font-mono text-2xl text-forest mt-1 tabular-nums">
                  {bestStreak}
                  <span className="text-xs font-sans text-ink-muted ml-1">gün</span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-paper-rule pt-6">
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <label htmlFor="weekly-reflection-note" className="font-display text-lg font-medium text-ink">
                Haftalık notlar
              </label>
              <span className="text-[11px] font-mono text-ink-muted">
                {reflectionSaving ? 'Kaydediliyor…' : reflectionSavedAt ? `Kaydedildi ${reflectionSavedAt}` : ''}
              </span>
            </div>
            <p className="text-xs text-ink-muted mb-3">{formatWeekRange(weekStart)}</p>
            <textarea
              id="weekly-reflection-note"
              rows={5}
              maxLength={LIMITS.REFLECTION_MAX}
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              onBlur={() => {
                if (draftNote !== reflectionNote) {
                  onSaveReflection(draftNote);
                }
              }}
              placeholder="Bu hafta neler iyi gitti, hangi günler zorladı? Notlarınız haftalık AI değerlendirmesinde dikkate alınır."
              className="w-full px-3.5 py-3 bg-paper-sheet border border-paper-rule rounded-md text-sm text-ink leading-relaxed placeholder:text-ink-muted/70 focus:outline-none focus:border-forest resize-y"
            />
            <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
              <span className="font-mono tabular-nums">
                {draftNote.length} / {LIMITS.REFLECTION_MAX}
              </span>
              {draftNote !== reflectionNote ? (
                <button
                  type="button"
                  onClick={() => onSaveReflection(draftNote)}
                  className="text-forest font-medium hover:underline underline-offset-2"
                >
                  Notu kaydet
                </button>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
