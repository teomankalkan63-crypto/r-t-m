import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Play,
  Plus,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type {
  ClockFormat,
  LanguageCode,
  PlannerBlock,
  PlannerBlockColor,
  PlannerBlockInput,
  PlannerBlockScope,
  PlannerViewMode,
} from '../types';
import {
  addDays,
  formatDayMonth,
  formatEditorialDate,
  formatMonthYear,
  formatWeekRange,
  getDayNumber,
  getMonthGridDates,
  getMonthName,
  getShortDayLabel,
  getWeekDates,
  getWeekStartMonday,
  getYearMonths,
  getYearRange,
  getYearWeeks,
  shiftMonth,
} from '../utils/dates';
import {
  BLOCK_DURATION_PRESETS,
  checkSlotDurationOverflow,
  formatHourSlot,
  getBlockColorClasses,
  getNextBlockForPomodoro,
  getPlannerBlockMinutesTotal,
  type SlotOverflowInfo,
} from '../utils/planner';
import { getCelebrationStrings } from '../utils/celebrationI18n';
import { getPlannerStrings } from '../utils/plannerI18n';
import { LIMITS, VALID_PLANNER_COLORS } from '../utils/validation';
import { PomodoroModal } from './PomodoroModal';

interface PlannerViewProps {
  blocks: PlannerBlock[];
  selectedDate: string;
  todayKey: string;
  clockFormat: ClockFormat;
  language: LanguageCode;
  strings: TranslationStrings;
  onChangeDate: (dateKey: string) => void;
  onCreateBlock: (input: PlannerBlockInput) => Promise<void>;
  onUpdateBlock: (
    blockId: string,
    updates: Partial<{
      title: string;
      durationMinutes: number;
      color: PlannerBlockColor;
      scope: PlannerBlockScope;
      dateKey: string;
      hour: number;
      completed: boolean;
    }>
  ) => Promise<void>;
  onDeleteBlock: (blockId: string) => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'err' | 'celebrate') => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function PlannerView({
  blocks,
  selectedDate,
  todayKey,
  clockFormat,
  language,
  strings,
  onChangeDate,
  onCreateBlock,
  onUpdateBlock,
  onDeleteBlock,
  onNotify,
}: PlannerViewProps) {
  const ps = getPlannerStrings(language);
  const cs = getCelebrationStrings(language);
  const [viewMode, setViewMode] = useState<PlannerViewMode>('day');
  const [yearSubMode, setYearSubMode] = useState<'months' | 'weeks'>('months');

  // Drag & tap-to-place state
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);
  const [dragPointerPos, setDragPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [hoverSlotKey, setHoverSlotKey] = useState<string | null>(null);
  const pointerDragRef = useRef<{
    blockId: string;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<PlannerBlock | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDuration, setDraftDuration] = useState('25');
  const [draftColor, setDraftColor] = useState<PlannerBlockColor>('forest');
  const [draftTarget, setDraftTarget] = useState<{
    scope: PlannerBlockScope;
    dateKey: string;
    hour: number;
  }>({ scope: 'unplaced', dateKey: '', hour: -1 });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal
  const [confirmDeleteBlock, setConfirmDeleteBlock] = useState<PlannerBlock | null>(null);

  // Duration overflow warning modal
  const [overflowWarning, setOverflowWarning] = useState<{
    info: SlotOverflowInfo;
    previous: { scope: PlannerBlockScope; dateKey: string; hour: number };
  } | null>(null);

  // Pomodoro state
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [pomodoroBlockId, setPomodoroBlockId] = useState<string | null>(null);

  const dayScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (viewMode === 'day' && dayScrollRef.current) {
      // Scroll gently to 07:00 so daytime schedule is immediately visible
      const targetRow = dayScrollRef.current.querySelector('[data-hour="7"]') as HTMLElement | null;
      if (targetRow) {
        dayScrollRef.current.scrollTop = Math.max(0, targetRow.offsetTop - 16);
      }
    }
  }, [viewMode]);

  const weekStart = useMemo(() => getWeekStartMonday(selectedDate), [selectedDate]);
  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);
  const monthCells = useMemo(() => getMonthGridDates(selectedDate), [selectedDate]);
  const yearInfo = useMemo(() => getYearRange(selectedDate), [selectedDate]);
  const yearMonths = useMemo(() => getYearMonths(yearInfo.year), [yearInfo.year]);
  const yearWeeks = useMemo(() => getYearWeeks(yearInfo.year), [yearInfo.year]);

  const unplacedBlocks = useMemo(
    () => blocks.filter((b) => b.scope === 'unplaced'),
    [blocks]
  );

  const activePomodoroBlock = useMemo(
    () => blocks.find((b) => b.id === pomodoroBlockId) ?? null,
    [blocks, pomodoroBlockId]
  );

  const hasNextForPomodoro = useMemo(
    () => Boolean(getNextBlockForPomodoro(blocks, todayKey, selectedDate, activePomodoroBlock?.id)),
    [blocks, todayKey, selectedDate, activePomodoroBlock?.id]
  );

  const dailyFlexibleBlocks = useMemo(
    () => blocks.filter((b) => b.scope !== 'unplaced' && b.scope !== 'yearMonth' && b.scope !== 'yearWeek' && b.dateKey === selectedDate && b.hour < 0),
    [blocks, selectedDate]
  );

  function blocksForHour(hour: number): PlannerBlock[] {
    return blocks.filter(
      (b) => b.scope === 'day' && b.dateKey === selectedDate && b.hour === hour
    );
  }

  function blocksForDay(dateKey: string): PlannerBlock[] {
    return blocks.filter(
      (b) =>
        (b.scope === 'day' || b.scope === 'week' || b.scope === 'month') &&
        b.dateKey === dateKey
    );
  }

  function blocksForYearMonth(startKey: string): PlannerBlock[] {
    return blocks.filter((b) => b.scope === 'yearMonth' && b.dateKey === startKey);
  }

  function countDailyBlocksInMonth(year: number, monthIndex0: number): number {
    const prefix = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-`;
    return blocks.filter(
      (b) =>
        (b.scope === 'day' || b.scope === 'week' || b.scope === 'month') &&
        b.dateKey.startsWith(prefix)
    ).length;
  }

  function blocksForYearWeek(weekStartKey: string): PlannerBlock[] {
    return blocks.filter((b) => b.scope === 'yearWeek' && b.dateKey === weekStartKey);
  }

  function countDailyBlocksInWeek(startKey: string, endKey: string): number {
    return blocks.filter(
      (b) =>
        (b.scope === 'day' || b.scope === 'week' || b.scope === 'month') &&
        b.dateKey >= startKey &&
        b.dateKey <= endKey
    ).length;
  }

  function openCreateModal(presetTarget?: { scope: PlannerBlockScope; dateKey: string; hour: number }) {
    setEditingBlock(null);
    setDraftTitle('');
    setDraftDuration('25');
    setDraftColor('forest');
    setDraftTarget(presetTarget ?? { scope: 'unplaced', dateKey: '', hour: -1 });
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(block: PlannerBlock) {
    setEditingBlock(block);
    setDraftTitle(block.title);
    setDraftDuration(String(block.durationMinutes));
    setDraftColor(block.color);
    setDraftTarget({ scope: block.scope, dateKey: block.dateKey, hour: block.hour });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmitBlock(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const title = draftTitle.trim();
    const durationNum = Number(draftDuration.replace(/[^0-9]/g, ''));
    if (!title) {
      setFormError(ps.blockTitleLabel);
      return;
    }
    if (!Number.isFinite(durationNum) || durationNum < LIMITS.BLOCK_DURATION_MIN || durationNum > LIMITS.BLOCK_DURATION_MAX) {
      setFormError(`${ps.durationLabel}: ${LIMITS.BLOCK_DURATION_MIN}–${LIMITS.BLOCK_DURATION_MAX}`);
      return;
    }

    setSaving(true);
    try {
      if (editingBlock) {
        await onUpdateBlock(editingBlock.id, {
          title,
          durationMinutes: Math.round(durationNum),
          color: draftColor,
        });
      } else {
        await onCreateBlock({
          title,
          durationMinutes: Math.round(durationNum),
          color: draftColor,
          scope: draftTarget.scope,
          dateKey: draftTarget.dateKey,
          hour: draftTarget.hour,
        });
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : strings.save);
    } finally {
      setSaving(false);
    }
  }

  async function placeBlock(blockId: string, scope: PlannerBlockScope, dateKey: string, hour: number) {
    setSelectedBlockId(null);
    setDraggingBlockId(null);
    setHoverSlotKey(null);
    const movingBlock = blocks.find((b) => b.id === blockId);
    const nextDateKey = scope === 'unplaced' ? '' : dateKey;
    const nextHour = scope === 'day' ? hour : -1;

    if (
      movingBlock &&
      (movingBlock.scope !== scope ||
        movingBlock.dateKey !== nextDateKey ||
        movingBlock.hour !== nextHour)
    ) {
      const slotLabel =
        scope === 'day' && nextHour >= 0
          ? formatHourSlot(nextHour, clockFormat)
          : nextDateKey
          ? formatEditorialDate(nextDateKey, language)
          : '';
      const overflow = checkSlotDurationOverflow(
        blocks,
        movingBlock,
        scope,
        nextDateKey,
        nextHour,
        slotLabel
      );
      const previous = {
        scope: movingBlock.scope,
        dateKey: movingBlock.dateKey,
        hour: movingBlock.hour,
      };
      await onUpdateBlock(blockId, {
        scope,
        dateKey: nextDateKey,
        hour: nextHour,
      });
      if (overflow) {
        setOverflowWarning({ info: overflow, previous });
      }
      return;
    }

    await onUpdateBlock(blockId, {
      scope,
      dateKey: nextDateKey,
      hour: nextHour,
    });
  }

  function handleBlockPointerDown(e: ReactPointerEvent<HTMLDivElement>, blockId: string) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, a')) return;
    suppressClickRef.current = false;
    pointerDragRef.current = {
      blockId,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleBlockPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const state = pointerDragRef.current;
    if (!state) return;
    const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
    if (!state.active && dist >= 6) {
      state.active = true;
      suppressClickRef.current = true;
      setDraggingBlockId(state.blockId);
      setSelectedBlockId(null);
      if (typeof window !== 'undefined') {
        window.getSelection()?.removeAllRanges();
      }
    }
    if (!state.active) return;

    setDragPointerPos({ x: e.clientX, y: e.clientY });

    // Gentle auto-scroll when dragging near the edges of the day schedule container
    if (viewMode === 'day' && dayScrollRef.current) {
      const rect = dayScrollRef.current.getBoundingClientRect();
      if (e.clientY > rect.top && e.clientY < rect.bottom) {
        if (e.clientY - rect.top < 48) dayScrollRef.current.scrollTop -= 12;
        else if (rect.bottom - e.clientY < 48) dayScrollRef.current.scrollTop += 12;
      }
    }

    const hit = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const zone = hit?.closest('[data-drop-scope]') as HTMLElement | null;
    setHoverSlotKey(zone?.dataset.dropKey ?? null);
  }

  function handleBlockPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const state = pointerDragRef.current;
    pointerDragRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release errors
    }

    if (!state || !state.active) {
      setDraggingBlockId(null);
      setDragPointerPos(null);
      setHoverSlotKey(null);
      return;
    }

    const hit = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const zone = hit?.closest('[data-drop-scope]') as HTMLElement | null;

    setDraggingBlockId(null);
    setDragPointerPos(null);
    setHoverSlotKey(null);

    if (zone?.dataset.dropScope) {
      const scope = zone.dataset.dropScope as PlannerBlockScope;
      const dateKey = zone.dataset.dropDate ?? '';
      const hour = Number(zone.dataset.dropHour ?? '-1');
      void placeBlock(state.blockId, scope, dateKey, Number.isFinite(hour) ? hour : -1);
    }
  }

  function handleBlockPointerCancel() {
    pointerDragRef.current = null;
    setDraggingBlockId(null);
    setDragPointerPos(null);
    setHoverSlotKey(null);
  }

  function handleSlotClick(scope: PlannerBlockScope, dateKey: string, hour: number) {
    if (selectedBlockId) {
      void placeBlock(selectedBlockId, scope, dateKey, hour);
    }
  }

  function handleStartPlan() {
    const next = getNextBlockForPomodoro(blocks, todayKey, selectedDate);
    if (!next) {
      onNotify(ps.noBlocksToStart, 'err');
      return;
    }
    setPomodoroBlockId(next.id);
    setPomodoroOpen(true);
  }

  function handleStartSpecificBlock(block: PlannerBlock) {
    setPomodoroBlockId(block.id);
    setPomodoroOpen(true);
  }

  async function handleCompleteFromPomodoro(block: PlannerBlock) {
    await onUpdateBlock(block.id, { completed: true });
    onNotify(ps.blockCompletedCongrats, 'celebrate');
    const next = getNextBlockForPomodoro(blocks, todayKey, selectedDate, block.id);
    if (next) {
      setPomodoroBlockId(next.id);
    } else {
      setPomodoroOpen(false);
    }
  }

  function handleNextFromPomodoro() {
    const next = getNextBlockForPomodoro(blocks, todayKey, selectedDate, activePomodoroBlock?.id);
    if (next) {
      setPomodoroBlockId(next.id);
    }
  }

  function shiftViewDate(dir: -1 | 1) {
    if (viewMode === 'day') onChangeDate(addDays(selectedDate, dir));
    else if (viewMode === 'week') onChangeDate(addDays(weekStart, dir * 7));
    else if (viewMode === 'month') onChangeDate(shiftMonth(selectedDate, dir));
    else onChangeDate(`${yearInfo.year + dir}-06-15`);
  }

  const periodHeading =
    viewMode === 'day'
      ? formatEditorialDate(selectedDate, language)
      : viewMode === 'week'
      ? formatWeekRange(weekStart, language)
      : viewMode === 'month'
      ? formatMonthYear(selectedDate, language)
      : String(yearInfo.year);

  function renderBlockCard(block: PlannerBlock, compact = false) {
    const c = getBlockColorClasses(block.color);
    const isPicked = selectedBlockId === block.id;
    const isDragging = draggingBlockId === block.id;

    return (
      <div
        key={block.id}
        onPointerDown={(e) => handleBlockPointerDown(e, block.id)}
        onPointerMove={handleBlockPointerMove}
        onPointerUp={handleBlockPointerUp}
        onPointerCancel={handleBlockPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          setSelectedBlockId((prev) => (prev === block.id ? null : block.id));
        }}
        className={`group rounded-md border ${c.bg} ${c.border} ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-2 text-xs'
        } cursor-grab active:cursor-grabbing transition-all select-none [-webkit-touch-callout:none] [-webkit-user-select:none] touch-none ${
          isPicked ? 'ring-2 ring-forest ring-offset-1 ring-offset-paper' : ''
        } ${isDragging ? 'opacity-35 scale-[0.98]' : block.completed ? 'opacity-60' : ''}`}
      >
        <div className="flex items-start justify-between gap-1.5">
          <div className="min-w-0 flex-1 pointer-events-none">
            <p
              className={`font-medium leading-snug truncate ${
                block.completed ? 'line-through text-ink-muted' : 'text-ink'
              }`}
            >
              {block.title}
            </p>
            <p className={`font-mono text-[10px] tabular-nums ${c.text}`}>
              {block.durationMinutes} {ps.minutesShort}
            </p>
          </div>

          <div
            className="flex items-center gap-0.5 shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => handleStartSpecificBlock(block)}
              aria-label={`${ps.pomodoroTitle}: ${block.title}`}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-forest hover:bg-forest/15 transition-colors"
            >
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => openEditModal(block)}
              aria-label={`${strings.edit}: ${block.title}`}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
            </button>
            {block.scope !== 'unplaced' ? (
              <button
                type="button"
                onClick={() => void placeBlock(block.id, 'unplaced', '', -1)}
                title={ps.unschedule}
                aria-label={`${ps.unschedule}: ${block.title}`}
                className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <Undo2 className="w-3 h-3" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setConfirmDeleteBlock(block)}
              aria-label={`${strings.delete}: ${block.title}`}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-muted hover:text-rust hover:bg-rust-tint transition-colors"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>
        {!compact && block.completed ? (
          <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-forest font-mono pointer-events-none">
            <Check className="w-3 h-3" aria-hidden="true" />
            <span>{ps.completeBlock}</span>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-10 py-6 md:py-10 pb-24 md:pb-16">
      {/* Masthead with prominent Start Plan + Create Block buttons */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-paper-rule">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-1.5">{ps.pageSubtitle}</p>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink">
            {ps.pageTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleStartPlan}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>{ps.startPlan}</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-paper-sheet text-ink border border-paper-rule text-sm font-medium rounded-md hover:bg-paper-soft transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{ps.createBlock}</span>
          </button>
        </div>
      </div>

      {/* View Mode Switcher + Date Nav */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-5 border-b border-paper-rule-soft">
        <div className="inline-flex items-center gap-1 p-1 bg-paper-soft rounded-md border border-paper-rule-soft self-start">
          {(
            [
              { id: 'day', label: ps.viewDay },
              { id: 'week', label: ps.viewWeek },
              { id: 'month', label: ps.viewMonth },
              { id: 'year', label: ps.viewYear },
            ] as { id: PlannerViewMode; label: string }[]
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`min-h-[34px] px-3.5 py-1.5 text-xs rounded transition-colors whitespace-nowrap ${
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

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            aria-label={strings.prevDay}
            onClick={() => shiftViewDate(-1)}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="font-display text-lg font-medium text-ink min-w-[160px] text-center">
            {periodHeading}
          </span>
          <button
            type="button"
            aria-label={strings.nextDay}
            onClick={() => shiftViewDate(1)}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-paper-rule bg-paper-sheet text-ink-secondary hover:text-ink hover:bg-paper-soft"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
          {selectedDate !== todayKey ? (
            <button
              type="button"
              onClick={() => onChangeDate(todayKey)}
              className="ms-1 px-2.5 min-h-[36px] text-xs text-forest hover:underline underline-offset-4 whitespace-nowrap"
            >
              {ps.todayBtn}
            </button>
          ) : null}
        </div>
      </div>

      {/* Selected-for-tap-placement banner */}
      {selectedBlockId ? (
        <div className="mt-4 px-4 py-2.5 rounded-md bg-forest-tint border border-forest/35 flex items-center justify-between gap-3 text-xs text-forest">
          <span className="font-medium">{ps.selectedBlockHint}</span>
          <button
            type="button"
            onClick={() => setSelectedBlockId(null)}
            className="underline underline-offset-2 whitespace-nowrap"
          >
            {ps.cancelSelection}
          </button>
        </div>
      ) : null}

      {/* Main layout: Block Tray + Active Calendar View */}
      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 mt-6">
        {/* Left/Top Block Tray (draggable pool) */}
        <aside
          data-drop-scope="unplaced"
          data-drop-date=""
          data-drop-hour="-1"
          data-drop-key="tray"
          className={`lg:col-span-3 bg-paper-sheet border rounded-lg p-4 space-y-3 self-start transition-colors ${
            hoverSlotKey === 'tray' ? 'border-forest bg-forest-tint/40' : 'border-paper-rule'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-mono text-ink-muted">{ps.blockTrayTitle}</h2>
            <span className="text-[11px] font-mono text-ink-muted tabular-nums">
              {unplacedBlocks.length}
            </span>
          </div>

          <p className="text-[11px] text-ink-muted leading-relaxed">{ps.dragOrTapHint}</p>

          {unplacedBlocks.length === 0 ? (
            <div className="border border-dashed border-paper-rule rounded-md p-3 text-xs text-ink-muted leading-relaxed">
              {ps.blockTrayEmpty}
            </div>
          ) : (
            <div className="space-y-2">{unplacedBlocks.map((b) => renderBlockCard(b))}</div>
          )}

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 text-xs font-medium text-forest bg-paper border border-dashed border-forest/45 rounded-md hover:bg-forest-tint transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ps.createBlock}</span>
          </button>
        </aside>

        {/* Calendar Content */}
        <section className="lg:col-span-9 min-w-0">
          {viewMode === 'day' ? (
            <div className="bg-paper-sheet border border-paper-rule rounded-lg overflow-hidden">
              {/* Flexible un-timed day blocks */}
              <div
                data-drop-scope="day"
                data-drop-date={selectedDate}
                data-drop-hour="-1"
                data-drop-key={`day-flex-${selectedDate}`}
                onClick={() => handleSlotClick('day', selectedDate, -1)}
                className={`p-3.5 border-b border-paper-rule transition-colors ${
                  hoverSlotKey === `day-flex-${selectedDate}` ? 'bg-forest-tint' : 'bg-paper-soft/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-mono text-ink-muted">{ps.allDayFlexible}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCreateModal({ scope: 'day', dateKey: selectedDate, hour: -1 });
                    }}
                    className="text-[11px] text-forest hover:underline underline-offset-2"
                  >
                    + {ps.createBlock}
                  </button>
                </div>
                {dailyFlexibleBlocks.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {dailyFlexibleBlocks.map((b) => renderBlockCard(b))}
                  </div>
                ) : selectedBlockId ? (
                  <p className="text-[11px] text-forest">{ps.dropHere}</p>
                ) : null}
              </div>

              {/* 24-hour schedule rows */}
              <div ref={dayScrollRef} className="max-h-[62vh] overflow-y-auto divide-y divide-paper-rule-soft">
                {HOURS.map((hour) => {
                  const slotKey = `day-${selectedDate}-${hour}`;
                  const items = blocksForHour(hour);
                  const isHover = hoverSlotKey === slotKey;

                  return (
                    <div
                      key={hour}
                      data-hour={hour}
                      data-drop-scope="day"
                      data-drop-date={selectedDate}
                      data-drop-hour={String(hour)}
                      data-drop-key={slotKey}
                      onClick={() => handleSlotClick('day', selectedDate, hour)}
                      className={`min-h-[58px] px-3 py-2 flex items-start gap-3 transition-colors ${
                        isHover
                          ? 'bg-forest-tint'
                          : selectedBlockId
                          ? 'hover:bg-forest-tint/40 cursor-pointer'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreateModal({ scope: 'day', dateKey: selectedDate, hour });
                        }}
                        className="w-16 shrink-0 pt-1 text-start font-mono text-xs text-ink-muted hover:text-forest tabular-nums"
                      >
                        {formatHourSlot(hour, clockFormat)}
                      </button>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        {items.map((b) => renderBlockCard(b))}
                        {items.length === 0 && (isHover || selectedBlockId) ? (
                          <div className="h-9 rounded border border-dashed border-forest/40 flex items-center px-3 text-[11px] text-forest">
                            {ps.dropHere}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : viewMode === 'week' ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {weekDates.map((d) => {
                const slotKey = `week-${d}`;
                const dayBlocks = blocksForDay(d);
                const minsTotal = getPlannerBlockMinutesTotal(dayBlocks);
                const isToday = d === todayKey;
                const isHover = hoverSlotKey === slotKey;

                return (
                  <div
                    key={d}
                    data-drop-scope="week"
                    data-drop-date={d}
                    data-drop-hour="-1"
                    data-drop-key={slotKey}
                    onClick={() => handleSlotClick('week', d, -1)}
                    className={`min-h-[168px] rounded-lg border p-3 flex flex-col gap-2 transition-colors ${
                      isHover
                        ? 'border-forest bg-forest-tint'
                        : isToday
                        ? 'border-forest/45 bg-paper-sheet'
                        : 'border-paper-rule bg-paper-sheet'
                    } ${selectedBlockId ? 'cursor-pointer hover:border-forest' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-paper-rule-soft">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onChangeDate(d);
                          setViewMode('day');
                        }}
                        className="text-start group"
                      >
                        <p className={`text-[11px] font-mono ${isToday ? 'text-forest' : 'text-ink-muted'}`}>
                          {getShortDayLabel(d, language)}
                        </p>
                        <p className="font-display text-lg font-medium text-ink group-hover:text-forest transition-colors leading-tight">
                          {getDayNumber(d)}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={ps.createBlock}
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreateModal({ scope: 'week', dateKey: d, hour: -1 });
                        }}
                        className="w-7 h-7 inline-flex items-center justify-center rounded text-ink-muted hover:text-forest hover:bg-forest-tint"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="space-y-1.5 flex-1">
                      {dayBlocks.map((b) => renderBlockCard(b, true))}
                      {dayBlocks.length === 0 && (isHover || selectedBlockId) ? (
                        <div className="py-3 px-2 rounded border border-dashed border-forest/40 text-[11px] text-forest text-center">
                          {ps.dropHere}
                        </div>
                      ) : null}
                    </div>

                    {minsTotal > 0 ? (
                      <p className="text-[10px] font-mono text-ink-muted tabular-nums pt-1 border-t border-paper-rule-soft">
                        {minsTotal} {ps.minutesShort} · {dayBlocks.length} {ps.plannedBlocksCount}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'month' ? (
            <div className="space-y-4">
              <div className="bg-paper-sheet border border-paper-rule rounded-lg overflow-hidden">
                <div className="grid grid-cols-7 border-b border-paper-rule bg-paper-soft">
                  {[1, 2, 3, 4, 5, 6, 0].map((dow) => (
                    <div
                      key={dow}
                      className="py-2 text-center text-[11px] font-mono text-ink-muted"
                    >
                      {strings.dayShorts[dow]}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 divide-x divide-y divide-paper-rule-soft rtl:divide-x-reverse">
                  {monthCells.map(({ dateKey, inCurrentMonth }) => {
                    const slotKey = `month-${dateKey}`;
                    const dayBlocks = blocksForDay(dateKey);
                    const isToday = dateKey === todayKey;
                    const isSelectedDay = dateKey === selectedDate;
                    const isHover = hoverSlotKey === slotKey;

                    return (
                      <div
                        key={dateKey}
                        data-drop-scope="month"
                        data-drop-date={dateKey}
                        data-drop-hour="-1"
                        data-drop-key={slotKey}
                        onClick={() => {
                          if (selectedBlockId) {
                            handleSlotClick('month', dateKey, -1);
                          }
                          onChangeDate(dateKey);
                        }}
                        className={`min-h-[82px] sm:min-h-[96px] md:min-h-[110px] p-1.5 flex flex-col gap-1 transition-colors cursor-pointer ${
                          isHover
                            ? 'bg-forest-tint'
                            : isSelectedDay
                            ? 'bg-forest-tint/35 ring-1 ring-inset ring-forest/50'
                            : !inCurrentMonth
                            ? 'bg-paper-soft/45 opacity-60'
                            : 'bg-paper-sheet hover:bg-paper-soft/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`w-6 h-6 rounded-full text-[11px] font-mono tabular-nums flex items-center justify-center ${
                              isToday
                                ? 'bg-forest text-white font-semibold'
                                : isSelectedDay
                                ? 'bg-ink text-paper font-semibold'
                                : 'text-ink'
                            }`}
                          >
                            {getDayNumber(dateKey)}
                          </span>
                          {dayBlocks.length > 0 ? (
                            <span className="text-[10px] font-mono text-ink-muted tabular-nums hidden sm:inline">
                              {getPlannerBlockMinutesTotal(dayBlocks)}{ps.minutesShort}
                            </span>
                          ) : null}
                        </div>

                        {/* Compact non-cramped block chips inside the 7-column grid */}
                        <div className="space-y-1 flex-1 overflow-hidden">
                          {dayBlocks.slice(0, 3).map((b) => {
                            const bc = getBlockColorClasses(b.color);
                            return (
                              <div
                                key={b.id}
                                className={`flex items-center gap-1 px-1 py-0.5 rounded border ${bc.bg} ${bc.border} min-w-0 ${
                                  b.completed ? 'opacity-55' : ''
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${bc.dot}`} aria-hidden="true" />
                                <span
                                  className={`text-[10px] leading-tight truncate hidden sm:inline ${
                                    b.completed ? 'line-through text-ink-muted' : 'text-ink'
                                  }`}
                                >
                                  {b.title}
                                </span>
                              </div>
                            );
                          })}
                          {dayBlocks.length > 3 ? (
                            <p className="text-[10px] font-mono text-ink-muted px-0.5 leading-none">
                              +{dayBlocks.length - 3}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dedicated roomy detail panel for the selected month day */}
              {(() => {
                const selectedDayBlocks = blocksForDay(selectedDate);
                const selectedMins = getPlannerBlockMinutesTotal(selectedDayBlocks);
                return (
                  <div className="bg-paper-sheet border border-paper-rule rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-paper-rule-soft">
                      <div>
                        <h3 className="font-display text-lg font-medium text-ink">
                          {formatEditorialDate(selectedDate, language)}
                        </h3>
                        <p className="text-xs font-mono text-ink-muted tabular-nums">
                          {selectedDayBlocks.length} {ps.plannedBlocksCount}
                          {selectedMins > 0 ? ` · ${selectedMins} ${ps.minutesShort}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCreateModal({ scope: 'month', dateKey: selectedDate, hour: -1 })}
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-medium text-forest border border-forest/35 bg-forest-tint/60 rounded-md hover:bg-forest hover:text-white transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{ps.createBlock}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('day')}
                          className="min-h-[34px] px-3 text-xs text-ink-secondary border border-paper-rule bg-paper rounded-md hover:bg-paper-soft transition-colors"
                        >
                          {cs.openDayView}
                        </button>
                      </div>
                    </div>

                    {selectedDayBlocks.length === 0 ? (
                      <p className="text-xs text-ink-muted py-3">{ps.blockTrayEmpty}</p>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {selectedDayBlocks.map((b) => renderBlockCard(b))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Yearly toggle: Months (12) vs Weeks (52) */}
              <div className="inline-flex items-center gap-1 p-1 bg-paper-soft rounded-md border border-paper-rule-soft">
                <button
                  type="button"
                  onClick={() => setYearSubMode('months')}
                  className={`min-h-[32px] px-3.5 text-xs rounded transition-colors ${
                    yearSubMode === 'months'
                      ? 'bg-paper-sheet text-ink font-medium border border-paper-rule'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {ps.yearMonthsTab} (12)
                </button>
                <button
                  type="button"
                  onClick={() => setYearSubMode('weeks')}
                  className={`min-h-[32px] px-3.5 text-xs rounded transition-colors ${
                    yearSubMode === 'weeks'
                      ? 'bg-paper-sheet text-ink font-medium border border-paper-rule'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {ps.yearWeeksTab} (52)
                </button>
              </div>

              {yearSubMode === 'months' ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {yearMonths.map(({ monthIndex, startKey }) => {
                    const slotKey = `yearMonth-${startKey}`;
                    const items = blocksForYearMonth(startKey);
                    const dailyCount = countDailyBlocksInMonth(yearInfo.year, monthIndex);
                    const isHover = hoverSlotKey === slotKey;

                    return (
                      <div
                        key={startKey}
                        data-drop-scope="yearMonth"
                        data-drop-date={startKey}
                        data-drop-hour="-1"
                        data-drop-key={slotKey}
                        onClick={() => handleSlotClick('yearMonth', startKey, -1)}
                        className={`min-h-[138px] rounded-lg border p-3.5 flex flex-col gap-2 transition-colors ${
                          isHover ? 'border-forest bg-forest-tint' : 'border-paper-rule bg-paper-sheet'
                        } ${selectedBlockId ? 'cursor-pointer hover:border-forest' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-paper-rule-soft">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onChangeDate(startKey);
                              setViewMode('month');
                            }}
                            className="font-display text-base font-medium text-ink hover:text-forest transition-colors"
                          >
                            {getMonthName(monthIndex, language)}
                          </button>
                          <div className="flex items-center gap-1.5">
                            {dailyCount > 0 ? (
                              <span className="text-[10px] font-mono text-ink-muted tabular-nums">
                                {dailyCount} {ps.plannedBlocksCount}
                              </span>
                            ) : null}
                            <button
                              type="button"
                              aria-label={ps.createBlock}
                              onClick={(e) => {
                                e.stopPropagation();
                                openCreateModal({ scope: 'yearMonth', dateKey: startKey, hour: -1 });
                              }}
                              className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-muted hover:text-forest"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5 flex-1">
                          {items.map((b) => renderBlockCard(b, true))}
                          {items.length === 0 && (isHover || selectedBlockId) ? (
                            <div className="py-3 rounded border border-dashed border-forest/40 text-[11px] text-forest text-center">
                              {ps.dropHere}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {yearWeeks.map(({ weekNumber, startKey, endKey }) => {
                    const slotKey = `yearWeek-${startKey}`;
                    const items = blocksForYearWeek(startKey);
                    const dailyCount = countDailyBlocksInWeek(startKey, endKey);
                    const isHover = hoverSlotKey === slotKey;

                    return (
                      <div
                        key={startKey}
                        data-drop-scope="yearWeek"
                        data-drop-date={startKey}
                        data-drop-hour="-1"
                        data-drop-key={slotKey}
                        onClick={() => handleSlotClick('yearWeek', startKey, -1)}
                        className={`min-h-[108px] rounded-lg border p-2.5 flex flex-col gap-1.5 transition-colors ${
                          isHover ? 'border-forest bg-forest-tint' : 'border-paper-rule bg-paper-sheet'
                        } ${selectedBlockId ? 'cursor-pointer hover:border-forest' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-1 pb-1 border-b border-paper-rule-soft">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onChangeDate(startKey);
                              setViewMode('week');
                            }}
                            className="text-start group"
                          >
                            <p className="font-mono text-[11px] font-medium text-ink group-hover:text-forest">
                              {ps.weekPrefix} {weekNumber}
                            </p>
                            <p className="text-[10px] text-ink-muted">
                              {formatDayMonth(startKey, language)}
                            </p>
                          </button>
                          <div className="flex items-center gap-1">
                            {dailyCount > 0 ? (
                              <span className="text-[10px] font-mono text-ink-muted tabular-nums">
                                {dailyCount}
                              </span>
                            ) : null}
                            <button
                              type="button"
                              aria-label={ps.createBlock}
                              onClick={(e) => {
                                e.stopPropagation();
                                openCreateModal({ scope: 'yearWeek', dateKey: startKey, hour: -1 });
                              }}
                              className="w-5 h-5 inline-flex items-center justify-center rounded text-ink-muted hover:text-forest"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1 flex-1">
                          {items.map((b) => renderBlockCard(b, true))}
                          {items.length === 0 && (isHover || selectedBlockId) ? (
                            <p className="text-[10px] text-forest text-center py-2">{ps.dropHere}</p>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit Block Modal */}
      {formOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={handleSubmitBlock}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-paper-sheet border border-paper-rule rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-medium text-ink">
                {editingBlock ? ps.editBlock : ps.createBlock}
              </h2>
              <button
                type="button"
                aria-label={strings.close}
                onClick={() => setFormOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label htmlFor="block-title-input" className="block text-sm font-medium text-ink mb-1.5">
                {ps.blockTitleLabel}
              </label>
              <input
                id="block-title-input"
                type="text"
                autoFocus
                maxLength={LIMITS.TITLE_MAX}
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={ps.blockTitlePlaceholder}
                className="w-full min-h-[44px] px-3.5 bg-paper border border-paper-rule rounded-md text-sm text-ink focus:outline-none focus:border-forest"
              />
            </div>

            <div>
              <label htmlFor="block-duration-input" className="block text-sm font-medium text-ink mb-1.5">
                {ps.durationLabel}
              </label>
              <div className="flex items-center gap-2 mb-2">
                <input
                  id="block-duration-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  value={draftDuration}
                  onChange={(e) => setDraftDuration(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                  className="w-24 min-h-[42px] px-3 text-center font-mono text-sm tabular-nums bg-paper border border-paper-rule rounded-md text-ink focus:outline-none focus:border-forest"
                />
                <span className="text-xs font-mono text-ink-muted">{ps.minutesShort}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BLOCK_DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDraftDuration(String(preset))}
                    className={`min-h-[32px] px-2.5 text-xs font-mono rounded border transition-colors tabular-nums ${
                      draftDuration === String(preset)
                        ? 'bg-ink text-paper border-ink'
                        : 'bg-paper text-ink-secondary border-paper-rule hover:border-forest'
                    }`}
                  >
                    {preset} {ps.minutesShort}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-ink mb-2">{ps.colorLabel}</p>
              <div className="grid grid-cols-4 gap-2">
                {VALID_PLANNER_COLORS.map((col) => {
                  const cs = getBlockColorClasses(col);
                  const active = draftColor === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setDraftColor(col)}
                      className={`min-h-[38px] px-2 rounded-md border flex items-center justify-center gap-1.5 text-xs transition-colors ${
                        active
                          ? `${cs.bg} ${cs.border} ${cs.text} font-medium ring-1 ring-forest`
                          : 'bg-paper border-paper-rule text-ink-secondary hover:bg-paper-soft'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${cs.dot}`} aria-hidden="true" />
                      <span className="truncate">{ps.colors[col]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {formError ? (
              <p role="alert" className="text-xs text-rust bg-rust-tint border border-rust/25 px-3 py-2 rounded-md">
                {formError}
              </p>
            ) : null}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[42px] px-4 text-sm text-ink-secondary border border-paper-rule bg-paper rounded-md hover:bg-paper-soft"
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
      ) : null}

      {/* Delete Block Confirmation */}
      {confirmDeleteBlock ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDeleteBlock(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-paper-sheet border border-paper-rule rounded-lg p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-ink">
              {ps.confirmDeleteBlock}
            </h2>
            <p className="text-sm text-ink-secondary">{confirmDeleteBlock.title}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteBlock(null)}
                className="min-h-[40px] px-4 text-sm text-ink-secondary border border-paper-rule bg-paper rounded-md"
              >
                {strings.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDeleteBlock;
                  setConfirmDeleteBlock(null);
                  await onDeleteBlock(target.id);
                }}
                className="min-h-[40px] px-4 text-sm font-medium text-white bg-rust rounded-md hover:opacity-90"
              >
                {strings.delete}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Duration Overflow Warning Modal */}
      {overflowWarning ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overflow-warning-title"
          onClick={() => setOverflowWarning(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-paper-sheet border border-amber-500/45 rounded-xl p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id="overflow-warning-title"
                  className="font-display text-lg font-medium text-ink"
                >
                  {cs.overflowTitle}
                </h2>
                {overflowWarning.info.slotLabel ? (
                  <p className="font-mono text-xs text-ink-muted mt-0.5">
                    {overflowWarning.info.slotLabel}
                  </p>
                ) : null}
              </div>
            </div>

            <p className="text-sm text-ink-secondary leading-relaxed">
              {cs.overflowBody(
                overflowWarning.info.blockTitle,
                overflowWarning.info.totalMinutes,
                overflowWarning.info.capacityMinutes,
                ps.minutesShort
              )}
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  const target = overflowWarning;
                  setOverflowWarning(null);
                  await onUpdateBlock(target.info.blockId, target.previous);
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 text-sm font-medium text-ink border border-paper-rule bg-paper rounded-md hover:bg-paper-soft transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{cs.overflowUndo}</span>
              </button>
              <button
                type="button"
                onClick={() => setOverflowWarning(null)}
                className="min-h-[40px] px-4 text-sm font-medium text-stone-950 bg-amber-500 rounded-md hover:bg-amber-400 transition-colors"
              >
                {cs.overflowAcknowledge}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Floating drag ghost card */}
      {draggingBlockId && dragPointerPos ? (() => {
        const ghost = blocks.find((b) => b.id === draggingBlockId);
        if (!ghost) return null;
        const gc = getBlockColorClasses(ghost.color);
        return (
          <div
            aria-hidden="true"
            style={{
              left: 0,
              top: 0,
              transform: `translate(${dragPointerPos.x - 80}px, ${dragPointerPos.y - 26}px)`,
            }}
            className={`fixed z-[60] pointer-events-none w-48 rounded-md border ${gc.bg} ${gc.border} px-3 py-2 shadow-xl opacity-95`}
          >
            <p className="text-xs font-medium text-ink truncate">{ghost.title}</p>
            <p className={`font-mono text-[10px] tabular-nums ${gc.text}`}>
              {ghost.durationMinutes} {ps.minutesShort}
            </p>
          </div>
        );
      })() : null}

      {/* Pomodoro Timer Modal */}
      <PomodoroModal
        open={pomodoroOpen}
        block={activePomodoroBlock}
        hasNextBlock={hasNextForPomodoro}
        ps={ps}
        strings={strings}
        onClose={() => setPomodoroOpen(false)}
        onCompleteBlock={handleCompleteFromPomodoro}
        onNextBlock={handleNextFromPomodoro}
      />
    </div>
  );
}
