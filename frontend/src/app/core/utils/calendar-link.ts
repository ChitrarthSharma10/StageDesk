import { SessionResponse } from '../models/api.models';

type CalendarSession = Partial<
  Pick<
    SessionResponse,
    'startDateTime' | 'endDateTime' | 'sessionTitle' | 'eventName' | 'speakerName' | 'venueName'
  >
>;

function localTime(value?: string): string {
  const match = value?.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
  return match ? match[1].replace(/[-:]/g, '') + (match[2] ?? '00') : '';
}

export function calendarLink(session: CalendarSession, address?: string | null): string | null {
  const start = localTime(session.startDateTime);
  const end = localTime(session.endDateTime);
  if (!start || !end) return null;
  const { sessionTitle, eventName, speakerName, venueName } = session;
  const fields = {
    action: 'TEMPLATE',
    text: [sessionTitle, eventName && `(${eventName})`].filter(Boolean).join(' '),
    dates: `${start}/${end}`,
    details: [
      eventName && `Event: ${eventName}`,
      speakerName && `Speaker: ${speakerName}`,
      venueName && `Venue: ${venueName}`,
    ]
      .filter(Boolean)
      .join('\n'),
    location: [venueName, address?.trim()].filter(Boolean).join(', '),
  };
  const query = Object.entries(fields)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return 'https://calendar.google.com/calendar/render?' + query;
}
