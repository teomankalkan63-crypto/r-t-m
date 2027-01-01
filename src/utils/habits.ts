import {
  TIME_OF_DAY_ORDER,
  type Habit,
  type HabitLog,
  type SuggestedHabitTemplate,
  type TimeOfDay,
  type WeeklyReviewRequestPayload,
} from '../types';
import type { LanguageCode, ReviewIncludedHabit, ReviewPeriod } from '../types';
import { addDays, getDatesInRange, getDayOfWeek, getShortDayLabel, getWeekDates, getYearRange } from './dates';
import { makeLogId } from './validation';

export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  if (habit.archived || habit.inTrash) return false;
  return habit.frequencyDays.includes(getDayOfWeek(dateKey));
}

export function getLogForHabitDate(
  logsMap: Record<string, HabitLog>,
  habitId: string,
  dateKey: string
): HabitLog | undefined {
  return logsMap[makeLogId(habitId, dateKey)];
}

export function getHabitCompletionRatio(habit: Habit, log?: HabitLog): number {
  if (!log) return 0;
  if (habit.trackingType === 'boolean') {
    return log.completed ? 1 : 0;
  }
  if (habit.targetValue <= 0) return log.completed ? 1 : 0;
  if (log.completed && log.value >= habit.targetValue) return 1;
  return Math.min(1, Math.max(0, log.value / habit.targetValue));
}

export function isHabitCompleted(habit: Habit, log?: HabitLog): boolean {
  if (!log) return false;
  if (habit.trackingType === 'boolean') return log.completed;
  return log.completed || log.value >= habit.targetValue;
}

export function computeNextNumericValue(
  habit: Habit,
  currentValue: number,
  delta: number
): { value: number; completed: boolean } {
  const nextRaw = Math.max(0, Math.round((currentValue + delta) * 100) / 100);
  const capped = Math.min(1000000, nextRaw);
  return {
    value: capped,
    completed: capped >= habit.targetValue,
  };
}

/**
 * Seçili tarihe kadar (dahil) geriye doğru frekansa duyarlı mevcut seri hesabı.
 * Bugün henüz işaretlenmediyse seriyi hemen sıfırlamaz; bir önceki planlı günden saymaya devam eder.
 */
export function calculateCurrentStreak(
  habit: Habit,
  logsMap: Record<string, HabitLog>,
  referenceDateKey: string,
  maxLookbackDays = 180
): number {
  if (habit.frequencyDays.length === 0) return 0;

  let streak = 0;
  let checkedReferenceDay = false;

  for (let i = 0; i < maxLookbackDays; i++) {
    const dateKey = addDays(referenceDateKey, -i);
    if (!habit.frequencyDays.includes(getDayOfWeek(dateKey))) {
      continue;
    }

    const log = getLogForHabitDate(logsMap, habit.id, dateKey);
    const done = isHabitCompleted(habit, log);

    if (!checkedReferenceDay && i === 0) {
      checkedReferenceDay = true;
      if (done) {
        streak += 1;
      }
      // Referans gün henüz tamamlanmadıysa hemen kırma, önceki planlı günü kontrol et
      continue;
    }

    if (done) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

export function calculateLongestStreak(
  habit: Habit,
  logsMap: Record<string, HabitLog>,
  endDateKey: string,
  lookbackDays = 120
): number {
  if (habit.frequencyDays.length === 0) return 0;
  let longest = 0;
  let current = 0;

  for (let i = lookbackDays - 1; i >= 0; i--) {
    const dateKey = addDays(endDateKey, -i);
    if (!habit.frequencyDays.includes(getDayOfWeek(dateKey))) {
      continue;
    }
    const done = isHabitCompleted(habit, getLogForHabitDate(logsMap, habit.id, dateKey));
    if (done) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 0;
    }
  }

  return longest;
}

export interface DailySummary {
  date: string;
  scheduledCount: number;
  completedCount: number;
  ratioSum: number;
  ratePercent: number;
}

export function calculateDailySummary(
  habits: Habit[],
  logsMap: Record<string, HabitLog>,
  dateKey: string
): DailySummary {
  const scheduled = habits.filter((h) => isHabitScheduledOnDate(h, dateKey));
  if (scheduled.length === 0) {
    return { date: dateKey, scheduledCount: 0, completedCount: 0, ratioSum: 0, ratePercent: 0 };
  }

  let completedCount = 0;
  let ratioSum = 0;

  for (const habit of scheduled) {
    const log = getLogForHabitDate(logsMap, habit.id, dateKey);
    if (isHabitCompleted(habit, log)) completedCount += 1;
    ratioSum += getHabitCompletionRatio(habit, log);
  }

  return {
    date: dateKey,
    scheduledCount: scheduled.length,
    completedCount,
    ratioSum,
    ratePercent: Math.round((ratioSum / scheduled.length) * 100),
  };
}

export function groupHabitsByTimeOfDay(habits: Habit[]): { slot: TimeOfDay; items: Habit[] }[] {
  const sorted = [...habits].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'tr'));
  return TIME_OF_DAY_ORDER.map((slot) => ({
    slot,
    items: sorted.filter((h) => h.timeOfDay === slot),
  })).filter((group) => group.items.length > 0);
}

