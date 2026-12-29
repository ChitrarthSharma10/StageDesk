# StageDesk API summary

Base URL: `http://localhost:8080/api`. JSON in and out. Derived from the controllers, request records and services in `backend/src/main/java/com/example/eventmgmt`. There is no authentication and no pagination. Dates are `YYYY-MM-DD`. Session times are local ISO date-times with whole seconds, for example `2027-01-20T10:00:00`.

POST returns `201` with a `Location` header such as `/api/events/5`. DELETE returns `204` with no body. PUT replaces all writable fields, so send the full body.

## Venues: `/api/venues`

| Method | Path | Query | Request body | Success | Error codes |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/venues` | `search` (venueName or venueCode, see note) | none | 200 list | none expected |
| GET | `/api/venues/{id}` | none | none | 200 | 400 (bad id), 404 |
| POST | `/api/venues` | none | `venueCode`, `venueName`, `address`, `city`, `capacity`, `facilities?` | 201 | 400, 409 |
| PUT | `/api/venues/{id}` | none | same as POST | 200 | 400, 404, 409 |
| DELETE | `/api/venues/{id}` | none | none | 204 | 400 (bad id), 404, 409 |

Fields: `venueCode` required, max 32. `venueName` required, max 120. `address` required, max 255. `city` required, max 100. `capacity` required, positive integer. `facilities` optional.

## Events: `/api/events`

| Method | Path | Query | Request body | Success | Error codes |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/events` | `search`, `status` (`DRAFT`, `PUBLISHED`, `COMPLETED`, `CANCELLED`) | none | 200 list | 400 (bad status) |
| GET | `/api/events/{id}` | none | none | 200 | 400, 404 |
| POST | `/api/events` | none | `eventCode`, `eventName`, `eventType`, `startDate`, `endDate`, `description?`, `eventCapacity`, `eventStatus` | 201 | 400, 409 |
| PUT | `/api/events/{id}` | none | same as POST | 200 | 400, 404, 409 |
| DELETE | `/api/events/{id}` | none | none | 204 | 400 (bad id), 404, 409 |

The response adds `registeredCount` (active registrations) and `availableSeats`. To cancel an event, send a full PUT with `eventStatus` set to `CANCELLED`. There is no PATCH route.

## Speakers: `/api/speakers`

| Method | Path | Query | Request body | Success | Error codes |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/speakers` | `search` | none | 200 list | none expected |
| GET | `/api/speakers/{id}` | none | none | 200 | 400, 404 |
| POST | `/api/speakers` | none | `speakerName`, `organisation?`, `email`, `phone?`, `expertise?` | 201 | 400, 409 |
| PUT | `/api/speakers/{id}` | none | same as POST | 200 | 400, 404, 409 |
| DELETE | `/api/speakers/{id}` | none | none | 204 | 400 (bad id), 404, 409 |

`email` must be a valid address, max 254. `phone` must match `[+]?[0-9]{10,15}` when present.

## Sessions: `/api/sessions`

| Method | Path | Query | Request body | Success | Error codes |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/sessions` | `eventId`, `venueId`, `speakerId`, `date` | none | 200 list | 400 (bad value) |
| GET | `/api/sessions/{id}` | none | none | 200 | 400, 404 |
| POST | `/api/sessions` | none | `eventId`, `venueId`, `speakerId`, `sessionTitle`, `startDateTime`, `endDateTime`, `sessionCapacity` | 201 | 400, 404, 409 |
| PUT | `/api/sessions/{id}` | none | same as POST | 200 | 400, 404, 409 |
| DELETE | `/api/sessions/{id}` | none | none | 204 | 400 (bad id), 404 |

`eventId`, `venueId`, `speakerId` and `sessionCapacity` must be positive integers. The response adds `eventName`, `venueName` and `speakerName`. The `date` filter matches sessions that start on that day.

## Registrations: `/api/registrations`

