import type { RegistrationResponse, RegistrationStatus } from '../models/api.models';

export interface AttendeeMeta {
  eventName: string | null;
  search: string;
  status: RegistrationStatus | '';
  generatedAt: string;
}

export function attendeeFilename(code: string | null, localDate: string): string {
  const safeCode = code?.trim().replace(/[\\/:*?"<>|]/g, '-') || 'all';
  return `attendees-${safeCode}-${localDate}.pdf`;
}

export function attendeeTable(rows: readonly RegistrationResponse[], allEvents: boolean) {
  const headers = [
    '#',
    'Attendee name',
    'Email',
    'Phone',
    ...(allEvents ? ['Event'] : []),
    'Status',
    'Registration date',
  ];
  const body = rows.map((row, index) => [
    String(index + 1),
    row.attendeeName,
    row.attendeeEmail,
    row.phone?.trim() || '—',
    ...(allEvents ? [row.eventName] : []),
    row.registrationStatus,
    row.registrationDate,
  ]);
  const active = rows.filter((row) => row.registrationStatus === 'REGISTERED').length;
  return { headers, body, totals: { active, cancelled: rows.length - active, total: rows.length } };
}