export function buildWeeklyReviewPayload(
  habits: Habit[],
  logsMap: Record<string, HabitLog>,
  weekStartKey: string,
  reflectionNote: string,
  referenceTodayKey: string
): WeeklyReviewRequestPayload {
  return buildPeriodReviewPayload(
    habits,
    logsMap,
    'weekly',
    weekStartKey,
    reflectionNote,
    referenceTodayKey
  );
}

export function buildPeriodReviewPayload(
  habits: Habit[],
  logsMap: Record<string, HabitLog>,
  period: ReviewPeriod,
  referenceDateKey: string,
  reflectionNote: string,
  referenceTodayKey: string,
  includedHabitIds?: string[],
  language: LanguageCode = 'tr'
): WeeklyReviewRequestPayload & { includedHabitSummaries: ReviewIncludedHabit[] } {
  const activePool = habits.filter((h) => !h.archived && !h.inTrash);
  const selectedHabits =
    includedHabitIds && includedHabitIds.length > 0
      ? activePool.filter((h) => includedHabitIds.includes(h.id))
      : activePool;

  let periodStart = referenceDateKey;
  let periodEnd = referenceDateKey;
  let periodDates: string[] = [referenceDateKey];

  if (period === 'weekly') {
    periodDates = getWeekDates(referenceDateKey);
    periodStart = periodDates[0];
    periodEnd = periodDates[6];
  } else if (period === 'yearly') {
    const yr = getYearRange(referenceDateKey);
    periodStart = yr.start;
    periodEnd = yr.end <= referenceTodayKey ? yr.end : referenceTodayKey;
    if (periodEnd < periodStart) periodEnd = periodStart;
    periodDates = getDatesInRange(periodStart, periodEnd);
  }

  let totalScheduled = 0;
  let totalCompleted = 0;
  let totalRatio = 0;

  const dailyRates =
    period === 'yearly'
      ? []
      : periodDates.map((date) => {
          const summary = calculateDailySummary(selectedHabits, logsMap, date);
          totalScheduled += summary.scheduledCount;
          totalCompleted += summary.completedCount;
          totalRatio += summary.ratioSum;
          return {
            date,
            dayLabel: getShortDayLabel(date),
            rate: summary.ratePercent,
            completed: summary.completedCount,
            scheduled: summary.scheduledCount,
          };
        });

  if (period === 'yearly') {
    for (const date of periodDates) {
      const summary = calculateDailySummary(selectedHabits, logsMap, date);
      totalScheduled += summary.scheduledCount;
      totalCompleted += summary.completedCount;
      totalRatio += summary.ratioSum;
    }
  }

  const habitStats = selectedHabits.map((habit) => {
    let scheduledDays = 0;
    let completedDays = 0;
    let ratioSum = 0;
    let totalValueLogged = 0;

    for (const date of periodDates) {
      if (!isHabitScheduledOnDate(habit, date)) continue;
      scheduledDays += 1;
      const log = getLogForHabitDate(logsMap, habit.id, date);
      if (isHabitCompleted(habit, log)) completedDays += 1;
      ratioSum += getHabitCompletionRatio(habit, log);
      totalValueLogged += log?.value ?? 0;
    }

    return {
      title: habit.title,
      category: habit.category,
      trackingType: habit.trackingType,
      targetValue: habit.targetValue,
      unit: habit.unit,
      scheduledDays,
      completedDays,
      averageRatio: scheduledDays > 0 ? Math.round((ratioSum / scheduledDays) * 100) : 0,
      currentStreak: calculateCurrentStreak(habit, logsMap, referenceTodayKey),
      totalValueLogged: Math.round(totalValueLogged * 100) / 100,
    };
  });

  const includedHabitSummaries: ReviewIncludedHabit[] = habitStats.map((h) => ({
    title: h.title,
    loggedText:
      h.trackingType === 'numeric'
        ? `${h.totalValueLogged} ${h.unit}`.trim()
        : `${h.completedDays}/${h.scheduledDays}`,
    ratio: h.averageRatio,
  }));

  const completionRate = totalScheduled > 0 ? Math.round((totalRatio / totalScheduled) * 100) : 0;

  return {
    period,
    language,
    weekStart: periodStart,
    weekEnd: periodEnd,
    completionRate,
    totalScheduled,
    totalCompleted,
    reflectionNote: reflectionNote.trim().slice(0, 1200),
    habits: habitStats,
    dailyRates,
    includedHabitSummaries,
  };
}

