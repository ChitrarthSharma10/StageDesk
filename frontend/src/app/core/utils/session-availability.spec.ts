import { SessionResponse } from '../models/api.models';
import {
  computeSessionConflicts,
  findNextOpenSlot,
  parseLocalMinutes,
  sessionsOverlap,
} from './session-availability';

function makeSession(
  id: number,
  start: string,
  end: string,
  overrides: Partial<SessionResponse> = {},
): SessionResponse {
  return {
    sessionId: id,
    eventId: 1,
    eventName: 'Sensor Lab',
    venueId: 1,
    venueName: 'Maker Lab',
    speakerId: 1,
    speakerName: 'Maya Rao',
    sessionTitle: `Session ${id}`,
    startDateTime: start,
    endDateTime: end,
    sessionCapacity: 6,
    ...overrides,
  };
}

describe('session-availability utility (unit & stress tests)', () => {
  it('enforces strict interval overlap (allows back-to-back touching slots)', () => {
    // Exact overlap
    expect(
      sessionsOverlap('2027-01-20T10:00:00', '2027-01-20T11:00:00', '2027-01-20T10:00', '2027-01-20T11:00'),
    ).toBe(true);
    // Partial overlap
    expect(
      sessionsOverlap('2027-01-20T10:00:00', '2027-01-20T11:00:00', '2027-01-20T10:30', '2027-01-20T11:30'),
    ).toBe(true);
    // Back-to-back touching AFTER -> allowed
    expect(
      sessionsOverlap('2027-01-20T10:00:00', '2027-01-20T11:00:00', '2027-01-20T11:00', '2027-01-20T12:00'),
    ).toBe(false);
    // Back-to-back touching BEFORE -> allowed
    expect(
      sessionsOverlap('2027-01-20T10:00:00', '2027-01-20T11:00:00', '2027-01-20T09:00', '2027-01-20T10:00'),
    ).toBe(false);
    // Invalid / reversed inputs -> safely false
    expect(sessionsOverlap('', '2027-01-20T11:00', '2027-01-20T10:00', '2027-01-20T11:00')).toBe(false);
    expect(
      sessionsOverlap('2027-01-20T12:00', '2027-01-20T11:00', '2027-01-20T10:00', '2027-01-20T13:00'),
    ).toBe(false);
  });

  it('deduplicates shared venue+speaker bookings and excludes current session when editing', () => {
    const wiring = makeSession(1, '2027-01-20T10:00:00', '2027-01-20T11:00:00', {
      sessionTitle: 'Wiring',
    });

    const summary = computeSessionConflicts({
      startDateTime: '2027-01-20T10:00',
      endDateTime: '2027-01-20T11:00',
      venueSessions: [wiring],
      speakerSessions: [wiring],
    });

    expect(summary.hasConflict).toBe(true);
    expect(summary.venueConflicts.length).toBe(1);
    expect(summary.speakerConflicts.length).toBe(1);
    expect(summary.occupiedSlots.length).toBe(1);
    expect(summary.occupiedSlots[0].resource).toBe('both');
    expect(summary.occupiedSlots[0].conflictsWithSelection).toBe(true);

    // Self-edit exclusion: editing session 1 should NOT conflict with itself
    const editSummary = computeSessionConflicts({
      startDateTime: '2027-01-20T10:00',
      endDateTime: '2027-01-20T11:00',
      excludeSessionId: 1,
      venueSessions: [wiring],
      speakerSessions: [wiring],
    });
    expect(editSummary.hasConflict).toBe(false);
    expect(editSummary.occupiedSlots.length).toBe(0);
  });

  it('suggests immediate back-to-back slot 11:00–12:00 when 10:00–11:00 is booked', () => {
    const wiring = makeSession(1, '2027-01-20T10:00:00', '2027-01-20T11:00:00');
    const slot = findNextOpenSlot({
      date: '2027-01-20',
      desiredStart: '2027-01-20T10:00',
      desiredEnd: '2027-01-20T11:00',
      venueSessions: [wiring],
      speakerSessions: [],
    });

    expect(slot).toEqual({
      startDateTime: '2027-01-20T11:00',
      endDateTime: '2027-01-20T12:00',
      label: '11:00 – 12:00',
      durationMinutes: 60,
    });
  });

  it('merges overlapping venue and speaker bookings and preserves custom 90-minute duration', () => {
    const venueBook = makeSession(1, '2027-01-20T10:00:00', '2027-01-20T11:30:00');
    const speakerBook = makeSession(2, '2027-01-20T11:00:00', '2027-01-20T12:30:00', {
      venueId: 2,
      venueName: 'River Hall',
    });

    const slot = findNextOpenSlot({
      date: '2027-01-20',
      desiredStart: '2027-01-20T10:00',
      desiredEnd: '2027-01-20T11:30', // 90 min
      venueSessions: [venueBook],
      speakerSessions: [speakerBook],
    });

    expect(slot).toEqual({
      startDateTime: '2027-01-20T12:30',
      endDateTime: '2027-01-20T14:00',
      label: '12:30 – 14:00',
      durationMinutes: 90,
    });
  });

  it('falls back to morning open slot if late evening is completely booked', () => {
    const lateSlot = makeSession(5, '2027-01-20T22:00:00', '2027-01-20T23:59:00');
    const slot = findNextOpenSlot({
      date: '2027-01-20',
      desiredStart: '2027-01-20T22:30',
      desiredEnd: '2027-01-20T23:30',
      venueSessions: [lateSlot],
      speakerSessions: [],
    });

    expect(slot?.startDateTime).toBe('2027-01-20T09:00');
    expect(slot?.endDateTime).toBe('2027-01-20T10:00');
  });

  it('returns null when the entire 24-hour day is booked solid', () => {
    const allDay = makeSession(9, '2027-01-20T00:00:00', '2027-01-20T23:59:00');
    const slot = findNextOpenSlot({
      date: '2027-01-20',
      desiredStart: '2027-01-20T10:00',
      desiredEnd: '2027-01-20T11:00',
      venueSessions: [allDay],
      speakerSessions: [],
    });
    expect(slot).toBeNull();
  });

  it('handles invalid dates and out-of-range clock times safely', () => {
    expect(parseLocalMinutes('2027-01-20T25:00')).toBeNull();
    expect(parseLocalMinutes('not-a-date')).toBeNull();
    expect(
      findNextOpenSlot({
        date: 'bad-date',
        venueSessions: [],
        speakerSessions: [],
      }),
    ).toBeNull();
  });

  it('stress-tests merging and scanning 500 sessions in milliseconds', () => {
    // Book 500 tiny 2-minute slots from 09:00 to 17:20 (with small gaps too small for 60 min)
    const many: SessionResponse[] = [];
    for (let i = 0; i < 500; i++) {
      const startMin = 9 * 60 + i; // 09:00, 09:01, ... 17:19
      const endMin = startMin + 2;
      const sh = String(Math.floor(startMin / 60)).padStart(2, '0');
      const sm = String(startMin % 60).padStart(2, '0');
      const eh = String(Math.floor(endMin / 60)).padStart(2, '0');
      const em = String(endMin % 60).padStart(2, '0');
      many.push(makeSession(i + 1, `2027-01-20T${sh}:${sm}:00`, `2027-01-20T${eh}:${em}:00`));
    }

    const t0 = performance.now();
    const slot = findNextOpenSlot({
      date: '2027-01-20',
      desiredStart: '2027-01-20T10:00',
      desiredEnd: '2027-01-20T11:00',
      venueSessions: many,
      speakerSessions: many.slice(0, 250),
    });
    const elapsedMs = performance.now() - t0;

    expect(slot?.startDateTime).toBe('2027-01-20T17:21');
    expect(slot?.endDateTime).toBe('2027-01-20T18:21');
    expect(elapsedMs).toBeLessThan(100);
  });
});
