import test from 'node:test';
import assert from 'node:assert/strict';
import type { Goal, Habit, HabitLog, PlannerBlock } from '../types';
import {
  addDays,
  addOneYear,
  daysBetween,
  formatWeekRange,
  getMonthGridDates,
  getWeekDates,
  getWeekStartMonday,
  getYearMonths,
  getYearWeeks,
} from './dates';
import {
  computeInfinityPoints,
  getGoalSlotIndexForDate,
  getGoalStats,
  GOAL_SLOT_COUNT,
  nextGoalStage,
  percentToGoalStage,
} from './goals';
import {
  buildPeriodReviewPayload,
  buildWeeklyReviewPayload,
  calculateCurrentStreak,
  calculateDailySummary,
  calculateLongestStreak,
  computeNextNumericValue,
  formatFrequencySummary,
  formatReviewShareText,
  getHabitCompletionRatio,
  isEveryDay,
  isHabitScheduledOnDate,
} from './habits';
import { getMotivationQuote, getStrings, LANGUAGE_OPTIONS } from '../i18n';
import { CLASSIC_SONGS, pickSongForDate } from './music';
import {
  checkSlotDurationOverflow,
  clampPomodoroMinutes,
  formatCountdown,
  formatHourSlot,
  getNextBlockForPomodoro,
  sortBlocksForQueue,
} from './planner';
import { getCelebrationStrings } from './celebrationI18n';
import { getPlannerStrings } from './plannerI18n';
import {
  formatReminderTime,
  from24HourTime,
  makeLogId,
  parseNumericDraft,
  sanitizeSubtasks,
  to24HourTime,
  validateHabitInput,
} from './validation';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    ownerId: 'u1',
    title: 'Kitap okuma',
    description: '',
    category: 'Zihin',
    timeOfDay: 'evening',
    trackingType: 'boolean',
    targetValue: 1,
    stepValue: 1,
    unit: '',
    frequencyDays: [1, 2, 3, 4, 5, 6, 0],
    archived: false,
    order: 0,
    ...overrides,
  };
}

function makeLog(habitId: string, date: string, completed: boolean, value = 1): HabitLog {
  return {
    ownerId: 'u1',
    habitId,
    date,
    completed,
    value,
  };
}

test('getWeekStartMonday returns Monday for Sunday and midweek dates', () => {
  assert.equal(getWeekStartMonday('2026-12-28'), '2026-12-28');
  assert.equal(getWeekStartMonday('2026-12-30'), '2026-12-28');
  assert.equal(getWeekStartMonday('2027-01-03'), '2026-12-28');
  const dates = getWeekDates('2026-12-28');
  assert.equal(dates.length, 7);
  assert.equal(dates[0], '2026-12-28');
  assert.equal(dates[6], '2027-01-03');
  assert.equal(formatWeekRange('2026-12-28'), '28 Aralık 2026 – 3 Ocak 2027');
});

test('numeric habit ratio and increment helpers compute progress cleanly', () => {
  const water = makeHabit({
    id: 'water',
    trackingType: 'numeric',
    targetValue: 2000,
    stepValue: 250,
    unit: 'ml',
  });
  assert.equal(getHabitCompletionRatio(water, undefined), 0);
  assert.equal(getHabitCompletionRatio(water, makeLog('water', '2026-12-28', false, 1000)), 0.5);
  assert.equal(getHabitCompletionRatio(water, makeLog('water', '2026-12-28', false, 2500)), 1);

  const step1 = computeNextNumericValue(water, 1750, 250);
  assert.equal(step1.value, 2000);
  assert.equal(step1.completed, true);

  const stepDown = computeNextNumericValue(water, 100, -250);
  assert.equal(stepDown.value, 0);
  assert.equal(stepDown.completed, false);
});

