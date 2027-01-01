import type { ClockFormat, PlannerBlock, PlannerBlockColor } from '../types';

export const POMODORO_PRESETS = [15, 25, 45, 50, 60] as const;
export const BLOCK_DURATION_PRESETS = [15, 25, 45, 60, 90, 120] as const;

export function formatHourSlot(hour: number, clockFormat: ClockFormat): string {
  const safe = Math.min(23, Math.max(0, Math.floor(hour)));
  if (clockFormat === '24h') {
    return `${String(safe).padStart(2, '0')}:00`;
  }
  const period = safe >= 12 ? 'PM' : 'AM';
  const h12 = safe % 12 === 0 ? 12 : safe % 12;
  return `${h12}:00 ${period}`;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function clampPomodoroMinutes(value: number): number {
  if (!Number.isFinite(value)) return 25;
  return Math.min(240, Math.max(1, Math.round(value)));
}

export function getBlockColorClasses(color: PlannerBlockColor): {
  bg: string;
  border: string;
  text: string;
  dot: string;
} {
  switch (color) {
    case 'lapis':
      return {
        bg: 'bg-lapis-tint',
        border: 'border-lapis/35',
        text: 'text-lapis',
        dot: 'bg-lapis',
      };
    case 'amber':
      return {
        bg: 'bg-amber-500/12',
        border: 'border-amber-500/40',
        text: 'text-amber-600 dark:text-amber-400',
        dot: 'bg-amber-500',
      };
    case 'rust':
      return {
        bg: 'bg-rust-tint',
        border: 'border-rust/35',
        text: 'text-rust',
        dot: 'bg-rust',
      };
    case 'forest':
    default:
      return {
        bg: 'bg-forest-tint',
        border: 'border-forest/35',
        text: 'text-forest',
        dot: 'bg-forest',
      };
  }
}

export function sortBlocksForQueue(
  blocks: PlannerBlock[],
  todayKey: string,
  selectedDate: string
): PlannerBlock[] {
  const pending = blocks.filter((b) => !b.completed);
  return [...pending].sort((a, b) => {
    const rank = (blk: PlannerBlock): number => {
      if (blk.scope === 'unplaced') return 4;
      if (blk.dateKey === selectedDate) return 0;
      if (blk.dateKey === todayKey) return 1;
      if (blk.dateKey > todayKey) return 2;
      return 3;
    };
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    const da = a.dateKey || '9999-99-99';
    const db = b.dateKey || '9999-99-99';
    if (da !== db) return da.localeCompare(db);
    const ha = a.hour >= 0 ? a.hour : 99;
    const hb = b.hour >= 0 ? b.hour : 99;
    if (ha !== hb) return ha - hb;
    return a.order - b.order || a.id.localeCompare(b.id);
  });
}

export function getNextBlockForPomodoro(
  blocks: PlannerBlock[],
  todayKey: string,
  selectedDate: string,
  excludeId?: string
): PlannerBlock | null {
  const queue = sortBlocksForQueue(blocks, todayKey, selectedDate);
  if (!excludeId) return queue[0] ?? null;
  const idx = queue.findIndex((b) => b.id === excludeId);
  if (idx >= 0 && idx + 1 < queue.length) return queue[idx + 1];
  return queue.find((b) => b.id !== excludeId) ?? null;
}

export function getPlannerBlockMinutesTotal(blocks: PlannerBlock[]): number {
  return blocks.reduce((sum, b) => sum + (b.durationMinutes || 0), 0);
}

export interface SlotOverflowInfo {
  blockId: string;
  blockTitle: string;
  slotLabel: string;
  existingMinutes: number;
  blockMinutes: number;
  totalMinutes: number;
  capacityMinutes: number;
}

/**
 * Returns overflow metadata when placing `movingBlock` exceeds the target slot's duration limit:
 * - Hourly slot (`scope === 'day'` and `hour >= 0`): 60 minutes.
 * - Day cell (`scope` in day/week/month with `dateKey` and `hour < 0`): 1440 minutes (24h).
 */
export function checkSlotDurationOverflow(
  blocks: PlannerBlock[],
  movingBlock: PlannerBlock,
  targetScope: PlannerBlock['scope'],
  targetDateKey: string,
  targetHour: number,
  slotLabel: string
): SlotOverflowInfo | null {
  if (targetScope === 'day' && targetHour >= 0 && targetDateKey) {
    const existingMinutes = blocks
      .filter(
        (b) =>
          b.id !== movingBlock.id &&
          b.scope === 'day' &&
          b.dateKey === targetDateKey &&
          b.hour === targetHour
      )
      .reduce((sum, b) => sum + (b.durationMinutes || 0), 0);
    const totalMinutes = existingMinutes + (movingBlock.durationMinutes || 0);
    if (totalMinutes > 60) {
      return {
        blockId: movingBlock.id,
        blockTitle: movingBlock.title,
        slotLabel,
        existingMinutes,
        blockMinutes: movingBlock.durationMinutes || 0,
        totalMinutes,
        capacityMinutes: 60,
      };
    }
    return null;
  }

  if (
    (targetScope === 'day' || targetScope === 'week' || targetScope === 'month') &&
    targetDateKey
  ) {
    const existingMinutes = blocks
      .filter(
        (b) =>
          b.id !== movingBlock.id &&
          (b.scope === 'day' || b.scope === 'week' || b.scope === 'month') &&
          b.dateKey === targetDateKey
      )
      .reduce((sum, b) => sum + (b.durationMinutes || 0), 0);
    const totalMinutes = existingMinutes + (movingBlock.durationMinutes || 0);
    if (totalMinutes > 1440) {
      return {
        blockId: movingBlock.id,
        blockTitle: movingBlock.title,
        slotLabel,
        existingMinutes,
        blockMinutes: movingBlock.durationMinutes || 0,
        totalMinutes,
        capacityMinutes: 1440,
      };
    }
  }

  return null;
}

