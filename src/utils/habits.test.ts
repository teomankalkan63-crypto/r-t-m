import test from 'node:test';
import assert from 'node:assert/strict';
import type { Habit, HabitLog } from '../types';
import {
  addDays,
  formatWeekRange,
  getWeekDates,
  getWeekStartMonday,
} from './dates';
import {
  buildWeeklyReviewPayload,
  calculateCurrentStreak,
  calculateDailySummary,
  calculateLongestStreak,
  computeNextNumericValue,
  formatFrequencySummary,
  getHabitCompletionRatio,
  isHabitScheduledOnDate,
} from './habits';
import { makeLogId, validateHabitInput } from './validation';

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
  // 2026-12-28 is Monday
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
    frequencyDays: [1, 2, 3, 4, 5], // hafta içi
  });
  const logs: Record<string, HabitLog> = {};
  // Friday Dec 25, Thursday Dec 24, Wednesday Dec 23 completed
  for (const d of ['2026-12-23', '2026-12-24', '2026-12-25']) {
    logs[makeLogId('walk', d)] = makeLog('walk', d, true);
  }
  // Monday Dec 28 NOT completed yet — streak from previous scheduled days should still be 3
  assert.equal(calculateCurrentStreak(weekdayHabit, logs, '2026-12-28'), 3);
  // Once Monday Dec 28 is completed, streak rises to 4
  logs[makeLogId('walk', '2026-12-28')] = makeLog('walk', '2026-12-28', true);
  assert.equal(calculateCurrentStreak(weekdayHabit, logs, '2026-12-28'), 4);
  assert.equal(calculateLongestStreak(weekdayHabit, logs, '2026-12-28'), 4);
});

test('daily summary and weekly review payload aggregate mixed habits accurately', () => {
  const h1 = makeHabit({ id: 'h1', trackingType: 'boolean' });
  const h2 = makeHabit({
    id: 'h2',
    trackingType: 'numeric',
    targetValue: 30,
    stepValue: 10,
    unit: 'dk',
  });
  const archived = makeHabit({ id: 'h3', archived: true });
  const logs: Record<string, HabitLog> = {
    [makeLogId('h1', '2026-12-28')]: makeLog('h1', '2026-12-28', true, 1),
    [makeLogId('h2', '2026-12-28')]: makeLog('h2', '2026-12-28', false, 15),
  };

  assert.equal(isHabitScheduledOnDate(archived, '2026-12-28'), false);
  const summary = calculateDailySummary([h1, h2, archived], logs, '2026-12-28');
  assert.equal(summary.scheduledCount, 2);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.ratePercent, 75); // (1.0 + 0.5) / 2

  const payload = buildWeeklyReviewPayload([h1, h2, archived], logs, '2026-12-28', 'İyi başladı', '2026-12-28');
  assert.equal(payload.habits.length, 2);
  assert.equal(payload.totalScheduled, 14);
  assert.equal(payload.totalCompleted, 1);
  assert.equal(payload.dailyRates[0].dayLabel, 'Pzt');
  assert.equal(payload.dailyRates[0].rate, 75);
  assert.equal(addDays('2026-12-28', 6), payload.weekEnd);
});

test('validateHabitInput enforces required title, numeric targets, and days', () => {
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
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.targetValue);
  assert.ok(bad.errors.stepValue);
  assert.ok(bad.errors.frequencyDays);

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
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.title, 'Su içmek');
  assert.equal(ok.sanitized?.unit, 'ml');
  assert.equal(formatFrequencySummary([1, 2, 3, 4, 5]), 'Hafta içi');
});
