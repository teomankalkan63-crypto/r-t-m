export type HabitCategory = 'Saglik' | 'Zihin' | 'Uretkenlik' | 'Iliski' | 'Kisisel';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type TrackingType = 'boolean' | 'numeric';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  weekStartsOn: 1;
  createdAt?: unknown;
  updatedAt?: unknown;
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

export interface WeeklyReview {
  id: string;
  ownerId: string;
  weekStart: string;
  weekEnd: string;
  headline: string;
  summary: string;
  wins: string[];
  frictionPoints: string[];
  recommendations: ReviewRecommendation[];
  completionRate: number;
  createdAt?: unknown;
}

export interface WeeklyReviewRequestPayload {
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
