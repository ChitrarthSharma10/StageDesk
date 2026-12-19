export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'COMPLETED' | 'CANCELLED';

export type RegistrationStatus = 'REGISTERED' | 'CANCELLED';

export const EVENT_STATUSES: readonly EventStatus[] = [
  'DRAFT',
  'PUBLISHED',
  'COMPLETED',
  'CANCELLED',
];

export const REGISTRATION_STATUSES: readonly RegistrationStatus[] = [
  'REGISTERED',
  'CANCELLED',
];

/* ---- Venue ---- */
export interface VenueRequest {
  venueCode: string;
  venueName: string;
  address: string;
  city: string;
  capacity: number;
  facilities: string | null;
}

export interface VenueResponse {
  venueId: number;
  venueCode: string;
  venueName: string;
  address: string;
  city: string;
  capacity: number;
  facilities: string | null;
}

/* ---- Speaker ---- */
export interface SpeakerRequest {
  speakerName: string;
  organisation: string | null;
  email: string;
  phone: string | null;
  expertise: string | null;
}

export interface SpeakerResponse {
  speakerId: number;
  speakerName: string;
  organisation: string | null;
  email: string;
  phone: string | null;
  expertise: string | null;
}

/* ---- Event ---- */
export interface EventRequest {
  eventCode: string;
  eventName: string;
  eventType: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  description: string | null;
  eventCapacity: number;
  eventStatus: EventStatus;
}

export interface EventResponse {
  eventId: number;
  eventCode: string;
  eventName: string;
  eventType: string;
  startDate: string;
  endDate: string;
  description: string | null;
  eventCapacity: number;
  eventStatus: EventStatus;
  registeredCount: number;
  availableSeats: number;
}

/* ---- Session ---- */
export interface SessionRequest {
  eventId: number;
  venueId: number;
  speakerId: number;
  sessionTitle: string;
  startDateTime: string; // YYYY-MM-DDTHH:mm:ss (local wall-clock)
  endDateTime: string; // YYYY-MM-DDTHH:mm:ss (local wall-clock)
  sessionCapacity: number;
}

export interface SessionResponse {
  sessionId: number;
  eventId: number;
  eventName: string;
  venueId: number;
  venueName: string;
  speakerId: number;
  speakerName: string;
  sessionTitle: string;
  startDateTime: string;
  endDateTime: string;
  sessionCapacity: number;
}

/* ---- Registration ---- */
export interface RegistrationRequest {
  eventId: number;
  attendeeName: string;
  attendeeEmail: string;
  phone: string | null;
  registrationDate: string; // YYYY-MM-DD
  registrationStatus: RegistrationStatus;
  sessionSelection: string | null;
}

export interface RegistrationResponse {
  registrationId: number;
  eventId: number;
  eventName: string;
  attendeeName: string;
  attendeeEmail: string;
  phone: string | null;
  registrationDate: string;
  registrationStatus: RegistrationStatus;
  sessionSelection: string | null;
}

/* ---- Dashboard ---- */
export interface DashboardResponse {
  totalEvents: number;
  totalVenues: number;
  totalSpeakers: number;
  totalSessions: number;
  activeRegistrations: number;
  cancelledRegistrations: number;
  countsByStatus: Record<EventStatus, number>;
  upcomingEvents: EventResponse[];
}

/* ---- Shared Error Contract (ApiErrors.java) ---- */
export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

export interface ParsedApiError {
  status: number;
  message: string;
  guidance: string | null;
  fieldErrors: Record<string, string>;
  isConflict: boolean;
  isNotFound: boolean;
  isNetworkError: boolean;
}
