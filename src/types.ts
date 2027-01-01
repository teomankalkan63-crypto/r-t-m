export type HabitCategory = 'Saglik' | 'Zihin' | 'Uretkenlik' | 'Iliski' | 'Kisisel';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type TrackingType = 'boolean' | 'numeric';

export type LanguageCode =
  | 'tr'
  | 'en'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'ru'
  | 'ar'
  | 'zh'
  | 'ja'
  | 'hi';

export type ClockFormat = '24h' | '12h';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ReviewPeriod = 'daily' | 'weekly' | 'yearly';

export type GoalPeriod = 'weekly' | 'monthly' | 'yearly';

export type GoalStage = 0 | 25 | 50 | 75 | 100;

export interface UserSettings {
  language: LanguageCode;
  clockFormat: ClockFormat;
  trashEnabled: boolean;
  theme: ThemeMode;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  language: 'tr',
  clockFormat: '24h',
  trashEnabled: true,
  theme: 'light',
};

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  weekStartsOn: 1;
  language?: LanguageCode;
  clockFormat?: ClockFormat;
  trashEnabled?: boolean;
  theme?: ThemeMode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HabitSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Habit {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: HabitCategory;
  timeOfDay: TimeOfDay;
  trackingType: TrackingType;
  targetValue: number;
  stepValue: number;
  unit: string;
  frequencyDays: number[]; // 0 = Pazar, 1 = Pazartesi, ..., 6 = Cumartesi
  archived: boolean;
  order: number;
  reminderTime?: string; // Canonical "HH:mm" (24h) or ""
  inTrash?: boolean;
  deletedDate?: string; // YYYY-MM-DD or ""
  subtasks?: HabitSubtask[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HabitFormInput {
  title: string;
  description: string;
  category: HabitCategory;
  timeOfDay: TimeOfDay;
  trackingType: TrackingType;
  targetValue: number;
  stepValue: number;
  unit: string;
  frequencyDays: number[];
  reminderTime: string;
}

export interface HabitLog {
  ownerId: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  value: number;
  updatedAt?: unknown;
}

export interface WeeklyReflection {
  ownerId: string;
  weekStart: string; // YYYY-MM-DD (Monday)
  note: string;
  updatedAt?: unknown;
}

export interface SuggestedHabitTemplate {
  title: string;
  description: string;
  category: HabitCategory;
  timeOfDay: TimeOfDay;
  trackingType: TrackingType;
  targetValue: number;
  stepValue: number;
  unit: string;
  frequencyDays: number[];
}

export interface ReviewRecommendation {
  title: string;
  rationale: string;
  suggestedHabit?: SuggestedHabitTemplate;
}

export interface ReviewIncludedHabit {
  title: string;
  loggedText: string;
  ratio: number;
}

export interface WeeklyReview {
  id: string;
  ownerId: string;
  weekStart: string;
  weekEnd: string;
  period?: ReviewPeriod;
  headline: string;
  summary: string;
  wins: string[];
  frictionPoints: string[];
  recommendations: ReviewRecommendation[];
  completionRate: number;
  motivationQuote?: string;
  includedHabits?: ReviewIncludedHabit[];
  createdAt?: unknown;
}

export interface WeeklyReviewRequestPayload {
  period?: ReviewPeriod;
  language?: LanguageCode;
  weekStart: string;
  weekEnd: string;
  completionRate: number;
  totalScheduled: number;
  totalCompleted: number;
  reflectionNote: string;
  habits: {
    title: string;
    category: HabitCategory;
    trackingType: TrackingType;
    targetValue: number;
    unit: string;
    scheduledDays: number;
    completedDays: number;
    averageRatio: number;
    currentStreak: number;
    totalValueLogged: number;
  }[];
  dailyRates: {
    date: string;
    dayLabel: string;
    rate: number;
    completed: number;
    scheduled: number;
  }[];
}

export interface Goal {
  id: string;
  ownerId: string;
  title: string;
  why: string;
  period: GoalPeriod;
  cells: Record<string, GoalStage>; // "0".."51" -> 0 | 25 | 50 | 75 | 100
  habitIds?: string[]; // Linked habit IDs (optional)
  showOnHome?: boolean; // Pin to Today home screen between habits and daily summary
  createdDate: string; // YYYY-MM-DD
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FutureLetter {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  createdDate: string; // YYYY-MM-DD
  unlockDate: string; // YYYY-MM-DD
  openedDate?: string; // YYYY-MM-DD or ""
  createdAt?: unknown;
}

export type PlannerViewMode = 'day' | 'week' | 'month' | 'year';
export type PlannerBlockScope = 'unplaced' | 'day' | 'week' | 'month' | 'yearMonth' | 'yearWeek';
export type PlannerBlockColor = 'forest' | 'lapis' | 'amber' | 'rust';

export interface PlannerBlock {
  id: string;
  ownerId: string;
  title: string;
  durationMinutes: number;
  color: PlannerBlockColor;
  scope: PlannerBlockScope;
  dateKey: string; // "" when unplaced, otherwise YYYY-MM-DD
  hour: number; // -1 when not tied to an hour, 0..23 for daily hourly slot
  completed: boolean;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlannerBlockInput {
  title: string;
  durationMinutes: number;
  color: PlannerBlockColor;
  scope?: PlannerBlockScope;
  dateKey?: string;
  hour?: number;
}

export const CATEGORY_LABELS: Record<HabitCategory, string> = {
  Saglik: 'Sağlık',
  Zihin: 'Zihin',
  Uretkenlik: 'Üretkenlik',
  Iliski: 'İlişki',
  Kisisel: 'Kişisel',
};

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: 'Sabah',
  afternoon: 'Öğlen',
  evening: 'Akşam',
  anytime: 'Gün boyu',
};

export const TIME_OF_DAY_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'anytime'];

export const DAY_OPTIONS: { day: number; short: string; label: string }[] = [
  { day: 1, short: 'Pzt', label: 'Pazartesi' },
  { day: 2, short: 'Sal', label: 'Salı' },
  { day: 3, short: 'Çar', label: 'Çarşamba' },
  { day: 4, short: 'Per', label: 'Perşembe' },
  { day: 5, short: 'Cum', label: 'Cuma' },
  { day: 6, short: 'Cmt', label: 'Cumartesi' },
  { day: 0, short: 'Paz', label: 'Pazar' },
];
