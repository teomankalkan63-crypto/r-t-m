import type {
  HabitCategory,
  HabitFormInput,
  ReviewRecommendation,
  SuggestedHabitTemplate,
  TimeOfDay,
  TrackingType,
} from '../types';

// firebase-blueprint.json ile birebir senkron sınır sabitleri
export const LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  DISPLAY_NAME_MAX: 80,
  TITLE_MIN: 1,
  TITLE_MAX: 80,
  DESCRIPTION_MAX: 240,
  UNIT_MAX: 24,
  TARGET_MIN: 1,
  TARGET_MAX: 100000,
  STEP_MIN: 0.1,
  STEP_MAX: 100000,
  VALUE_MIN: 0,
  VALUE_MAX: 1000000,
  ORDER_MAX: 10000,
  REFLECTION_MAX: 1200,
  REVIEW_HEADLINE_MAX: 140,
  REVIEW_SUMMARY_MAX: 1000,
  REVIEW_LIST_MAX: 5,
  REVIEW_ITEM_MAX: 300,
  REC_TITLE_MAX: 100,
  REC_RATIONALE_MAX: 300,
} as const;

export const VALID_CATEGORIES: HabitCategory[] = [
  'Saglik',
  'Zihin',
  'Uretkenlik',
  'Iliski',
  'Kisisel',
];

export const VALID_TIME_OF_DAY: TimeOfDay[] = [
  'morning',
  'afternoon',
  'evening',
  'anytime',
];

export const VALID_TRACKING_TYPES: TrackingType[] = ['boolean', 'numeric'];

export function truncateText(input: string, maxLength: number): string {
  return input.trim().slice(0, maxLength);
}

export function isValidId(id: string): boolean {
  return id.length >= 1 && id.length <= LIMITS.ID_MAX && LIMITS.ID_PATTERN.test(id);
}

export function isValidDateKey(dateKey: string): boolean {
  return dateKey.length === 10 && LIMITS.DATE_PATTERN.test(dateKey);
}

export function makeLogId(habitId: string, dateKey: string): string {
  return `${habitId}_${dateKey}`;
}

export function clampNumericValue(
  value: number,
  min: number = LIMITS.VALUE_MIN,
  max: number = LIMITS.VALUE_MAX
): number {
  if (!Number.isFinite(value)) return min;
  const rounded = Math.round(value * 100) / 100;
  return Math.min(max, Math.max(min, rounded));
}

export interface HabitValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof HabitFormInput, string>>;
  sanitized?: HabitFormInput;
}

export function validateHabitInput(input: HabitFormInput): HabitValidationResult {
  const errors: Partial<Record<keyof HabitFormInput, string>> = {};
  const title = input.title.trim();
  const description = input.description.trim();
  const unit = input.unit.trim();

  if (title.length < LIMITS.TITLE_MIN) {
    errors.title = 'Alışkanlık adı zorunludur.';
  } else if (title.length > LIMITS.TITLE_MAX) {
    errors.title = `En fazla ${LIMITS.TITLE_MAX} karakter olabilir.`;
  }

  if (description.length > LIMITS.DESCRIPTION_MAX) {
    errors.description = `En fazla ${LIMITS.DESCRIPTION_MAX} karakter olabilir.`;
  }

  const category = VALID_CATEGORIES.includes(input.category) ? input.category : 'Kisisel';
  const timeOfDay = VALID_TIME_OF_DAY.includes(input.timeOfDay) ? input.timeOfDay : 'anytime';
  const trackingType = VALID_TRACKING_TYPES.includes(input.trackingType) ? input.trackingType : 'boolean';

  let targetValue = 1;
  let stepValue = 1;
  let cleanUnit = '';

  if (trackingType === 'numeric') {
    if (!Number.isFinite(input.targetValue) || input.targetValue < LIMITS.TARGET_MIN || input.targetValue > LIMITS.TARGET_MAX) {
      errors.targetValue = `Hedef ${LIMITS.TARGET_MIN} ile ${LIMITS.TARGET_MAX} arasında olmalıdır.`;
    } else {
      targetValue = Math.round(input.targetValue * 100) / 100;
    }

    if (!Number.isFinite(input.stepValue) || input.stepValue < LIMITS.STEP_MIN || input.stepValue > LIMITS.STEP_MAX) {
      errors.stepValue = `Artış miktarı en az ${LIMITS.STEP_MIN} olmalıdır.`;
    } else {
      stepValue = Math.round(input.stepValue * 100) / 100;
    }

    if (unit.length > LIMITS.UNIT_MAX) {
      errors.unit = `Birim en fazla ${LIMITS.UNIT_MAX} karakter olabilir.`;
    } else {
      cleanUnit = unit;
    }
  }

  const uniqueDays = Array.from(
    new Set(input.frequencyDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
  ).slice(0, 7);

  if (uniqueDays.length === 0) {
    errors.frequencyDays = 'En az bir gün seçmelisiniz.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      title,
      description,
      category,
      timeOfDay,
      trackingType,
      targetValue,
      stepValue,
      unit: cleanUnit,
      frequencyDays: uniqueDays,
    },
  };
}

