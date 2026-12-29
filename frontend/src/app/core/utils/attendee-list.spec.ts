import type { RegistrationResponse } from '../models/api.models';
import { attendeeFilename, attendeeTable } from './attendee-list';

const attendee: RegistrationResponse = {
  registrationId: 1,
  eventId: 1,
  eventName: 'Sensor Lab',
  attendeeName: 'Ana Roy',
  attendeeEmail: 'ana@example.org',
  phone: null,
  registrationStatus: 'REGISTERED',
  registrationDate: '2027-01-10',
  sessionSelection: null,
};

describe('attendee list', () => {
  it('includes the event and counts cancelled rows in the filtered set', () => {
    const table = attendeeTable(
      [
        attendee,
        { ...attendee, registrationId: 2, registrationStatus: 'CANCELLED', phone: '+919999999999' },
      ],
      true,
    );
    expect(table.headers[4]).toBe('Event');
    expect(table.body[0]).toEqual([
      '1',
      'Ana Roy',
      'ana@example.org',
      '—',
      'Sensor Lab',
      'REGISTERED',
      '2027-01-10',
    ]);
    expect(table.body[1]).toContain('CANCELLED');
    expect(table.body[1][3]).toBe('+919999999999');
    expect(table.totals).toEqual({ active: 1, cancelled: 1, total: 2 });
  });
  it('omits the redundant event column for one event', () => {
    const table = attendeeTable([attendee], false);
    expect(table.headers).not.toContain('Event');
    expect(table.body[0]).toHaveLength(6);
    expect(attendeeTable([], false).totals).toEqual({ active: 0, cancelled: 0, total: 0 });
  });
  it('uses the event code or all with a local date', () => {
    expect(attendeeFilename('IOT', '2027-01-01')).toBe('attendees-IOT-2027-01-01.pdf');
    expect(attendeeFilename(null, '2027-01-01')).toBe('attendees-all-2027-01-01.pdf');
    expect(attendeeFilename('A/B', '2027-01-01')).toBe('attendees-A-B-2027-01-01.pdf');
  });
});
