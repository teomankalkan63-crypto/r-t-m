import type { LanguageCode } from '../types';

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const TURKISH_DAYS = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

const TURKISH_DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

const LOCALE_MAP: Record<LanguageCode, string> = {
  tr: 'tr-TR',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  pt: 'pt-BR',
  ru: 'ru-RU',
  ar: 'ar-SA',
  zh: 'zh-CN',
  ja: 'ja-JP',
  hi: 'hi-IN',
};

export function getIntlLocale(lang: LanguageCode = 'tr'): string {
  return LOCALE_MAP[lang] ?? 'tr-TR';
}

function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function getTodayKey(now: Date = new Date()): string {
  return formatDateKey(now);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return formatDateKey(d);
}

export function getDayOfWeek(dateKey: string): number {
  return parseDateKey(dateKey).getDay(); // 0 = Pazar, 1 = Pazartesi, ...
}

export function getWeekStartMonday(dateKey: string): string {
  const day = getDayOfWeek(dateKey);
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDays(dateKey, diffToMonday);
}

export function getWeekDates(weekStartKey: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStartKey, i));
}

export function getShortDayLabel(dateKey: string, lang: LanguageCode = 'tr'): string {
  const d = parseDateKey(dateKey);
  if (lang === 'tr') return TURKISH_DAYS_SHORT[d.getDay()];
  try {
    return new Intl.DateTimeFormat(getIntlLocale(lang), { weekday: 'short' }).format(d);
  } catch {
    return TURKISH_DAYS_SHORT[d.getDay()];
  }
}

export function getFullDayLabel(dateKey: string, lang: LanguageCode = 'tr'): string {
  const d = parseDateKey(dateKey);
  if (lang === 'tr') return TURKISH_DAYS[d.getDay()];
  try {
    return new Intl.DateTimeFormat(getIntlLocale(lang), { weekday: 'long' }).format(d);
  } catch {
    return TURKISH_DAYS[d.getDay()];
  }
}

export function formatEditorialDate(dateKey: string, lang: LanguageCode = 'tr'): string {
  const d = parseDateKey(dateKey);
  if (lang === 'tr') return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  try {
    return new Intl.DateTimeFormat(getIntlLocale(lang), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }
}

export function formatDayMonth(dateKey: string, lang: LanguageCode = 'tr'): string {
  const d = parseDateKey(dateKey);
  if (lang === 'tr') return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]}`;
  try {
    return new Intl.DateTimeFormat(getIntlLocale(lang), {
      day: 'numeric',
      month: 'long',
    }).format(d);
  } catch {
    return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]}`;
  }
}

export function formatWeekRange(weekStartKey: string, lang: LanguageCode = 'tr'): string {
  const endKey = addDays(weekStartKey, 6);
  const start = parseDateKey(weekStartKey);
  const end = parseDateKey(endKey);
  if (lang === 'tr') {
    if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
      return `${start.getDate()}–${end.getDate()} ${TURKISH_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
    }
    if (start.getFullYear() === end.getFullYear()) {
      return `${start.getDate()} ${TURKISH_MONTHS[start.getMonth()]} – ${end.getDate()} ${TURKISH_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
    }
    return `${formatEditorialDate(weekStartKey, 'tr')} – ${formatEditorialDate(endKey, 'tr')}`;
  }
  return `${formatDayMonth(weekStartKey, lang)} – ${formatEditorialDate(endKey, lang)}`;
}

export function getDayNumber(dateKey: string): number {
  return parseDateKey(dateKey).getDate();
}

export function addOneYear(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const targetYear = d.getFullYear() + 1;
  const month = d.getMonth();
  const day = d.getDate();
  const result = new Date(targetYear, month, day, 12, 0, 0, 0);
  // Clamp Feb 29 -> Feb 28 in non-leap years instead of rolling into March 1
  if (result.getMonth() !== month) {
    result.setDate(0);
  }
  return formatDateKey(result);
}

export function daysBetween(startDateKey: string, endDateKey: string): number {
  const s = parseDateKey(startDateKey).getTime();
  const e = parseDateKey(endDateKey).getTime();
  return Math.round((e - s) / 86_400_000);
}

export function getYearRange(referenceDateKey: string): { start: string; end: string; year: number } {
  const year = parseDateKey(referenceDateKey).getFullYear();
  return {
    year,
    start: `${year}-01-01`,
    end: `${year}-12-31`,
  };
}

export function getDatesInRange(startKey: string, endKey: string): string[] {
  const result: string[] = [];
  let cursor = startKey;
  let guard = 0;
  while (cursor <= endKey && guard < 370) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return result;
}

export function getMonthName(monthIndex0: number, lang: LanguageCode = 'tr'): string {
  const idx = ((monthIndex0 % 12) + 12) % 12;
  if (lang === 'tr') return TURKISH_MONTHS[idx];
  try {
    return new Intl.DateTimeFormat(getIntlLocale(lang), { month: 'long' }).format(
      new Date(2027, idx, 15, 12, 0, 0, 0)
    );
  } catch {
    return TURKISH_MONTHS[idx];
  }
}

export function formatMonthYear(dateKey: string, lang: LanguageCode = 'tr'): string {
  const d = parseDateKey(dateKey);
  if (lang === 'tr') return `${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  try {
    return new Intl.DateTimeFormat(getIntlLocale(lang), { month: 'long', year: 'numeric' }).format(d);
  } catch {
    return `${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }
}

export function shiftMonth(dateKey: string, deltaMonths: number): string {
  const d = parseDateKey(dateKey);
  const target = new Date(d.getFullYear(), d.getMonth() + deltaMonths, 1, 12, 0, 0, 0);
  return formatDateKey(target);
}

export function getMonthGridDates(dateKey: string): { dateKey: string; inCurrentMonth: boolean }[] {
  const d = parseDateKey(dateKey);
  const year = d.getFullYear();
  const month = d.getMonth();
  const firstOfMonth = formatDateKey(new Date(year, month, 1, 12, 0, 0, 0));
  const lastDay = new Date(year, month + 1, 0, 12, 0, 0, 0).getDate();
  const lastOfMonth = formatDateKey(new Date(year, month, lastDay, 12, 0, 0, 0));
  const gridStart = getWeekStartMonday(firstOfMonth);
  const gridEndMonday = getWeekStartMonday(lastOfMonth);
  const gridEnd = addDays(gridEndMonday, 6);

  const cells: { dateKey: string; inCurrentMonth: boolean }[] = [];
  let cursor = gridStart;
  let guard = 0;
  while (cursor <= gridEnd && guard < 42) {
    const cur = parseDateKey(cursor);
    cells.push({
      dateKey: cursor,
      inCurrentMonth: cur.getMonth() === month && cur.getFullYear() === year,
    });
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return cells;
}

export function getYearMonths(year: number): { monthIndex: number; startKey: string }[] {
  return Array.from({ length: 12 }, (_, monthIndex) => ({
    monthIndex,
    startKey: `${year}-${pad2(monthIndex + 1)}-01`,
  }));
}

export function getYearWeeks(year: number): { weekNumber: number; startKey: string; endKey: string }[] {
  const firstMonday = getWeekStartMonday(`${year}-01-01`);
  return Array.from({ length: 52 }, (_, i) => {
    const startKey = addDays(firstMonday, i * 7);
    return {
      weekNumber: i + 1,
      startKey,
      endKey: addDays(startKey, 6),
    };
  });
}