test('streak respects weekday-only schedule across weekends', () => {
  const weekdayHabit = makeHabit({
    id: 'walk',
    frequencyDays: [1, 2, 3, 4, 5],
  });
  const logs: Record<string, HabitLog> = {};
  for (const d of ['2026-12-23', '2026-12-24', '2026-12-25']) {
    logs[makeLogId('walk', d)] = makeLog('walk', d, true);
  }
  assert.equal(calculateCurrentStreak(weekdayHabit, logs, '2026-12-28'), 3);
  logs[makeLogId('walk', '2026-12-28')] = makeLog('walk', '2026-12-28', true);
  assert.equal(calculateCurrentStreak(weekdayHabit, logs, '2026-12-28'), 4);
  assert.equal(calculateLongestStreak(weekdayHabit, logs, '2026-12-28'), 4);
});

test('daily summary and weekly review payload aggregate mixed habits and exclude trashed ones', () => {
  const h1 = makeHabit({ id: 'h1', trackingType: 'boolean' });
  const h2 = makeHabit({
    id: 'h2',
    trackingType: 'numeric',
    targetValue: 30,
    stepValue: 10,
    unit: 'dk',
  });
  const archived = makeHabit({ id: 'h3', archived: true });
  const trashed = makeHabit({ id: 'h4', inTrash: true });
  const logs: Record<string, HabitLog> = {
    [makeLogId('h1', '2026-12-28')]: makeLog('h1', '2026-12-28', true, 1),
    [makeLogId('h2', '2026-12-28')]: makeLog('h2', '2026-12-28', false, 15),
  };

  assert.equal(isHabitScheduledOnDate(archived, '2026-12-28'), false);
  assert.equal(isHabitScheduledOnDate(trashed, '2026-12-28'), false);
  const summary = calculateDailySummary([h1, h2, archived, trashed], logs, '2026-12-28');
  assert.equal(summary.scheduledCount, 2);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.ratePercent, 75);

  const payload = buildWeeklyReviewPayload(
    [h1, h2, archived, trashed],
    logs,
    '2026-12-28',
    'İyi başladı',
    '2026-12-28'
  );
  assert.equal(payload.habits.length, 2);
  assert.equal(payload.totalScheduled, 14);
  assert.equal(payload.totalCompleted, 1);
  assert.equal(payload.dailyRates[0].dayLabel, 'Pzt');
  assert.equal(payload.dailyRates[0].rate, 75);
  assert.equal(addDays('2026-12-28', 6), payload.weekEnd);
});