| Method | Path | Query | Request body | Success | Error codes |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/registrations` | `search`, `status` (`REGISTERED`, `CANCELLED`), `eventId` | none | 200 list | 400 (bad value) |
| GET | `/api/registrations/{id}` | none | none | 200 | 400, 404 |
| POST | `/api/registrations` | none | `eventId`, `attendeeName`, `attendeeEmail`, `phone?`, `registrationDate`, `registrationStatus`, `sessionSelection?` | 201 | 400, 404, 409 |
| PUT | `/api/registrations/{id}` | none | same as POST | 200 | 400, 404, 409 |
| DELETE | `/api/registrations/{id}` | none | none | 204 | 400 (bad id), 404, 409 |

To cancel a registration, send a full PUT with `registrationStatus` set to `CANCELLED`. To reactivate, PUT `REGISTERED` again. The event of a registration cannot be changed by PUT.

## Dashboard: `GET /api/dashboard`

No parameters. Returns `totalEvents`, `totalVenues`, `totalSpeakers`, `totalSessions`, `activeRegistrations`, `cancelledRegistrations`, `countsByStatus` (one count for each of the four event statuses) and `upcomingEvents` (up to 5 events with `DRAFT` or `PUBLISHED` status that start today or later, ordered by start date, each with `registeredCount` and `availableSeats`).

## Search and filter parameters

| Resource | Parameters | Notes |
| --- | --- | --- |
| venues | `search` | Case-insensitive text search. The exact columns searched are defined in `VenueRepository`. |
| events | `search`, `status` | `status` is an exact match on the enum. |
| speakers | `search` | Text search. |
| sessions | `eventId`, `venueId`, `speakerId`, `date` | Combined filters. `date` is `YYYY-MM-DD`. |
| registrations | `eventId`, `status`, `search` | Combined filters. |

An omitted parameter means no filter on that field. A value that cannot be parsed (for example `status=XYZ` or `date=abc`) returns 400 with `Invalid value for <name>`.

## Error JSON

Every handled error uses this shape:

```json
{
  "timestamp": "2027-01-10T08:30:00.123Z",
  "status": 409,
  "error": "Conflict",
  "message": "Venue already booked",
  "path": "/api/sessions"
}
```

A 400 caused by bean validation also contains `fieldErrors`, a map from field name to message:

```json
{
  "fieldErrors": { "capacity": "must be greater than 0", "venueName": "must not be blank" },
  "timestamp": "2027-01-10T08:30:00.123Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/venues"
}
```

Malformed JSON or a wrong field type returns 400 with `message` "Malformed JSON or invalid field type". The exact wording of `fieldErrors` messages comes from Jakarta Validation and may vary.

## Business rule to HTTP status

| Rule | Where enforced | Status | Message |
| --- | --- | --- | --- |
| Venue code must be unique | VenueService | 409 | Duplicate venueCode |
| Event code must be unique | EventService | 409 | Duplicate eventCode |
| Speaker email must be unique | SpeakerService | 409 | Duplicate email |
| Database uniqueness or reference failure | ApiErrors | 409 | Duplicate code, speaker email or conflicting database reference |
| Event must end on or after its start date | EventService | 409 | Event ends before it starts |
| Event capacity cannot drop below active registrations | EventService | 409 | Capacity below active registrations |
| Event dates cannot leave sessions outside the range | EventService | 409 | Sessions outside new dates: [ids and titles] |
| Event with sessions or registrations cannot be deleted | EventService | 409 | Event has sessions or registrations. Set status to CANCELLED instead. |
| Venue capacity cannot drop below an existing session | VenueService | 409 | Capacity below an existing session |
| Venue with sessions cannot be deleted | VenueService | 409 | Venue has sessions |
| Speaker with sessions cannot be deleted | SpeakerService | 409 | Speaker has sessions |
| Session must end after it starts | SessionService | 409 | Session end must follow start |
| Session times must be whole seconds | SessionService | 409 | Use whole seconds for session times |
| Session cannot be created in or moved to a COMPLETED or CANCELLED event | SessionService | 409 | Cannot schedule in a closed event |
| Session must sit inside the event dates | SessionService | 409 | Session outside event dates |
| Session capacity cannot exceed venue capacity | SessionService | 409 | Session exceeds venue capacity |
| Venue cannot host overlapping sessions | SessionService | 409 | Venue already booked |
| Speaker cannot give overlapping sessions | SessionService | 409 | Speaker already booked |
| Back-to-back sessions | SessionService | allowed (201 or 200) | none |
| Creating or reactivating a registration requires a PUBLISHED event | RegistrationService | 409 | Registration requires a published event |
| Registration cannot exceed event capacity | RegistrationService | 409 | Event is full |
| One active registration per email per event (case-insensitive) | RegistrationService | 409 | Email already registered for this event |
| Registration cannot move to another event | RegistrationService | 409 | Cannot change registration event |
| Only cancelled registrations can be deleted | RegistrationService | 409 | Cancel registration before deletion |
| Re-register after cancelling | RegistrationService | allowed (201 or 200) | none |
| Record not found, including a referenced event, venue or speaker | CrudService | 404 | `<Name> <id> not found` |
| Validation failure, malformed JSON, bad parameter | ApiErrors | 400 | Validation failed, Malformed JSON or invalid field type, Invalid value for `<name>` |

Rejected business rules are thrown as `BusinessRuleException` and mapped to 409. A referenced record that does not exist is a 404, not a 409.
