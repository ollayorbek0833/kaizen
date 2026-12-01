const MONEY = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const QUANTITY = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const DATE = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

export const money = (value: number): string => MONEY.format(value);

export const quantity = (value: number): string => QUANTITY.format(value);

/** Today's date in the user's time zone; toISOString() would give the UTC date, which is wrong around midnight. */
export const today = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/** Formats an ISO date (yyyy-mm-dd) for display without shifting it through the local time zone. */
export const date = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return DATE.format(new Date(y, m - 1, d));
};

export const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long' });

/** "Tuesday, 1 December 2026". Put together by hand because browsers disagree on the comma after the weekday. */
export const longDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  return `${WEEKDAY.format(day)}, ${d} ${MONTH.format(day)} ${y}`;
};

/** Short form for chart axes: 950, 40K, 1.5M. */
export const compact = (value: number): string => {
  const size = Math.abs(value);
  const [unit, suffix] = size >= 1e9 ? [1e9, 'B'] : size >= 1e6 ? [1e6, 'M'] : size >= 1e3 ? [1e3, 'K'] : [1, ''];
  return `${Number((value / unit).toFixed(1))}${suffix}`;
};
