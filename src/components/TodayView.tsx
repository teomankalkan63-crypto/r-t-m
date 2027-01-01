import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  ListPlus,
  Minus,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type {
  Goal,
  GoalStage,
  Habit,
  HabitLog,
  HabitSubtask,
  SuggestedHabitTemplate,
  UserSettings,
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
  getGoalSlotIndexForDate,
  nextGoalStage,
  percentToGoalStage,
} from '../utils/goals';
import {
  calculateCurrentStreak,
  calculateDailySummary,
  calculateLongestStreak,
  computeNextNumericValue,
  formatFrequencySummary,
  getHabitCompletionRatio,
  getLogForHabitDate,
  groupHabitsByTimeOfDay,
  isEveryDay,
  isHabitCompleted,
  isHabitScheduledOnDate,
  STARTER_TEMPLATES,
} from '../utils/habits';
import { fetchSongPreview, getSongSearchUrl, pickSongForDate, type SongPreview } from '../utils/music';
import { getIntlLocale } from '../utils/dates';
import { getCelebrationStrings } from '../utils/celebrationI18n';
import { getPlannerStrings } from '../utils/plannerI18n';
import { formatReminderTime, LIMITS, parseNumericDraft } from '../utils/validation';
import { SunMoonGlyph } from './SunMoonGlyph';

interface TodayViewProps {
  habits: Habit[];
  logsMap: Record<string, HabitLog>;
  goals: Goal[];
  selectedDate: string;
  todayKey: string;
  reflectionNote: string;
  reflectionSaving: boolean;
  reflectionSavedAt: string | null;
  settings: UserSettings;
  strings: TranslationStrings;
  onSelectDate: (dateKey: string) => void;
  onToggleBoolean: (habit: Habit, dateKey: string) => void;
  onAdjustNumeric: (habit: Habit, dateKey: string, nextValue: number, completed: boolean) => void;
  onUpdateGoalCells: (goal: Goal, nextCells: Record<string, GoalStage>) => Promise<void>;
  onUpdateGoalMeta: (goalId: string, updates: { habitIds?: string[]; showOnHome?: boolean }) => Promise<void>;
  onOpenNew: () => void;
  onEditHabit: (habit: Habit) => void;
  onToggleArchive: (habit: Habit) => void;
  onTrashHabit: (habit: Habit) => void;
  onRestoreFromTrash: (habit: Habit) => void;
  onDeletePermanent: (habit: Habit) => void;
  onUpdateSubtasks: (habit: Habit, subtasks: HabitSubtask[]) => Promise<void>;
  onSeedTemplates: (templates: SuggestedHabitTemplate[]) => Promise<void>;
  onSaveReflection: (note: string) => void;
}

export type TodayListFilter = 'scheduled' | 'all' | 'archived' | 'trash';

function formatNumberLocale(value: number, lang: UserSettings['language']): string {
  return new Intl.NumberFormat(getIntlLocale(lang), { maximumFractionDigits: 2 }).format(value);
}

