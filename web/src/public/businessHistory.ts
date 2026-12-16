// The user requested a provisional date 15 years before 16 December 2026.
// Replace this date and remove the provisional flag after the owner verifies it.
export const businessHistory: {
  foundedOn: string | null;
  provisional: boolean;
  confirmedYears: number;
} = {
  foundedOn: '2011-12-16',
  provisional: true,
  confirmedYears: 15,
};

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

export function businessDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (name: string) => parts.find((p) => p.type === name)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function parseCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1900 || month < 1 || month > 12 || day < 1) return null;
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? { year, month, day, time }
    : null;
}

// Clamp the anniversary to the final day of shorter months, including leap years.
export function operatingDuration(
  foundedOn: string,
  today: string,
): [number, number, number] | null {
  const start = parseCalendarDate(foundedOn);
  const end = parseCalendarDate(today);
  if (!start || !end || end.time < start.time) return null;
  const anniversary = (months: number) => {
    const month = start.month - 1 + months;
    const day = Math.min(start.day, new Date(Date.UTC(start.year, month + 1, 0)).getUTCDate());
    return Date.UTC(start.year, month, day);
  };
  let months = (end.year - start.year) * 12 + end.month - start.month;
  if (anniversary(months) > end.time) months--;
  return [Math.floor(months / 12), months % 12, Math.round((end.time - anniversary(months)) / DAY)];
}

export function formatOpeningDate(value: string) {
  const date = parseCalendarDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(date.time));
}

export function nextBusinessMidnight(now = new Date()) {
  const today = businessDate(now);
  const midnight = new Date(`${today}T00:00:00+08:00`).getTime() + DAY;
  return Math.max(1, midnight - now.getTime() + 50);
}

// The date is provisional, so the temporary opening time is midnight in Manila.
// Keep the calendar units separate from the clock units to retain leap-day behavior.
export function operatingClock(
  foundedOn: string,
  now = new Date(),
): [number, number, number, number, number, number] | null {
  if (!Number.isFinite(now.getTime())) return null;
  const calendar = operatingDuration(foundedOn, businessDate(now));
  if (!calendar) return null;
  const manila = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return [...calendar, manila.getUTCHours(), manila.getUTCMinutes(), manila.getUTCSeconds()];
}

export const formatDurationPart = (n: number) => pad(n);
