import { SessionResponse } from '../models/api.models';
import { extractLocalDate, formatTimeSlot, normalizeLocalDateTime } from './date-time.util';

export type ConflictResource = 'venue' | 'speaker' | 'both';

export interface OccupiedSlot {
  session: SessionResponse;
  resource: ConflictResource;
  timeLabel: string;
  conflictsWithSelection: boolean;
}

export interface ConflictSummary {
  venueConflicts: SessionResponse[];
  speakerConflicts: SessionResponse[];
  hasConflict: boolean;
  occupiedSlots: OccupiedSlot[];
}

export interface SuggestedSlot {
  startDateTime: string; // YYYY-MM-DDTHH:mm (native datetime-local value)
  endDateTime: string; // YYYY-MM-DDTHH:mm (native datetime-local value)
  label: string; // e.g. "11:00 – 12:00"
  durationMinutes: number;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_LOCAL_DT_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;
const MAX_DAY_MINUTE = 23 * 60 + 59; // 23:59 (max same-day datetime-local value)
const DEFAULT_START_MINUTE = 9 * 60; // 09:00
const DEFAULT_DURATION_MINUTES = 60;

/**
 * Parses a local ISO datetime string ("YYYY-MM-DDTHH:mm(:ss)") into minutes since midnight (0..1439)
 * without converting through JS Date / UTC.
 */
export function parseLocalMinutes(isoLocal: string | null | undefined): number | null {
  if (!isoLocal) return null;
  const match = isoLocal.trim().match(ISO_LOCAL_DT_RE);
  if (!match) return null;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  const seconds = Number(match[4] ?? '0');
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  return hours * 60 + minutes + (seconds > 0 ? 1 : 0);
}

/** Formats a YYYY-MM-DD date + minute offset (0..1439) into a datetime-local value. */
export function formatMinutesToDateTime(date: string, totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(MAX_DAY_MINUTE, Math.floor(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${date}T${hh}:${mm}`;
}

function formatMinutesClock(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(MAX_DAY_MINUTE, Math.floor(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Exact match for backend interval overlap rule:
 *   existing.start < newEnd && existing.end > newStart
 * Back-to-back touching slots (e.g. 10:00–11:00 and 11:00–12:00) do NOT overlap.
 */
export function sessionsOverlap(
  startA: string | null | undefined,
  endA: string | null | undefined,
  startB: string | null | undefined,
  endB: string | null | undefined,
): boolean {
  if (!startA || !endA || !startB || !endB) return false;
  const aStart = normalizeLocalDateTime(startA);
  const aEnd = normalizeLocalDateTime(endA);
  const bStart = normalizeLocalDateTime(startB);
  const bEnd = normalizeLocalDateTime(endB);
  if (!aStart || !aEnd || !bStart || !bEnd || aEnd <= aStart || bEnd <= bStart) {
    return false;
  }
  return aStart < bEnd && aEnd > bStart;
}

export function computeSessionConflicts(input: {
  startDateTime?: string | null;
  endDateTime?: string | null;
  excludeSessionId?: number | null;
  venueSessions: readonly SessionResponse[];
  speakerSessions: readonly SessionResponse[];
}): ConflictSummary {
  const excludeId = input.excludeSessionId ?? null;
  const venueList = input.venueSessions.filter((s) => s.sessionId !== excludeId);
  const speakerList = input.speakerSessions.filter((s) => s.sessionId !== excludeId);

  const byId = new Map<number, { session: SessionResponse; venue: boolean; speaker: boolean }>();

  for (const s of venueList) {
    byId.set(s.sessionId, { session: s, venue: true, speaker: false });
  }
  for (const s of speakerList) {
    const existing = byId.get(s.sessionId);
    if (existing) {
      existing.speaker = true;
    } else {
      byId.set(s.sessionId, { session: s, venue: false, speaker: true });
    }
  }

  const venueConflicts: SessionResponse[] = [];
  const speakerConflicts: SessionResponse[] = [];
  const occupiedSlots: OccupiedSlot[] = [];

  const entries = Array.from(byId.values()).sort((a, b) =>
    a.session.startDateTime.localeCompare(b.session.startDateTime),
  );

  for (const entry of entries) {
    const conflicts = sessionsOverlap(
      entry.session.startDateTime,
      entry.session.endDateTime,
      input.startDateTime,
      input.endDateTime,
    );
    if (conflicts) {
      if (entry.venue) venueConflicts.push(entry.session);
      if (entry.speaker) speakerConflicts.push(entry.session);
    }
    const resource: ConflictResource =
      entry.venue && entry.speaker ? 'both' : entry.venue ? 'venue' : 'speaker';

    occupiedSlots.push({
      session: entry.session,
      resource,
      timeLabel: formatTimeSlot(entry.session.startDateTime, entry.session.endDateTime),
      conflictsWithSelection: conflicts,
    });
  }

  return {
    venueConflicts,
    speakerConflicts,
    hasConflict: venueConflicts.length > 0 || speakerConflicts.length > 0,
    occupiedSlots,
  };
}

/**
 * Finds the earliest conflict-free time window on `date` for both the selected venue and speaker.
 * Preserves the user's chosen duration when valid (default 60 min) and starts scanning from
 * the user's chosen start time (or 09:00 if none chosen) so back-to-back slots are suggested first.
 */
export function findNextOpenSlot(input: {
  date: string;
  desiredStart?: string | null;
  desiredEnd?: string | null;
  excludeSessionId?: number | null;
  venueSessions: readonly SessionResponse[];
  speakerSessions: readonly SessionResponse[];
  defaultDurationMinutes?: number;
}): SuggestedSlot | null {
  if (!ISO_DATE_RE.test(input.date)) {
    return null;
  }

  const excludeId = input.excludeSessionId ?? null;
  let duration = input.defaultDurationMinutes ?? DEFAULT_DURATION_MINUTES;
  let cursor = DEFAULT_START_MINUTE;

  const startMatchesDate =
    input.desiredStart && extractLocalDate(input.desiredStart) === input.date;
  const endMatchesDate = input.desiredEnd && extractLocalDate(input.desiredEnd) === input.date;
  const desiredStartMin = startMatchesDate ? parseLocalMinutes(input.desiredStart) : null;
  const desiredEndMin = endMatchesDate ? parseLocalMinutes(input.desiredEnd) : null;

  if (desiredStartMin !== null) {
    cursor = desiredStartMin;
    if (desiredEndMin !== null && desiredEndMin > desiredStartMin) {
      duration = Math.max(15, Math.min(480, desiredEndMin - desiredStartMin));
    }
  }

  // Build normalized same-day busy intervals [startMin, endMin)
  const intervals: Array<{ start: number; end: number }> = [];
  const seen = new Set<number>();

  for (const s of [...input.venueSessions, ...input.speakerSessions]) {
    if (s.sessionId === excludeId || seen.has(s.sessionId)) continue;
    seen.add(s.sessionId);

    const sDate = extractLocalDate(s.startDateTime);
    const eDate = extractLocalDate(s.endDateTime);
    if (eDate < input.date || sDate > input.date) continue;

    const startMin = sDate < input.date ? 0 : (parseLocalMinutes(s.startDateTime) ?? 0);
    const endMin =
      eDate > input.date ? MAX_DAY_MINUTE + 1 : (parseLocalMinutes(s.endDateTime) ?? MAX_DAY_MINUTE);

    if (endMin > startMin) {
      intervals.push({ start: startMin, end: endMin });
    }
  }

  intervals.sort((a, b) => a.start - b.start || a.end - b.end);

  // Merge overlapping/adjacent busy intervals for O(n) scanning
  const merged: Array<{ start: number; end: number }> = [];
  for (const iv of intervals) {
    const last = merged[merged.length - 1];
    if (last && iv.start <= last.end) {
      last.end = Math.max(last.end, iv.end);
    } else {
      merged.push({ ...iv });
    }
  }

  const scanFrom = (startCursor: number): SuggestedSlot | null => {
    let candidate = startCursor;
    for (const iv of merged) {
      if (iv.end <= candidate) continue;
      if (candidate + duration <= iv.start) {
        break;
      }
      candidate = Math.max(candidate, iv.end);
    }
    const endMin = candidate + duration;
    if (endMin > MAX_DAY_MINUTE) {
      return null;
    }
    return {
      startDateTime: formatMinutesToDateTime(input.date, candidate),
      endDateTime: formatMinutesToDateTime(input.date, endMin),
      label: `${formatMinutesClock(candidate)} – ${formatMinutesClock(endMin)}`,
      durationMinutes: duration,
    };
  };

  // First try scanning forward from user's chosen time; if afternoon/evening is packed,
  // fall back to checking earlier morning slots starting at 09:00 (and 00:00 if needed).
  return (
    scanFrom(cursor) ??
    (cursor > DEFAULT_START_MINUTE ? scanFrom(DEFAULT_START_MINUTE) : null) ??
    (cursor > 0 ? scanFrom(0) : null)
  );
}