test('validateHabitInput enforces required title, numeric targets, reminderTime, and days', () => {
  const bad = validateHabitInput({
    title: '   ',
    description: '',
    category: 'Saglik',
    timeOfDay: 'morning',
    trackingType: 'numeric',
    targetValue: 0,
    stepValue: 0,
    unit: 'ml',
    frequencyDays: [],
    reminderTime: '25:99',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.targetValue);
  assert.ok(bad.errors.stepValue);
  assert.ok(bad.errors.frequencyDays);
  assert.ok(bad.errors.reminderTime);

  const ok = validateHabitInput({
    title: '  Su içmek  ',
    description: '  Günde 2 litre  ',
    category: 'Saglik',
    timeOfDay: 'anytime',
    trackingType: 'numeric',
    targetValue: 2000,
    stepValue: 250,
    unit: ' ml ',
    frequencyDays: [1, 2, 3, 4, 5],
    reminderTime: '08:30',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.title, 'Su içmek');
  assert.equal(ok.sanitized?.unit, 'ml');
  assert.equal(ok.sanitized?.reminderTime, '08:30');
  assert.equal(formatFrequencySummary([1, 2, 3, 4, 5]), 'Hafta içi');
});

test('parseNumericDraft and clock format converters handle edge cases cleanly', () => {
  assert.ok(Number.isNaN(parseNumericDraft('')));
  assert.ok(Number.isNaN(parseNumericDraft('   ')));
  assert.equal(parseNumericDraft('1500'), 1500);
  assert.equal(parseNumericDraft('2,5'), 2.5);

  assert.equal(formatReminderTime('00:05', '12h'), '12:05 AM');
  assert.equal(formatReminderTime('13:45', '12h'), '1:45 PM');
  assert.equal(formatReminderTime('13:45', '24h'), '13:45');
  assert.equal(formatReminderTime('', '12h'), '');

  assert.equal(to24HourTime(12, 0, 'AM'), '00:00');
  assert.equal(to24HourTime(12, 30, 'PM'), '12:30');
  assert.equal(to24HourTime(7, 15, 'PM'), '19:15');
  assert.deepEqual(from24HourTime('19:15'), { hour12: 7, minute: 15, period: 'PM' });
  assert.deepEqual(from24HourTime('00:05'), { hour12: 12, minute: 5, period: 'AM' });
});

test('goal stages, infinity points, and stats work for weekly, monthly, and yearly periods', () => {
  assert.equal(GOAL_SLOT_COUNT.weekly, 7);
  assert.equal(GOAL_SLOT_COUNT.monthly, 30);
  assert.equal(GOAL_SLOT_COUNT.yearly, 52);

  assert.equal(nextGoalStage(0), 25);
  assert.equal(nextGoalStage(25), 50);
  assert.equal(nextGoalStage(50), 75);
  assert.equal(nextGoalStage(75), 100);
  assert.equal(nextGoalStage(100), 0);

  const goal: Goal = {
    id: 'g1',
    ownerId: 'u1',
    title: 'Sabah yürüyüşü',
    why: 'Daha enerjik başlamak için.',
    period: 'weekly',
    cells: { '0': 100, '1': 50, '2': 25 },
    createdDate: '2026-12-28',
  };
  const stats = getGoalStats(goal);
  assert.equal(stats.totalSlots, 7);
  assert.equal(stats.activeSlots, 3);
  assert.equal(stats.restSlots, 4);
  assert.equal(stats.fullSunCount, 1);
  assert.equal(stats.averagePercent, Math.round(175 / 7));

  const pts = computeInfinityPoints(52, 640, 320, 48, 48);
  assert.equal(pts.length, 52);
  for (const p of pts) {
    assert.ok(p.x >= 0 && p.x <= 640);
    assert.ok(p.y >= 0 && p.y <= 320);
  }
});

test('addOneYear and daysBetween compute 1-year future letter unlock dates', () => {
  const unlock = addOneYear('2026-12-31');
  assert.equal(unlock, '2027-12-31');
  assert.equal(daysBetween('2026-12-31', unlock), 365);
  assert.equal(daysBetween('2026-12-31', '2026-12-31'), 0);
});

test('buildPeriodReviewPayload supports daily, yearly, optional habit filtering, and share text', () => {
  const h1 = makeHabit({ id: 'h1', title: 'Su', trackingType: 'numeric', targetValue: 2000, unit: 'ml' });
  const h2 = makeHabit({ id: 'h2', title: 'Yürüyüş', trackingType: 'boolean' });
  const logs: Record<string, HabitLog> = {
    [makeLogId('h1', '2026-01-01')]: makeLog('h1', '2026-01-01', false, 1000),
    [makeLogId('h2', '2026-01-01')]: makeLog('h2', '2026-01-01', true, 1),
  };

  const daily = buildPeriodReviewPayload([h1, h2], logs, 'daily', '2026-01-01', '', '2026-01-01', ['h1']);
  assert.equal(daily.habits.length, 1);
  assert.equal(daily.completionRate, 50);
  assert.equal(daily.includedHabitSummaries[0].loggedText, '1000 ml');

  const yearly = buildPeriodReviewPayload([h1, h2], logs, 'yearly', '2026-06-15', '', '2026-01-02');
  assert.equal(yearly.weekStart, '2026-01-01');
  assert.equal(yearly.weekEnd, '2026-01-02');
  assert.equal(yearly.dailyRates.length, 0);
  assert.equal(yearly.totalScheduled, 4);

  const share = formatReviewShareText({
    title: 'Günlük Değerlendirme',
    dateLabel: '1 Ocak 2026',
    completionRate: 50,
    quote: 'Devam et.',
    includedHabits: daily.includedHabitSummaries,
  });
  assert.ok(share.includes('%50'));
  assert.ok(share.includes('Su: 1000 ml (%50)'));
});

test('music of the day and i18n language/quote helpers work deterministically', () => {
  assert.equal(LANGUAGE_OPTIONS.length, 11);
  assert.equal(getStrings('tr').reviewTitle, 'Değerlendirme');
  assert.equal(getStrings('ar').navToday, 'اليوم');

  assert.notEqual(getMotivationQuote(0, 'tr'), getMotivationQuote(100, 'tr'));
  assert.ok(CLASSIC_SONGS.length >= 20);
  const s1 = pickSongForDate('2027-01-01', 0);
  const s2 = pickSongForDate('2027-01-01', 0);
  const s3 = pickSongForDate('2027-01-01', 1);
  assert.deepEqual(s1, s2);
  assert.notDeepEqual(s1, s3);
});

test('isEveryDay, percentToGoalStage, goal slot indexing, and leap-year addOneYear work accurately', () => {
  assert.equal(isEveryDay([0, 1, 2, 3, 4, 5, 6]), true);
  assert.equal(isEveryDay([1, 2, 3, 4, 5]), false);

  assert.equal(percentToGoalStage(0), 0);
  assert.equal(percentToGoalStage(20), 25);
  assert.equal(percentToGoalStage(50), 50);
  assert.equal(percentToGoalStage(75), 75);
  assert.equal(percentToGoalStage(100), 100);

  const weeklyGoal: Goal = {
    id: 'g1',
    ownerId: 'u1',
    title: 'Spor',
    why: 'Enerji',
    period: 'weekly',
    cells: {},
    createdDate: '2027-01-01',
  };
  assert.equal(getGoalSlotIndexForDate(weeklyGoal, '2027-01-01'), 0);
  assert.equal(getGoalSlotIndexForDate(weeklyGoal, '2027-01-03'), 2);
  assert.equal(getGoalSlotIndexForDate(weeklyGoal, '2027-02-01'), 6);

  assert.equal(addOneYear('2028-02-29'), '2029-02-28');
  assert.equal(addOneYear('2027-01-05'), '2028-01-05');
});

test('planner helpers format hours/countdowns, clamp pomodoro minutes, and order queue chronologically', () => {
  assert.equal(formatHourSlot(0, '24h'), '00:00');
  assert.equal(formatHourSlot(13, '24h'), '13:00');
  assert.equal(formatHourSlot(0, '12h'), '12:00 AM');
  assert.equal(formatHourSlot(13, '12h'), '1:00 PM');

  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(125), '02:05');
  assert.equal(formatCountdown(-10), '00:00');

  assert.equal(clampPomodoroMinutes(0), 1);
  assert.equal(clampPomodoroMinutes(500), 240);
  assert.equal(clampPomodoroMinutes(Number.NaN), 25);
  assert.equal(clampPomodoroMinutes(42.4), 42);

  const mkBlock = (overrides: Partial<PlannerBlock>): PlannerBlock => ({
    id: 'b1',
    ownerId: 'u1',
    title: 'Block',
    durationMinutes: 25,
    color: 'forest',
    scope: 'day',
    dateKey: '2027-01-01',
    hour: 9,
    completed: false,
    order: 0,
    ...overrides,
  });

  const blocks: PlannerBlock[] = [
    mkBlock({ id: 'unplaced', scope: 'unplaced', dateKey: '', hour: -1 }),
    mkBlock({ id: 'later', scope: 'day', dateKey: '2027-01-01', hour: 14 }),
    mkBlock({ id: 'done', scope: 'day', dateKey: '2027-01-01', hour: 7, completed: true }),
    mkBlock({ id: 'first', scope: 'day', dateKey: '2027-01-01', hour: 9 }),
    mkBlock({ id: 'tomorrow', scope: 'day', dateKey: '2027-01-02', hour: 8 }),
  ];

  const queue = sortBlocksForQueue(blocks, '2027-01-01', '2027-01-01');
  assert.deepEqual(
    queue.map((b) => b.id),
    ['first', 'later', 'tomorrow', 'unplaced']
  );
  assert.equal(getNextBlockForPomodoro(blocks, '2027-01-01', '2027-01-01')?.id, 'first');
  assert.equal(getNextBlockForPomodoro(blocks, '2027-01-01', '2027-01-01', 'first')?.id, 'later');
});

test('calendar grid, year months/weeks, sanitizeSubtasks, and Arabic planner strings work correctly', () => {
  const grid = getMonthGridDates('2027-01-15');
  assert.equal(grid.length % 7, 0);
  assert.ok(grid.length >= 28 && grid.length <= 42);
  assert.ok(grid.some((c) => c.dateKey === '2027-01-01' && c.inCurrentMonth));
  assert.ok(grid.some((c) => c.dateKey === '2027-01-31' && c.inCurrentMonth));

  const months = getYearMonths(2027);
  assert.equal(months.length, 12);
  assert.equal(months[0].startKey, '2027-01-01');
  assert.equal(months[11].startKey, '2027-12-01');

  const weeks = getYearWeeks(2027);
  assert.equal(weeks.length, 52);
  assert.equal(weeks[0].weekNumber, 1);
  assert.equal(weeks[51].weekNumber, 52);

  const cleaned = sanitizeSubtasks([
    { id: 's1', title: '  Bölüm 1  ', completed: true },
    { id: '', title: 'Boş id', completed: false },
    { id: 's2', title: '   ', completed: false },
    { id: 's3', title: 'A'.repeat(120), completed: false },
  ]);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0].title, 'Bölüm 1');
  assert.equal(cleaned[0].completed, true);
  assert.equal(cleaned[1].title.length, 80);

  const arStrings = getPlannerStrings('ar');
  assert.ok(arStrings.navPlanner.length > 0);
  assert.ok(arStrings.startPlan.length > 0);
  assert.ok(arStrings.letterChooseUnlockDate.length > 0);
});