export function TodayView({
  habits,
  logsMap,
  goals,
  selectedDate,
  todayKey,
  reflectionNote,
  reflectionSaving,
  reflectionSavedAt,
  settings,
  strings,
  onSelectDate,
  onToggleBoolean,
  onAdjustNumeric,
  onUpdateGoalCells,
  onUpdateGoalMeta,
  onOpenNew,
  onEditHabit,
  onToggleArchive,
  onTrashHabit,
  onRestoreFromTrash,
  onDeletePermanent,
  onUpdateSubtasks,
  onSeedTemplates,
  onSaveReflection,
}: TodayViewProps) {
  const ps = getPlannerStrings(settings.language);
  const cs = getCelebrationStrings(settings.language);
  const [filter, setFilter] = useState<TodayListFilter>('scheduled');
  const [seeding, setSeeding] = useState(false);
  const [draftNote, setDraftNote] = useState(reflectionNote);
  const [editingNumericHabitId, setEditingNumericHabitId] = useState<string | null>(null);
  const [numericDraft, setNumericDraft] = useState('');
  const [deleteDialogHabit, setDeleteDialogHabit] = useState<{ habit: Habit; permanent: boolean } | null>(null);
  const [actionMenuHabit, setActionMenuHabit] = useState<Habit | null>(null);
  const [subtopicInputHabitId, setSubtopicInputHabitId] = useState<string | null>(null);
  const [subtopicDraft, setSubtopicDraft] = useState('');
  const [songOffset, setSongOffset] = useState(0);
  const [editingDate, setEditingDate] = useState(false);
  const [dateDraft, setDateDraft] = useState('');
  const stripScrollRef = useRef<HTMLDivElement | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);

  function clearLongPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  }

  function startLongPress(habit: Habit, clientX: number, clientY: number) {
    clearLongPress();
    longPressStartRef.current = { x: clientX, y: clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      if (typeof window !== 'undefined') {
        window.getSelection()?.removeAllRanges();
      }
      setActionMenuHabit(habit);
      longPressTimerRef.current = null;
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(25);
        } catch {
          // Ignore haptics errors
        }
      }
    }, 450);
  }

  function moveLongPress(clientX: number, clientY: number) {
    const start = longPressStartRef.current;
    if (!start) return;
    if (Math.hypot(clientX - start.x, clientY - start.y) > 10) {
      clearLongPress();
    }
  }

  async function handleAddSubtask(habit: Habit) {
    const title = subtopicDraft.trim();
    if (!title) return;
    const current = habit.subtasks ?? [];
    if (current.length >= LIMITS.SUBTASK_MAX) return;
    const next: HabitSubtask[] = [
      ...current,
      {
        id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: title.slice(0, LIMITS.SUBTASK_TITLE_MAX),
        completed: false,
      },
    ];
    setSubtopicDraft('');
    setSubtopicInputHabitId(null);
    await onUpdateSubtasks(habit, next);
  }

  async function handleToggleSubtask(habit: Habit, subtaskId: string) {
    const next = (habit.subtasks ?? []).map((st) =>
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    await onUpdateSubtasks(habit, next);
  }

  async function handleDeleteSubtask(habit: Habit, subtaskId: string) {
    const next = (habit.subtasks ?? []).filter((st) => st.id !== subtaskId);
    await onUpdateSubtasks(habit, next);
  }

  // In-app streaming music preview state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [songPreview, setSongPreview] = useState<SongPreview>({ previewUrl: null, artworkUrl: null });
  const [previewLoading, setPreviewLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    setDraftNote(reflectionNote);
  }, [reflectionNote, selectedDate]);

  useEffect(() => {
    setSongOffset(0);
  }, [selectedDate]);

  const song = pickSongForDate(selectedDate, songOffset);

  useEffect(() => {
    let cancelled = false;
    setPreviewLoading(true);
    setAudioError(null);
    setIsPlaying(false);
    setAudioProgress(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    void fetchSongPreview(song).then((res) => {
      if (cancelled) return;
      setSongPreview(res);
      setPreviewLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [song.title, song.artist]);

  function toggleAudioPlay() {
    const el = audioRef.current;
    if (!el || !songPreview.previewUrl) return;
    setAudioError(null);
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      void el.play().then(
        () => setIsPlaying(true),
        () => {
          setIsPlaying(false);
          setAudioError('Bu şarkı bu tarayıcıda oynatılamadı. YouTube ile açabilirsiniz.');
        }
      );
    }
  }

  const weekStart = getWeekStartMonday(selectedDate);
  const weekDates = getWeekDates(weekStart);
  const prevWeekDates = getWeekDates(addDays(weekStart, -7));
  const nextWeekDates = getWeekDates(addDays(weekStart, 7));
  const scrollableDays = [...prevWeekDates, ...weekDates, ...nextWeekDates];

  useEffect(() => {
    const el = stripScrollRef.current;
    if (!el) return;
    // Scroll to the center week (middle 1/3) cleanly in both LTR and RTL
    const isRtl = typeof window !== 'undefined' && window.getComputedStyle(el).direction === 'rtl';
    el.scrollLeft = (isRtl ? -1 : 1) * (el.scrollWidth / 3);
  }, [weekStart]);

  function openDateKeyboardEditor() {
    const [y, m, d] = selectedDate.split('-');
    setDateDraft(`${d}.${m}.${y}`);
    setEditingDate(true);
  }

  function commitDateKeyboardEditor() {
    setEditingDate(false);
    const raw = dateDraft.trim();
    if (!raw) return;

    // Accept single day number (1-31) to jump within the active month
    if (/^\d{1,2}$/.test(raw)) {
      const dayNum = Number(raw);
      const [yStr, mStr] = selectedDate.split('-');
      const y = Number(yStr);
      const m = Number(mStr);
      const maxDay = new Date(y, m, 0).getDate();
      if (dayNum >= 1 && dayNum <= maxDay) {
        onSelectDate(`${yStr}-${mStr}-${String(dayNum).padStart(2, '0')}`);
      }
      return;
    }

    // Accept DD.MM.YYYY / DD/MM/YYYY / DD-MM-YYYY
    const dmy = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (dmy) {
      const day = Number(dmy[1]);
      const month = Number(dmy[2]);
      const year = Number(dmy[3]);
      if (month >= 1 && month <= 12) {
        const maxDay = new Date(year, month, 0).getDate();
        if (day >= 1 && day <= maxDay) {
          onSelectDate(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
        }
      }
      return;
    }

    // Accept YYYY-MM-DD
    const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (iso) {
      const year = Number(iso[1]);
      const month = Number(iso[2]);
      const day = Number(iso[3]);
      if (month >= 1 && month <= 12) {
        const maxDay = new Date(year, month, 0).getDate();
        if (day >= 1 && day <= maxDay) {
          onSelectDate(raw);
        }
      }
    }
  }

  const trashHabits = habits.filter((h) => Boolean(h.inTrash));
  const nonTrashHabits = habits.filter((h) => !h.inTrash);
  const activeHabits = nonTrashHabits.filter((h) => !h.archived);
  const archivedHabits = nonTrashHabits.filter((h) => h.archived);
  const dailySummary = calculateDailySummary(activeHabits, logsMap, selectedDate);
  const showTrashTab = settings.trashEnabled || trashHabits.length > 0;

  useEffect(() => {
    if (filter === 'trash' && !showTrashTab) {
      setFilter('scheduled');
    }
  }, [filter, showTrashTab]);

  const visibleHabits =
    filter === 'trash'
      ? trashHabits
      : filter === 'archived'
      ? archivedHabits
      : filter === 'all'
      ? activeHabits
      : activeHabits.filter((h) => isHabitScheduledOnDate(h, selectedDate));

  const grouped = groupHabitsByTimeOfDay(visibleHabits);

  const bestStreak = activeHabits.reduce((max, h) => {
    const s = calculateLongestStreak(h, logsMap, todayKey);
    return Math.max(max, s);
  }, 0);

  const completedTodayWithStreak = activeHabits
    .filter((h) => isHabitCompleted(h, getLogForHabitDate(logsMap, h.id, selectedDate)))
    .map((h) => ({
      habit: h,
      streak: Math.max(1, calculateCurrentStreak(h, logsMap, selectedDate)),
    }));

  const streakHeaderText =
    completedTodayWithStreak.length === 1
      ? `${completedTodayWithStreak[0].habit.title} · ${completedTodayWithStreak[0].streak} ${cs.dayStreakSuffix}`
      : completedTodayWithStreak.length >= 2
      ? `${Math.max(...completedTodayWithStreak.map((x) => x.streak))} ${cs.dayStreakSuffix}`
      : null;

  const pinnedGoals = goals.filter((g) => Boolean(g.showOnHome));

  const ringRadius = 32;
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
    const parsed = parseNumericDraft(numericDraft);
    if (Number.isFinite(parsed) && parsed >= 0) {
      const clean = Math.min(1000000, Math.round(parsed * 100) / 100);
      onAdjustNumeric(habit, selectedDate, clean, clean >= habit.targetValue);
    }
    setEditingNumericHabitId(null);
  }

  function handleConfirmDelete() {
    if (!deleteDialogHabit) return;
    const { habit, permanent } = deleteDialogHabit;
    setDeleteDialogHabit(null);
    if (permanent || !settings.trashEnabled) {
      onDeletePermanent(habit);
    } else {
      onTrashHabit(habit);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      {/* Editorial date masthead + primary toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">
            {getFullDayLabel(selectedDate, settings.language)}
            {selectedDate === todayKey ? ` · ${strings.navToday}` : ''}
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            {editingDate ? (
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={dateDraft}
                placeholder={cs.dateJumpHint}
                aria-label={cs.dateJumpHint}
                onChange={(e) => setDateDraft(e.target.value.replace(/[^0-9./-]/g, ''))}
                onBlur={commitDateKeyboardEditor}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitDateKeyboardEditor();
                  if (e.key === 'Escape') setEditingDate(false);
                }}
                className="w-44 h-10 px-3 font-mono text-base bg-paper border border-forest rounded-md text-ink focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={openDateKeyboardEditor}
                title={cs.dateJumpHint}
                className="text-start font-display text-3xl md:text-4xl font-medium tracking-tight text-ink hover:text-forest transition-colors"
              >
                {formatEditorialDate(selectedDate, settings.language)}
              </button>
            )}
            <div className="flex items-center gap-1 ms-1">
              <button
                type="button"
                aria-label={strings.prevDay}
                onClick={() => onSelectDate(addDays(selectedDate, -1))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={strings.nextDay}
                onClick={() => onSelectDate(addDays(selectedDate, 1))}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              {selectedDate !== todayKey ? (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayKey)}
                  className="ms-1 px-2.5 min-h-[36px] text-xs text-forest hover:underline underline-offset-4 whitespace-nowrap"
                >
                  {strings.backToToday}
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
          <span>{strings.newHabit}</span>
        </button>
      </div>

      {/* Swipeable horizontal week strip (scroll left/right across weeks; tap selected day to edit with keyboard) */}
      <div
        ref={stripScrollRef}
        role="group"
        aria-label={strings.thisWeek}
        className="flex gap-1.5 sm:gap-2 overflow-x-auto snap-x snap-mandatory py-5 border-b border-paper-rule-soft [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {scrollableDays.map((d) => {
          const isSelected = d === selectedDate;
          const isToday = d === todayKey;
          const summary = calculateDailySummary(activeHabits, logsMap, d);
          return (
            <button
              key={d}
              type="button"
              onClick={() => {
                if (isSelected) openDateKeyboardEditor();
                else onSelectDate(d);
              }}
              aria-pressed={isSelected}
              className={`shrink-0 snap-start w-[calc((100%-36px)/7)] sm:w-[calc((100%-48px)/7)] min-w-[44px] min-h-[60px] px-1 py-2 rounded-md border flex flex-col items-center justify-center gap-1 transition-colors ${
                isSelected
                  ? 'bg-ink text-paper border-ink'
                  : isToday
                  ? 'bg-forest-tint text-forest border-forest/35 hover:border-forest'
                  : 'bg-paper-sheet text-ink border-paper-rule-soft hover:border-paper-rule'
              }`}
            >
              <span className={`text-[11px] ${isSelected ? 'text-paper/80' : 'text-ink-muted'}`}>
                {getShortDayLabel(d, settings.language)}
              </span>
              <span className="font-mono text-sm font-medium tabular-nums">
                {getDayNumber(d)}
              </span>
              <span
                className={`w-6 h-[2px] rounded-full ${
                  isSelected ? 'bg-paper/25' : 'bg-paper-rule-soft'
                } overflow-hidden`}
              >
                <span
                  className={`block h-full ${isSelected ? 'bg-paper' : 'bg-forest'}`}
                  style={{ width: `${summary.ratePercent}%` }}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Main asymmetric journal spread */}
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 pt-8">
        <section className="lg:col-span-8 min-w-0">
          {/* Interactive filter segmented control */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-paper-soft rounded-md border border-paper-rule-soft">
              {(
                [
                  { id: 'scheduled', label: strings.todayPlan },
                  { id: 'all', label: `${strings.all} (${activeHabits.length})` },
                  { id: 'archived', label: `${strings.archive} (${archivedHabits.length})` },
                  ...(showTrashTab
                    ? [{ id: 'trash' as TodayListFilter, label: `${strings.trash} (${trashHabits.length})` }]
                    : []),
                ] as { id: TodayListFilter; label: string }[]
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
              {dailySummary.completedCount} / {dailySummary.scheduledCount}
            </span>
          </div>

          {nonTrashHabits.length === 0 && filter !== 'trash' ? (
            <div className="bg-paper-sheet border border-paper-rule p-6 md:p-8">
              <h2 className="font-display text-2xl font-medium text-ink mb-2">
                {strings.firstPageReady}
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-lg mb-6">
                {strings.firstPageDesc}
              </p>

              <ul className="divide-y divide-paper-rule-soft border-y border-paper-rule-soft mb-6">
                {STARTER_TEMPLATES.map((tpl) => (
                  <li key={tpl.title} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{tpl.title}</p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {strings.categories[tpl.category]} · {strings.timeOfDay[tpl.timeOfDay]} ·{' '}
                        {tpl.trackingType === 'numeric'
                          ? `${formatNumberLocale(tpl.targetValue, settings.language)} ${tpl.unit}`
                          : strings.checkboxMode}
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
                  {seeding ? strings.addingTemplates : strings.addStarterTemplates}
                </button>
                <button
                  type="button"
                  onClick={onOpenNew}
                  className="min-h-[44px] px-5 py-2.5 bg-paper text-ink text-sm rounded-md border border-paper-rule hover:bg-paper-soft transition-colors"
                >
                  {strings.createMyself}
                </button>
              </div>
            </div>
          ) : filter === 'trash' ? (
            <div className="space-y-4">
              <p className="text-xs text-ink-muted">{strings.trashHint}</p>
              {trashHabits.length === 0 ? (
                <div className="border-t border-b border-paper-rule py-12 text-center">
                  <p className="font-display text-xl text-ink">{strings.emptyTrash}</p>
                </div>
              ) : (
                <ul className="divide-y divide-paper-rule-soft border-y border-paper-rule">
                  {trashHabits.map((habit) => (
                    <li
                      key={habit.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-base font-medium text-ink">{habit.title}</p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {strings.categories[habit.category]}
                          {habit.deletedDate
                            ? ` · ${formatEditorialDate(habit.deletedDate, settings.language)}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRestoreFromTrash(habit)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-medium text-forest bg-forest-tint border border-forest/25 rounded-md hover:bg-forest hover:text-white transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{strings.restore}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteDialogHabit({ habit, permanent: true })}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-medium text-rust bg-rust-tint border border-rust/25 rounded-md hover:bg-rust hover:text-white transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{strings.deletePermanently}</span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : visibleHabits.length === 0 ? (
            <div className="border-t border-b border-paper-rule py-12 text-center">
              <p className="font-display text-xl text-ink mb-2">
                {filter === 'archived' ? strings.emptyArchivedTitle : strings.emptyScheduledTitle}
              </p>
              <p className="text-sm text-ink-muted mb-5">
                {filter === 'archived' ? strings.emptyArchivedDesc : strings.emptyScheduledDesc}
              </p>
              {filter === 'scheduled' ? (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="text-sm font-medium text-forest hover:underline underline-offset-4"
                >
                  {strings.showAllHabits}
                </button>
              ) : null}
            </div>
          ) : (
            <div>
              {streakHeaderText ? (
                <div className="flex items-center gap-1.5 text-xs font-mono text-forest mb-1.5">
                  <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{streakHeaderText}</span>
                </div>
              ) : null}
              <div className="space-y-5">
              {grouped.map((group) => (
                <div key={group.slot}>
                  {/* Removed "· X kayıt" count beside time-of-day title per user request */}
                  <h2 className="text-xs font-mono text-ink-muted pb-1.5 border-b border-paper-rule">
                    {strings.timeOfDay[group.slot]}
                  </h2>

                  <ul className="divide-y divide-paper-rule-soft">
                    {group.items.map((habit) => {
                      const log = getLogForHabitDate(logsMap, habit.id, selectedDate);
                      const completed = isHabitCompleted(habit, log);
                      const ratio = getHabitCompletionRatio(habit, log);
                      const currentVal = log?.value ?? 0;
                      const scheduledToday = isHabitScheduledOnDate(habit, selectedDate);
                      const isEditingNum = editingNumericHabitId === habit.id;
                      const timeLabel = formatReminderTime(habit.reminderTime, settings.clockFormat);
                      const subtasks = habit.subtasks ?? [];
                      const isAddingSubtopic = subtopicInputHabitId === habit.id;

                      return (
                        <li
                          key={habit.id}
                          onPointerDown={(e) => {
                            const target = e.target as HTMLElement;
                            if (target.closest('button, input, textarea, a')) return;
                            startLongPress(habit, e.clientX, e.clientY);
                          }}
                          onPointerMove={(e) => moveLongPress(e.clientX, e.clientY)}
                          onPointerUp={clearLongPress}
                          onPointerCancel={clearLongPress}
                          onPointerLeave={clearLongPress}
                          onDragStart={(e) => e.preventDefault()}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            clearLongPress();
                            if (typeof window !== 'undefined') {
                              window.getSelection()?.removeAllRanges();
                            }
                            setActionMenuHabit(habit);
                          }}
                          className="group py-4 flex flex-col gap-2.5 transition-colors select-none [-webkit-touch-callout:none] [-webkit-user-select:none] touch-manipulation"
                        >
                          <div className="flex items-start justify-between gap-4">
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
                                      {strings.notScheduledBadge}
                                    </span>
                                  ) : null}
                                </div>
                                {habit.description ? (
                                  <p className="text-sm text-ink-secondary mt-0.5 leading-snug">
                                    {habit.description}
                                  </p>
                                ) : null}
                                <p className="text-xs text-ink-muted mt-1.5 flex items-center gap-1.5 flex-wrap">
                                  <span>{strings.categories[habit.category]}</span>
                                  {!isEveryDay(habit.frequencyDays) ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{formatFrequencySummary(habit.frequencyDays)}</span>
                                    </>
                                  ) : null}
                                  {timeLabel ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-lapis">
                                        <Clock className="w-3 h-3" aria-hidden="true" />
                                        {timeLabel}
                                      </span>
                                    </>
                                  ) : null}
                                </p>
                              </div>
                            </div>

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
                                      type="text"
                                      inputMode="decimal"
                                      autoFocus
                                      aria-label={`${habit.title} değeri`}
                                      value={numericDraft}
                                      placeholder="0"
                                      onChange={(e) => {
                                        const cleaned = e.target.value.replace(/[^0-9.,]/g, '');
                                        const normalized =
                                          cleaned.length > 1 && cleaned.startsWith('0') && cleaned[1] !== '.' && cleaned[1] !== ','
                                            ? cleaned.replace(/^0+/, '') || '0'
                                            : cleaned;
                                        setNumericDraft(normalized);
                                      }}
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
                                        setNumericDraft(currentVal > 0 ? String(currentVal) : '');
                                        setEditingNumericHabitId(habit.id);
                                      }}
                                      title="Değeri doğrudan gir"
                                      className="min-w-[78px] h-10 px-2 rounded-md text-center font-mono text-xs tabular-nums text-ink hover:bg-paper-soft transition-colors"
                                    >
                                      <span className="font-medium text-sm">
                                        {formatNumberLocale(currentVal, settings.language)}
                                      </span>
                                      <span className="text-ink-muted">
                                        {' '}
                                        / {formatNumberLocale(habit.targetValue, settings.language)}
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
                            </div>
                          </div>

                          {/* Subtopics indented under the main heading */}
                          {subtasks.length > 0 || isAddingSubtopic ? (
                            <div className="ms-[58px] space-y-1.5 pt-0.5">
                              {subtasks.map((st) => (
                                <div
                                  key={st.id}
                                  className="flex items-center justify-between gap-2 group/st"
                                >
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleSubtask(habit, st.id)}
                                    className="flex items-center gap-2 text-start min-w-0 flex-1 py-0.5"
                                  >
                                    <span
                                      className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center transition-colors ${
                                        st.completed
                                          ? 'bg-forest border-forest text-white'
                                          : 'bg-paper border-paper-rule text-transparent hover:border-forest'
                                      }`}
                                    >
                                      <Check className="w-2.5 h-2.5" strokeWidth={3} aria-hidden="true" />
                                    </span>
                                    <span
                                      className={`text-xs leading-snug truncate ${
                                        st.completed
                                          ? 'line-through text-ink-muted'
                                          : 'text-ink-secondary'
                                      }`}
                                    >
                                      {st.title}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteSubtask(habit, st.id)}
                                    aria-label={`${ps.deleteSubtopic}: ${st.title}`}
                                    className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-muted/70 hover:text-rust hover:bg-rust-tint transition-colors shrink-0"
                                  >
                                    <X className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                </div>
                              ))}

                              {isAddingSubtopic ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    void handleAddSubtask(habit);
                                  }}
                                  className="flex items-center gap-1.5 pt-1"
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    maxLength={LIMITS.SUBTASK_TITLE_MAX}
                                    value={subtopicDraft}
                                    onChange={(e) => setSubtopicDraft(e.target.value)}
                                    placeholder={ps.subtopicPlaceholder}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Escape') {
                                        setSubtopicInputHabitId(null);
                                        setSubtopicDraft('');
                                      }
                                    }}
                                    className="flex-1 min-w-0 h-8 px-2.5 text-xs bg-paper border border-forest rounded-md text-ink focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    className="h-8 px-3 text-xs font-medium bg-forest text-white rounded-md hover:bg-forest-hover shrink-0"
                                  >
                                    {strings.add}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={strings.cancel}
                                    onClick={() => {
                                      setSubtopicInputHabitId(null);
                                      setSubtopicDraft('');
                                    }}
                                    className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-paper-rule text-ink-muted hover:text-ink shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </form>
                              ) : null}
                            </div>
                          ) : null}

                          {habit.trackingType === 'numeric' && !habit.archived ? (
                            <div className="ms-[58px] h-[3px] bg-paper-rule-soft overflow-hidden">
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
            </div>
          )}
        </section>

        {/* Right margin rail: Pinned goals (between habits & summary), Daily summary, Song of the Day & weekly reflection note */}
        <aside className="lg:col-span-4 space-y-6">
          {pinnedGoals.length > 0 ? (
            <div className="space-y-4">
              {pinnedGoals.map((goal) => {
                const linkedHabits = (goal.habitIds ?? [])
                  .map((id) => activeHabits.find((h) => h.id === id))
                  .filter((h): h is Habit => Boolean(h));
                const slotIdx = getGoalSlotIndexForDate(goal, selectedDate);
                const manualStage = (goal.cells?.[String(slotIdx)] ?? 0) as GoalStage;

                let linkedPercent = 0;
                if (linkedHabits.length > 0) {
                  const ratioSum = linkedHabits.reduce(
                    (sum, h) => sum + getHabitCompletionRatio(h, getLogForHabitDate(logsMap, h.id, selectedDate)),
                    0
                  );
                  linkedPercent = Math.round((ratioSum / linkedHabits.length) * 100);
                }

                const displayStage =
                  linkedHabits.length > 0 ? percentToGoalStage(linkedPercent) : manualStage;

                function handleCyclePinnedToday() {
                  const next = nextGoalStage(manualStage);
                  const nextCells: Record<string, GoalStage> = { ...(goal.cells ?? {}) };
                  if (next === 0) delete nextCells[String(slotIdx)];
                  else nextCells[String(slotIdx)] = next;
                  void onUpdateGoalCells(goal, nextCells);
                }

                return (
                  <div key={goal.id} className="bg-paper-sheet border border-paper-rule p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono text-amber-600">
                          ∞ {strings.goalPeriods[goal.period]}
                        </p>
                        <h3 className="font-display text-lg font-medium text-ink leading-snug mt-0.5">
                          {goal.title}
                        </h3>
                        <p className="font-display italic text-xs text-ink-secondary mt-0.5">
                          “{goal.why}”
                        </p>
                      </div>
                      <div className="shrink-0 flex flex-col items-center">
                        <SunMoonGlyph stage={displayStage} size={34} />
                        <span className="font-mono text-[10px] text-ink-muted tabular-nums mt-0.5">
                          %{linkedHabits.length > 0 ? linkedPercent : manualStage}
                        </span>
                      </div>
                    </div>

                    {linkedHabits.length > 0 ? (
                      <ul className="divide-y divide-paper-rule-soft border-t border-paper-rule-soft pt-2">
                        {linkedHabits.map((h) => {
                          const hLog = getLogForHabitDate(logsMap, h.id, selectedDate);
                          const hDone = isHabitCompleted(h, hLog);
                          const hRatio = Math.round(getHabitCompletionRatio(h, hLog) * 100);
                          return (
                            <li key={h.id} className="py-2 flex items-center justify-between gap-2">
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
                                        : 'bg-paper border-paper-rule text-transparent hover:border-forest'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                                  </span>
                                  <span
                                    className={`text-sm truncate ${
                                      hDone ? 'line-through text-ink-muted' : 'text-ink'
                                    }`}
                                  >
                                    {h.title}
                                  </span>
                                </button>
                              ) : (
                                <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
                                  <span className="text-sm text-ink truncate">{h.title}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = computeNextNumericValue(
                                        h,
                                        hLog?.value ?? 0,
                                        h.stepValue
                                      );
                                      onAdjustNumeric(h, selectedDate, next.value, next.completed);
                                    }}
                                    className="px-2 py-1 rounded border border-paper-rule bg-paper font-mono text-xs tabular-nums text-ink hover:border-forest shrink-0"
                                  >
                                    +{h.stepValue} {h.unit} ({hRatio}%)
                                  </button>
                                </div>
                              )}
                              <button
                                type="button"
                                title={strings.unlinkHabit}
                                aria-label={`${strings.unlinkHabit}: ${h.title}`}
                                onClick={() => {
                                  const nextIds = (goal.habitIds ?? []).filter((id) => id !== h.id);
                                  void onUpdateGoalMeta(goal.id, { habitIds: nextIds });
                                }}
                                className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-muted hover:text-rust hover:bg-rust-tint shrink-0 transition-colors"
                              >
                                <Unlink className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCyclePinnedToday}
                        aria-label={`${goal.title} — ${strings.navToday}: ${strings.goalStages[manualStage]}`}
                        className="w-full min-h-[54px] px-4 py-2.5 rounded-md border border-paper-rule bg-paper hover:border-amber-500 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="text-left">
                          <span className="block text-sm font-medium text-ink">
                            {strings.navToday}
                          </span>
                          <span className="block text-xs text-ink-muted">
                            {strings.goalStages[manualStage]}
                          </span>
                        </div>
                        <SunMoonGlyph stage={manualStage} size={32} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          <div className="bg-paper-sheet border border-paper-rule p-5">
            <p className="text-xs font-mono text-ink-muted mb-3">{strings.todaySummary}</p>

            <div className="flex items-center gap-4 pb-3.5 border-b border-paper-rule-soft">
              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                  <circle cx="40" cy="40" r={ringRadius} fill="none" stroke="var(--color-paper-rule-soft)" strokeWidth="6" />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--color-forest)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-200"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-mono text-lg font-medium text-ink tabular-nums">
                    %{dailySummary.ratePercent}
                  </span>
                </div>
              </div>

              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-medium text-ink tabular-nums">
                  {dailySummary.completedCount} / {dailySummary.scheduledCount}
                </p>
                <p className="text-xs text-ink-muted leading-snug">
                  {dailySummary.scheduledCount === 0
                    ? strings.noScheduledToday
                    : dailySummary.ratePercent === 100
                    ? strings.allCompleteToday
                    : strings.partialProgressHint}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 pt-3.5">
              <div>
                <dt className="text-[11px] text-ink-muted">{strings.activeHabits}</dt>
                <dd className="font-mono text-xl text-ink mt-0.5 tabular-nums">
                  {activeHabits.length}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-muted">{strings.longestStreak}</dt>
                <dd className="font-mono text-xl text-forest mt-0.5 tabular-nums">
                  {bestStreak}
                  <span className="text-xs font-sans text-ink-muted ms-1">{strings.dayUnit}</span>
                </dd>
              </div>
            </dl>
          </div>

          {/* Günün Müziği: in-app audio streaming + YouTube button on the side */}
          <div className="bg-paper-sheet border border-paper-rule p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted">
                <Music className="w-3.5 h-3.5 text-lapis" aria-hidden="true" />
                {strings.musicOfDay}
              </span>
              <button
                type="button"
                onClick={() => setSongOffset((prev) => prev + 1)}
                className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink transition-colors"
                aria-label={strings.anotherSong}
              >
                <Shuffle className="w-3 h-3" aria-hidden="true" />
                <span>{strings.anotherSong}</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              {songPreview.artworkUrl ? (
                <img
                  src={songPreview.artworkUrl}
                  alt={song.title}
                  className="w-12 h-12 rounded-md object-cover border border-paper-rule shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-12 h-12 rounded-md bg-paper-soft border border-paper-rule flex items-center justify-center shrink-0"
                >
                  <Music className="w-5 h-5 text-ink-muted" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-medium text-ink leading-snug truncate">
                  {song.title}
                </p>
                <p className="text-xs text-ink-secondary truncate">{song.artist}</p>
                <p className="font-mono text-[11px] text-ink-muted tabular-nums mt-0.5">
                  {song.year} · {song.era}
                </p>
              </div>
            </div>

            {songPreview.previewUrl ? (
              <audio
                ref={audioRef}
                src={songPreview.previewUrl}
                preload="none"
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  if (el.duration > 0) {
                    setAudioProgress(Math.min(100, (el.currentTime / el.duration) * 100));
                  }
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  setAudioProgress(0);
                }}
                onError={() => {
                  setIsPlaying(false);
                  setAudioError('Önizleme sesi yüklenemedi. YouTube ile dinleyebilirsiniz.');
                }}
              />
            ) : null}

            <div className="mt-4 pt-3 border-t border-paper-rule-soft flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleAudioPlay}
                disabled={previewLoading || !songPreview.previewUrl}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[38px] px-3 rounded-md bg-lapis text-white text-xs font-medium hover:opacity-90 disabled:opacity-45 transition-opacity"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {previewLoading
                    ? strings.loadingAudio
                    : !songPreview.previewUrl
                    ? strings.noAudioFound
                    : isPlaying
                    ? strings.pause
                    : strings.playInApp}
                </span>
              </button>

              <a
                href={getSongSearchUrl(song)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-md border border-paper-rule bg-paper text-ink text-xs font-medium hover:bg-paper-soft transition-colors whitespace-nowrap shrink-0"
              >
                <span>YouTube</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>

            {songPreview.previewUrl ? (
              <div className="mt-2.5 h-[3px] w-full bg-paper-rule-soft rounded-full overflow-hidden">
                <div
                  className="h-full bg-lapis transition-all duration-150"
                  style={{ width: `${audioProgress}%` }}
                />
              </div>
            ) : null}

            {audioError ? (
              <p className="mt-2 text-[11px] text-rust">{audioError}</p>
            ) : null}
          </div>

          <div className="border-t border-paper-rule pt-6">
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <label htmlFor="weekly-reflection-note" className="font-display text-lg font-medium text-ink">
                {strings.weeklyNotes}
              </label>
            <span className="text-[11px] font-mono text-ink-muted">
              {reflectionSaving
                ? strings.saving
                : reflectionSavedAt
                ? `${strings.savedAt} ${reflectionSavedAt}`
                : ''}
            </span>
          </div>
          <p className="text-xs text-ink-muted mb-3">{formatWeekRange(weekStart, settings.language)}</p>
          <textarea
            id="weekly-reflection-note"
            rows={4}
            maxLength={LIMITS.REFLECTION_MAX}
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            onBlur={() => {
              if (draftNote !== reflectionNote) {
                onSaveReflection(draftNote);
              }
            }}
            placeholder={strings.weeklyNotesPlaceholder}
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
                {strings.save}
              </button>
            ) : null}
          </div>
        </div>
      </aside>
    </div>

    {/* Explicit delete confirmation modal */}
    {deleteDialogHabit ? (
      <div
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-confirm-title"
        onClick={() => setDeleteDialogHabit(null)}
      >
          <div
            className="w-full max-w-md bg-paper-sheet border border-paper-rule rounded-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-confirm-title" className="font-display text-xl font-medium text-ink">
              {strings.confirmDeleteTitle}
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              <strong className="text-ink font-medium">{deleteDialogHabit.habit.title}</strong> —{' '}
              {deleteDialogHabit.permanent || !settings.trashEnabled
                ? strings.confirmDeletePermanent
                : strings.confirmDeleteMoveTrash}
            </p>
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteDialogHabit(null)}
                className="min-h-[42px] px-4 text-sm text-ink-secondary border border-paper-rule bg-paper rounded-md hover:bg-paper-soft"
              >
                {strings.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[42px] px-4 text-sm font-medium text-white bg-rust rounded-md hover:opacity-90"
              >
                {deleteDialogHabit.permanent || !settings.trashEnabled
                  ? strings.deletePermanently
                  : strings.moveToTrash}
              </button>
            </div>
          </div>
        </div>
      ) : null}

    {/* Long-press habit action sheet */}
    {actionMenuHabit ? (
      <div
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-action-sheet-title"
        onClick={() => setActionMenuHabit(null)}
      >
        <div
          className="w-full max-w-sm bg-paper-sheet border border-paper-rule rounded-xl p-5 space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-paper-rule-soft">
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-ink-muted">{ps.habitActionsTitle}</p>
              <h2
                id="habit-action-sheet-title"
                className="font-display text-lg font-medium text-ink truncate"
              >
                {actionMenuHabit.title}
              </h2>
            </div>
            <button
              type="button"
              aria-label={strings.close}
              onClick={() => setActionMenuHabit(null)}
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                const target = actionMenuHabit;
                setActionMenuHabit(null);
                setSubtopicDraft('');
                setSubtopicInputHabitId(target.id);
              }}
              className="min-h-[48px] px-3 py-2.5 rounded-lg border border-forest/35 bg-forest-tint text-forest text-xs font-medium flex items-center justify-center gap-2 hover:bg-forest hover:text-white transition-colors"
            >
              <ListPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{ps.addSubtopic}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = actionMenuHabit;
                setActionMenuHabit(null);
                onEditHabit(target);
              }}
              className="min-h-[48px] px-3 py-2.5 rounded-lg border border-paper-rule bg-paper text-ink text-xs font-medium flex items-center justify-center gap-2 hover:bg-paper-soft transition-colors"
            >
              <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{strings.edit}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = actionMenuHabit;
                setActionMenuHabit(null);
                onToggleArchive(target);
              }}
              className="min-h-[48px] px-3 py-2.5 rounded-lg border border-paper-rule bg-paper text-ink text-xs font-medium flex items-center justify-center gap-2 hover:bg-paper-soft transition-colors"
            >
              {actionMenuHabit.archived ? (
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Archive className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {actionMenuHabit.archived ? strings.restore : strings.archive}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = actionMenuHabit;
                setActionMenuHabit(null);
                setDeleteDialogHabit({
                  habit: target,
                  permanent: !settings.trashEnabled,
                });
              }}
              className="min-h-[48px] px-3 py-2.5 rounded-lg border border-rust/30 bg-rust-tint text-rust text-xs font-medium flex items-center justify-center gap-2 hover:bg-rust hover:text-white transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{strings.delete}</span>
            </button>
          </div>
        </div>
      </div>
    ) : null}
    </div>
  );
}
