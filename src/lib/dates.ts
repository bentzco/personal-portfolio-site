const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2023-08" → "Aug 2023". */
export function formatYearMonth(ym: string): string {
  const [y, m] = ym.split('-');
  const month = MONTHS[Number(m) - 1];
  return month && y ? `${month} ${y}` : ym;
}

export function formatRange(start: string, end?: string): string {
  return `${formatYearMonth(start)} – ${end ? formatYearMonth(end) : 'Present'}`;
}

/** Months as a fractional year, for placing roles on the trail. */
export function toYearFraction(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return (y ?? 0) + ((m ?? 1) - 1) / 12;
}

/** Today as YYYY-MM, for current roles. */
export function currentYearMonth(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