export function formatReviewShareText(params: {
  title: string;
  dateLabel: string;
  completionRate: number;
  quote: string;
  includedHabits?: ReviewIncludedHabit[];
}): string {
  const lines = [
    `Ritim — ${params.title}`,
    `${params.dateLabel} · %${params.completionRate}`,
    '',
    `"${params.quote}"`,
  ];
  if (params.includedHabits && params.includedHabits.length > 0) {
    lines.push('');
    for (const h of params.includedHabits) {
      lines.push(`• ${h.title}: ${h.loggedText} (%${h.ratio})`);
    }
  }
  return lines.join('\n');
}

export function isEveryDay(days: number[]): boolean {
  const unique = new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6));
  return unique.size === 7;
}

export function formatFrequencySummary(days: number[]): string {
  const unique = Array.from(new Set(days)).sort((a, b) => a - b);
  if (unique.length === 7) return 'Her gün';
  const weekdays = [1, 2, 3, 4, 5];
  if (unique.length === 5 && weekdays.every((d) => unique.includes(d))) return 'Hafta içi';
  const weekend = [0, 6];
  if (unique.length === 2 && weekend.every((d) => unique.includes(d))) return 'Hafta sonu';
  const labels = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => unique.includes(d));
  return ordered.map((d) => labels[d]).join(', ');
}

export const STARTER_TEMPLATES: SuggestedHabitTemplate[] = [
  {
    title: 'Sabah su içme',
    description: 'Güne iki büyük bardak su ile başla, gün boyu tamamla.',
    category: 'Saglik',
    timeOfDay: 'anytime',
    trackingType: 'numeric',
    targetValue: 2000,
    stepValue: 250,
    unit: 'ml',
    frequencyDays: [1, 2, 3, 4, 5, 6, 0],
  },
  {
    title: 'Kitap okuma',
    description: 'Ekransız en az yarım saat odaklanmış okuma.',
    category: 'Zihin',
    timeOfDay: 'evening',
    trackingType: 'numeric',
    targetValue: 30,
    stepValue: 10,
    unit: 'dk',
    frequencyDays: [1, 2, 3, 4, 5, 6, 0],
  },
  {
    title: 'Açık havada yürüyüş',
    description: 'Gün ışığında kısa bir nefes ve hareket molası.',
    category: 'Saglik',
    timeOfDay: 'afternoon',
    trackingType: 'boolean',
    targetValue: 1,
    stepValue: 1,
    unit: '',
    frequencyDays: [1, 2, 3, 4, 5],
  },
  {
    title: 'Günün üç önceliği',
    description: 'Masaya oturmadan önce günün önemli üç işini deftere yaz.',
    category: 'Uretkenlik',
    timeOfDay: 'morning',
    trackingType: 'boolean',
    targetValue: 1,
    stepValue: 1,
    unit: '',
    frequencyDays: [1, 2, 3, 4, 5],
  },
  {
    title: 'Yatmadan önce ekran molası',
    description: 'Uykudan 45 dakika önce telefonu oda dışında bırak.',
    category: 'Kisisel',
    timeOfDay: 'evening',
    trackingType: 'boolean',
    targetValue: 1,
    stepValue: 1,
    unit: '',
    frequencyDays: [1, 2, 3, 4, 5, 6, 0],
  },
];