export function sanitizeReflectionNote(note: string): string {
  return note.slice(0, LIMITS.REFLECTION_MAX);
}

export function sanitizeSuggestedHabit(raw: unknown): SuggestedHabitTemplate | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? truncateText(obj.title, LIMITS.TITLE_MAX) : '';
  if (!title) return undefined;

  const description = typeof obj.description === 'string' ? truncateText(obj.description, LIMITS.DESCRIPTION_MAX) : '';
  const category = VALID_CATEGORIES.includes(obj.category as HabitCategory)
    ? (obj.category as HabitCategory)
    : 'Kisisel';
  const timeOfDay = VALID_TIME_OF_DAY.includes(obj.timeOfDay as TimeOfDay)
    ? (obj.timeOfDay as TimeOfDay)
    : 'anytime';
  const trackingType = VALID_TRACKING_TYPES.includes(obj.trackingType as TrackingType)
    ? (obj.trackingType as TrackingType)
    : 'boolean';
  const targetValue =
    trackingType === 'numeric'
      ? clampNumericValue(Number(obj.targetValue) || 1, LIMITS.TARGET_MIN, LIMITS.TARGET_MAX)
      : 1;
  const stepValue =
    trackingType === 'numeric'
      ? clampNumericValue(Number(obj.stepValue) || 1, LIMITS.STEP_MIN, LIMITS.STEP_MAX)
      : 1;
  const unit =
    trackingType === 'numeric' && typeof obj.unit === 'string'
      ? truncateText(obj.unit, LIMITS.UNIT_MAX)
      : '';
  const rawDays = Array.isArray(obj.frequencyDays)
    ? obj.frequencyDays.filter((d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6)
    : [1, 2, 3, 4, 5, 6, 0];
  const frequencyDays = rawDays.length > 0 ? Array.from(new Set(rawDays)).slice(0, 7) : [1, 2, 3, 4, 5, 6, 0];

  return {
    title,
    description,
    category,
    timeOfDay,
    trackingType,
    targetValue,
    stepValue,
    unit,
    frequencyDays,
  };
}

export function sanitizeRecommendations(raw: unknown): ReviewRecommendation[] {
  if (!Array.isArray(raw)) return [];
  const results: ReviewRecommendation[] = [];
  for (const item of raw) {
    if (results.length >= LIMITS.REVIEW_LIST_MAX) break;
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? truncateText(obj.title, LIMITS.REC_TITLE_MAX) : '';
    const rationale = typeof obj.rationale === 'string' ? truncateText(obj.rationale, LIMITS.REC_RATIONALE_MAX) : '';
    if (!title || !rationale) continue;
    const suggestedHabit = sanitizeSuggestedHabit(obj.suggestedHabit);
    results.push(suggestedHabit ? { title, rationale, suggestedHabit } : { title, rationale });
  }
  return results;
}
