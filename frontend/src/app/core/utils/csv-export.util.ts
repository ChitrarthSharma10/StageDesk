import { RegistrationResponse } from '../models/api.models';
import { todayLocalIsoDate } from './date-time.util';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRegistrationsCsv(rows: readonly RegistrationResponse[]): string {
  const headers = [
    'Registration ID',
    'Event ID',
    'Event Name',
    'Attendee Name',
    'Attendee Email',
    'Phone',
    'Registration Date',
    'Status',
    'Session Selection',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) =>
      [
        row.registrationId,
        row.eventId,
        row.eventName,
        row.attendeeName,
        row.attendeeEmail,
        row.phone ?? '',
        row.registrationDate,
        row.registrationStatus,
        row.sessionSelection ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ];

  return '\uFEFF' + lines.join('\r\n');
}

export function downloadRegistrationsCsv(
  rows: readonly RegistrationResponse[],
  filenamePrefix = 'stagedesk-registrations',
): void {
  const csv = buildRegistrationsCsv(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${todayLocalIsoDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
