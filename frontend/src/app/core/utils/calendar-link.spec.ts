import { calendarLink } from './calendar-link';

const session = {
  sessionTitle: 'Wiring',
  eventName: 'Sensor Lab',
  speakerName: 'Maya Rao',
  venueName: 'Maker Lab',
  startDateTime: '2027-01-20T10:00:00',
  endDateTime: '2027-01-20T11:00:00',
};

describe('calendarLink', () => {
  it('prefills the template with the original local times and address', () => {
    const url = new URL(calendarLink(session, '12 Park Road')!);
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      action: 'TEMPLATE',
      text: 'Wiring (Sensor Lab)',
      dates: '20270120T100000/20270120T110000',
      details: 'Event: Sensor Lab\nSpeaker: Maya Rao\nVenue: Maker Lab',
      location: 'Maker Lab, 12 Park Road',
    });
  });
  it('encodes special characters and skips missing metadata', () => {
    const link = calendarLink(
      { ...session, speakerName: undefined, sessionTitle: 'C++ & C#' },
      null,
    )!;
    expect(link).toContain('C%2B%2B%20%26%20C%23');
    expect(link).not.toMatch(/null|undefined|Speaker/);
    expect(new URL(link).searchParams.get('location')).toBe('Maker Lab');
  });
  it('preserves midnight and pads minute-precision times', () => {
    const link = calendarLink({
      ...session,
      startDateTime: '2027-03-31T23:30',
      endDateTime: '2027-04-01T00:00:00',
    })!;
    expect(new URL(link).searchParams.get('dates')).toBe('20270331T233000/20270401T000000');
  });
  it('requires both times', () => {
    expect(calendarLink({ startDateTime: session.startDateTime })).toBeNull();
    expect(calendarLink({ endDateTime: session.endDateTime })).toBeNull();
  });
});
