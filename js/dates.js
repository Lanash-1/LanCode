// Days are stored as local-time 'YYYY-MM-DD' keys so that "today" always means
// the user's own calendar day, on every device.

const pad = (n) => String(n).padStart(2, '0');

export function toKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(now = new Date()) {
  return toKey(now);
}

export function isKey(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && toKey(fromKey(value)) === value;
}

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

// Whole days from a to b. Uses UTC so daylight-saving shifts cannot skew it.
export function diffDays(a, b) {
  const utc = (key) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(b) - utc(a)) / 86400000);
}

// Monday of the week containing key.
export function startOfWeek(key) {
  const day = fromKey(key).getDay(); // 0 = Sunday
  return addDays(key, -((day + 6) % 7));
}

const fmt = (options) => new Intl.DateTimeFormat(undefined, options);
const LONG = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const SHORT = fmt({ day: 'numeric', month: 'short' });
const FULL = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
const MONTH = fmt({ month: 'long', year: 'numeric' });
const MONTH_SHORT = fmt({ month: 'short' });
const WEEKDAY = fmt({ weekday: 'short' });

export const formatLong = (key) => LONG.format(fromKey(key));
export const formatShort = (key) => SHORT.format(fromKey(key));
export const formatFull = (key) => FULL.format(fromKey(key));
export const formatMonth = (year, month) => MONTH.format(new Date(year, month, 1));
export const formatMonthShort = (key) => MONTH_SHORT.format(fromKey(key));
export const formatWeekday = (key) => WEEKDAY.format(fromKey(key));
