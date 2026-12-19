/**
 * Wall-clock safe date & datetime utilities.
 * Never converts local ISO timestamps through UTC so backend LocalDate/LocalDateTime
 * values remain exact across all browser timezones.
 */

export function toNullableString(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Normalizes a datetime-local value ("YYYY-MM-DDTHH:mm" or "YYYY-MM-DDTHH:mm:ss.SSS")
 * into backend-required whole-second local ISO format ("YYYY-MM-DDTHH:mm:ss").
 */
export function normalizeLocalDateTime(value: string): string {
  const clean = value.trim();
  if (!clean) {
    return '';
  }
  // Strip any fractional seconds if present
  const withoutFraction = clean.split('.')[0];
  // Append :00 seconds when input provides YYYY-MM-DDTHH:mm
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(withoutFraction)) {
    return `${withoutFraction}:00`;
  }
  return withoutFraction;
}

/**
 * Converts backend LocalDateTime ("YYYY-MM-DDTHH:mm:ss") to datetime-local input value ("YYYY-MM-DDTHH:mm").
 * Preserves seconds if non-zero so edits remain faithful.
 */
export function toDateTimeInputValue(isoLocal: string | null | undefined): string {
  if (!isoLocal) {
    return '';
  }
  const clean = isoLocal.split('.')[0];
  if (clean.endsWith(':00') && clean.length === 19) {
    return clean.slice(0, 16);
  }
  return clean.slice(0, 19);
}

/** Returns local calendar date in YYYY-MM-DD format without UTC drift. */
export function todayLocalIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function extractLocalDate(isoLocalDateTime: string): string {
  return isoLocalDateTime.slice(0, 10);
}

export function extractLocalTime(isoLocalDateTime: string): string {
  // Returns HH:mm (or HH:mm:ss if non-zero seconds)
  const timePart = isoLocalDateTime.slice(11, 19);
  if (timePart.endsWith(':00')) {
    return timePart.slice(0, 5);
  }
  return timePart;
}

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Formats YYYY-MM-DD as "20 Jan 2027" with zero timezone offset issues. */
export function formatDisplayDate(isoDate: string | null | undefined): string {
  if (!isoDate || isoDate.length < 10) {
    return '—';
  }
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) {
    return isoDate;
  }
  return `${d} ${MONTH_SHORT[m - 1] ?? m} ${y}`;
}

/** Formats YYYY-MM-DD as "Wed, 20 Jan 2027" for timetable day headers. */
export function formatDisplayDayHeader(isoDate: string | null | undefined): string {
  if (!isoDate || isoDate.length < 10) {
    return '—';
  }
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) {
    return isoDate;
  }
  const local = new Date(y, m - 1, d);
  const weekday = WEEKDAY_SHORT[local.getDay()] ?? '';
  return `${weekday}, ${d} ${MONTH_SHORT[m - 1] ?? m} ${y}`;
}

/** Formats an inclusive event date range cleanly. */
export function formatDateRange(startDate: string, endDate: string): string {
  if (!startDate) {
    return '—';
  }
  if (!endDate || startDate === endDate) {
    return formatDisplayDate(startDate);
  }
  return `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;
}

/** Formats a session time slot "10:00 – 11:00". */
export function formatTimeSlot(startDateTime: string, endDateTime: string): string {
  const startDate = extractLocalDate(startDateTime);
  const endDate = extractLocalDate(endDateTime);
  const startT = extractLocalTime(startDateTime);
  const endT = extractLocalTime(endDateTime);
  if (startDate !== endDate) {
    return `${startT} – ${formatDisplayDate(endDate)} ${endT}`;
  }
  return `${startT} – ${endT}`;
}

/** Derives clean 2-3 char monogram for typographic avatars/cards. */
export function makeMonogram(text: string | null | undefined, maxLen = 2): string {
  if (!text) {
    return 'SD';
  }
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return text.trim().slice(0, maxLen).toUpperCase();
}