test('checkSlotDurationOverflow warns when hourly (60m) or daily (1440m) limits are exceeded', () => {
  const mk = (overrides: Partial<PlannerBlock>): PlannerBlock => ({
    id: 'b1',
    ownerId: 'u1',
    title: 'Derin Çalışma',
    durationMinutes: 45,
    color: 'forest',
    scope: 'day',
    dateKey: '2027-01-01',
    hour: 9,
    completed: false,
    order: 0,
    ...overrides,
  });

  const existing = mk({ id: 'existing', durationMinutes: 45, hour: 9 });
  const moving = mk({ id: 'moving', title: 'Okuma', durationMinutes: 30, hour: 10 });

  const hourlyOverflow = checkSlotDurationOverflow([existing, moving], moving, 'day', '2027-01-01', 9, '09:00');
  assert.ok(hourlyOverflow);
  assert.equal(hourlyOverflow.totalMinutes, 75);
  assert.equal(hourlyOverflow.capacityMinutes, 60);

  const hourlyFits = checkSlotDurationOverflow(
    [existing, { ...moving, durationMinutes: 15 }],
    { ...moving, durationMinutes: 15 },
    'day',
    '2027-01-01',
    9,
    '09:00'
  );
  assert.equal(hourlyFits, null);

  const unplaced = checkSlotDurationOverflow([existing, moving], moving, 'unplaced', '', -1, '');
  assert.equal(unplaced, null);

  const tr = getCelebrationStrings('tr');
  assert.equal(tr.overflowAcknowledge, 'Farkındayım');
  assert.equal(tr.overflowUndo, 'Geri al');
  assert.ok(tr.overflowBody('Okuma', 75, 60, 'dk').includes('75'));
});


