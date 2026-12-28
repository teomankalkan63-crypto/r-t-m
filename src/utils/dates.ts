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

export function getShortDayLabel(dateKey: string): string {
  return TURKISH_DAYS_SHORT[getDayOfWeek(dateKey)];
}

export function getFullDayLabel(dateKey: string): string {
  return TURKISH_DAYS[getDayOfWeek(dateKey)];
}

export function formatEditorialDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDayMonth(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]}`;
}

export function formatWeekRange(weekStartKey: string): string {
  const endKey = addDays(weekStartKey, 6);
  const start = parseDateKey(weekStartKey);
  const end = parseDateKey(endKey);
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()}–${end.getDate()} ${TURKISH_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()} ${TURKISH_MONTHS[start.getMonth()]} – ${end.getDate()} ${TURKISH_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  }
  return `${formatEditorialDate(weekStartKey)} – ${formatEditorialDate(endKey)}`;
}

export function getDayNumber(dateKey: string): number {
  return parseDateKey(dateKey).getDate();
}
