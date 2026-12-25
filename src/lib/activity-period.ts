/** Calendar-year duration. Equal endpoints/single years count as one year. */
export function parseActivityPeriod(value: unknown, currentYear = new Date().getUTCFullYear()): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 && value < 100 ? value : null;
  if (typeof value !== 'string') return null;
  const input = value.trim();
  // Preserve legacy numeric durations, but four digits always mean a calendar year.
  if (/^\d{1,2}(?:\.\d+)?$/.test(input)) return Number(input) > 0 ? Number(input) : null;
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