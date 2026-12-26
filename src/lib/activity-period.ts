/** Missing periods are unfinished drafts, not zero-year activities. */
export function isActivityPeriodMissing(value: unknown): boolean {
  return value == null || (typeof value === 'string' && value.trim() === '');
}

const MONTH_NAMES = [
  ['january', 'jan', 'январь', 'января', 'қаңтар'],
  ['february', 'feb', 'февраль', 'февраля', 'ақпан'],
  ['march', 'mar', 'март', 'марта', 'наурыз'],
  ['april', 'apr', 'апрель', 'апреля', 'сәуір'],
  ['may', 'май', 'мая', 'мамыр'],
  ['june', 'jun', 'июнь', 'июня', 'маусым'],
  ['july', 'jul', 'июль', 'июля', 'шілде'],
  ['august', 'aug', 'август', 'августа', 'тамыз'],
  ['september', 'sep', 'sept', 'сентябрь', 'сентября', 'қыркүйек'],
  ['october', 'oct', 'октябрь', 'октября', 'қазан'],
  ['november', 'nov', 'ноябрь', 'ноября', 'қараша'],
  ['december', 'dec', 'декабрь', 'декабря', 'желтоқсан'],
];
const PRESENT = /^(present|по настоящее время|қазіргі уақытқа дейін)$/i;

function monthIndex(value: string): number | null {
  const numeric = /^(\d{1,2})\/(\d{4})$/.exec(value);
  const iso = /^(\d{4})-(\d{2})$/.exec(value);
  const named = /^([a-zа-яёәғқңөұүһі]+)\s+(\d{4})$/i.exec(value);
  const year = Number(numeric?.[2] ?? iso?.[1] ?? named?.[2]);
  const month = numeric ? Number(numeric[1]) : iso ? Number(iso[2]) :
    named?.[1] ? MONTH_NAMES.findIndex(names => names.includes(named[1]!.toLowerCase())) + 1 : 0;
  return year >= 1900 && month >= 1 && month <= 12 ? year * 12 + month - 1 : null;
}

/** Month-aware elapsed duration in years; legacy year-only semantics remain unchanged. */
export function parseActivityPeriod(value: unknown, currentYear = new Date().getUTCFullYear(), currentMonth = new Date().getUTCMonth() + 1): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 && value < 100 ? value : null;
  if (typeof value !== 'string') return null;
  const input = value.trim();
  const legacyDuration = /^(\d{1,2}(?:\.\d+)?)\s+years?$/i.exec(input);
  if (legacyDuration?.[1]) return parseActivityPeriod(Number(legacyDuration[1]), currentYear);
  // Preserve legacy numeric durations, but four digits always mean a calendar year.
  if (/^\d{1,2}(?:\.\d+)?$/.test(input)) return Number(input) > 0 ? Number(input) : null;
  // Match complete endpoints so ISO month hyphens are not confused with the range separator.
  const endpoint = '(?:\\d{1,2}/\\d{4}|\\d{4}-\\d{2}|[a-zа-яёәғқңөұүһі]+\\s+\\d{4})';
  const monthRange = new RegExp(`^(${endpoint})(?:\\s*[-–—]\\s*(${endpoint}|present|по настоящее время|қазіргі уақытқа дейін))?$`, 'i').exec(input);
  if (monthRange?.[1]) {
    const start = monthIndex(monthRange[1]);
    const now = currentYear * 12 + currentMonth - 1;
    const end = !monthRange[2] ? start : PRESENT.test(monthRange[2]) ? now : monthIndex(monthRange[2]);
    if (start === null || end === null || currentMonth < 1 || currentMonth > 12 || end < start || end > now) return null;
    return Math.max(1, end - start) / 12;
  }
  const match = /^(\d{4})(?:\s*[-–—]\s*(\d{4}|present|по настоящее время|қазіргі уақытқа дейін))?$/i.exec(input);
  if (!match?.[1]) return null;
  const start = Number(match[1]);
  const end = !match[2] ? start : /^\d{4}$/.test(match[2]) ? Number(match[2]) : currentYear;
  if (start < 1900 || end > currentYear || end < start) return null;
  return Math.max(1, end - start);
}

export class ActivityPeriodError extends Error {
  constructor() { super('Invalid activity period. Correct the period in your portfolio.'); }
}