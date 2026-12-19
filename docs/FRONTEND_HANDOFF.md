# StageDesk frontend handoff

## 1. Project overview

StageDesk manages venues, speakers, events, sessions and attendee registrations.
Build the Angular client against the existing [Spring Boot API](../backend/src/main/java/com/example/eventmgmt/) at revision `0ba9d34`.
[INFERRED] marks proposed implementation details and provisional checks. The original PDF was unavailable (see section 13).

## 2. Do not change without asking the project owner

- Frontend: Angular (latest stable, standalone components, Angular Router, HttpClient services, reactive forms), styled with CSS + Bootstrap (NOT Angular Material, no other UI framework). No React, no JSON Server, no mock data in the final version.
- Backend: Java 17, Spring Boot 3.x, MySQL 8, base URL http://localhost:8080/api. The frontend must NOT modify backend code. Backend issues go in a written list for the project owner.
- Entities (exactly 5): Venue, Event, Speaker, Session, Registration. Event has an extra field eventCapacity (approved addition).
- Event status: DRAFT, PUBLISHED, COMPLETED, CANCELLED. Registrations are accepted only when the event is PUBLISHED.
- Registration status: REGISTERED, CANCELLED. Only REGISTERED counts toward capacity. Over-capacity returns 409.
- Delete rules: deletes of records in use are blocked with 409 (venue/speaker with sessions, event with sessions or registrations). Events are cancelled via status CANCELLED. Registrations are cancelled via status CANCELLED; delete allowed only for CANCELLED registrations. The UI must show the 409 message, not hide the button silently.
- Session rules: end after start; within event dates; sessionCapacity <= venue capacity; no venue overlap; no speaker overlap (back-to-back is allowed).
- Event date edits that would leave sessions outside the new range are rejected with 409, and the error lists the conflicting sessions.
- Duplicate registration is rejected only if an active registration with the same email exists for that event.
- Registration export: client-side CSV of the currently filtered list (no backend endpoint, no Excel/PDF).
- Session timetable: table grouped by date, then venue, sorted by start time, with an event filter. No calendar library.
- Confirmation dialogs: a reusable custom Bootstrap modal component (no ng-bootstrap). Session times use native datetime-local inputs.
- Security/auth, payments, QR scanning and email campaigns are OUT OF SCOPE: no login page, no guards, no token interceptors.
- Repo: monorepo with /backend, /frontend, /docs. The frontend goes in /frontend only.
- Project name displayed in the UI: StageDesk.

## 3. OUT OF SCOPE (do not build)

Exclude authentication, security flows, payments, QR scanning, email campaigns, alternate UI stacks, calendar libraries, server-side exports and Excel/PDF exports. Keep the backend and schema unchanged. Use the live API for all final screens.

## 4. Backend contract

### Local setup

1. Use Java 17, Maven and MySQL 8. In MySQL Workbench run [schema.sql](schema.sql) on an empty database and [data.sql](data.sql) once. Hibernate validates the schema on startup.
2. Set `DB_USERNAME` and `DB_PASSWORD` in the backend environment. `DB_URL` defaults to `jdbc:mysql://localhost:3306/eventdb`. Keep these values out of the client.
3. From `backend/` run `mvn clean test` and then `mvn spring-boot:run`. Check `GET http://localhost:8080/api/dashboard`.
4. Serve Angular from `http://localhost:4200`. `WebConfig` allows that origin on `/api/**` with all methods and request headers. Use `http://localhost:8080/api` as the API base. The table includes the `/api` prefix once.

### Endpoint matrix

Send `application/json` for POST and PUT. PUT uses the full request DTO, including unchanged optional values to preserve them. POST returns a relative `Location` such as `/api/events/5`. Use the returned ID in the browser because CORS does not explicitly expose `Location`. DELETE returns no body. There is no PATCH route.

| Method | Path | Optional query | Request JSON | Success and response JSON | Handled errors¹ |
|---|---|---|---|---|---|
| GET | `/api/venues` | search | — | 200 VenueResponse[] | — |
| GET | `/api/venues/{id}` | — | — | 200 VenueResponse | 400, 404 |
| POST | `/api/venues` | — | VenueRequest | 201 VenueResponse | 400, 409 |
| PUT | `/api/venues/{id}` | — | VenueRequest | 200 VenueResponse | 400, 404, 409 |
| DELETE | `/api/venues/{id}` | — | — | 204 empty | 400, 404, 409 |
| GET | `/api/events` | search, status | — | 200 EventResponse[] | 400 |
| GET | `/api/events/{id}` | — | — | 200 EventResponse | 400, 404 |
| POST | `/api/events` | — | EventRequest | 201 EventResponse | 400, 409 |
| PUT | `/api/events/{id}` | — | EventRequest | 200 EventResponse | 400, 404, 409 |
| DELETE | `/api/events/{id}` | — | — | 204 empty | 400, 404, 409 |
| GET | `/api/speakers` | search | — | 200 SpeakerResponse[] | — |
| GET | `/api/speakers/{id}` | — | — | 200 SpeakerResponse | 400, 404 |
| POST | `/api/speakers` | — | SpeakerRequest | 201 SpeakerResponse | 400, 409 |
| PUT | `/api/speakers/{id}` | — | SpeakerRequest | 200 SpeakerResponse | 400, 404, 409 |
| DELETE | `/api/speakers/{id}` | — | — | 204 empty | 400, 404, 409 |
| GET | `/api/sessions` | eventId, venueId, speakerId, date | — | 200 SessionResponse[] | 400 |
| GET | `/api/sessions/{id}` | — | — | 200 SessionResponse | 400, 404 |
| POST | `/api/sessions` | — | SessionRequest | 201 SessionResponse | 400, 404, 409 |
| PUT | `/api/sessions/{id}` | — | SessionRequest | 200 SessionResponse | 400, 404, 409 |
| DELETE | `/api/sessions/{id}` | — | — | 204 empty | 400, 404 |
| GET | `/api/registrations` | eventId, status, search | — | 200 RegistrationResponse[] | 400 |
| GET | `/api/registrations/{id}` | — | — | 200 RegistrationResponse | 400, 404 |
| POST | `/api/registrations` | — | RegistrationRequest | 201 RegistrationResponse | 400, 404, 409 |
| PUT | `/api/registrations/{id}` | — | RegistrationRequest | 200 RegistrationResponse | 400, 404, 409 |
| DELETE | `/api/registrations/{id}` | — | — | 204 empty | 400, 404, 409 |
| GET | `/api/dashboard` | — | — | 200 DashboardResponse | — |

¹ Typical application errors are shown by status. A dash means no corresponding parameter, body or expected input error. The shared handler can also return 409 for database integrity failures. See the JSON examples below.

### Query semantics

All list responses are JSON arrays without pagination. Combine supplied filters with AND. `search` defaults to an empty string and matches a case-insensitive substring in any listed field. IDs are integers. `status` takes the corresponding uppercase enum in section 8.

| Collection | Search fields | Other filters and ordering |
|---|---|---|
| venues | venueName, venueCode | No specified order |
| speakers | speakerName, email | No specified order |
| events | eventName, eventCode | Exact event status |
| registrations | attendeeName, attendeeEmail, associated eventCode or eventName | Exact event ID and registration status |
| sessions | None | Exact IDs. `date=2027-01-20` matches starts from local midnight inclusive to next midnight exclusive. Ascending startDateTime |

### JSON examples

Each pair shows a full PUT body for seeded ID 1 followed by its response. POST uses the same field set with appropriate new values. Reusing unique seed values can trigger 409. GET by ID returns the second object. Collection GET wraps matching response objects in an array, possibly `[]`. Only send fields in the first object. See section 8 for nullable values.

#### VenueRequest → VenueResponse

```json
{"venueCode":"LAB","venueName":"Maker Lab","address":"12 Park Road","city":"Pune","capacity":24,"facilities":"Workbenches"}
```

```json
{"venueId":1,"venueCode":"LAB","venueName":"Maker Lab","address":"12 Park Road","city":"Pune","capacity":24,"facilities":"Workbenches"}
```

#### EventRequest → EventResponse

```json
{"eventCode":"IOT","eventName":"Sensor Lab","eventType":"Workshop","startDate":"2027-01-20","endDate":"2027-01-21","description":null,"eventCapacity":6,"eventStatus":"PUBLISHED"}
```

```json
{"eventId":1,"eventCode":"IOT","eventName":"Sensor Lab","eventType":"Workshop","startDate":"2027-01-20","endDate":"2027-01-21","description":null,"eventCapacity":6,"eventStatus":"PUBLISHED","registeredCount":5,"availableSeats":1}
```

#### SpeakerRequest → SpeakerResponse

```json
{"speakerName":"Maya Rao","organisation":"Circuit Works","email":"maya@example.org","phone":null,"expertise":"Sensors"}
```

```json
{"speakerId":1,"speakerName":"Maya Rao","organisation":"Circuit Works","email":"maya@example.org","phone":null,"expertise":"Sensors"}
```

#### SessionRequest → SessionResponse

```json
{"eventId":1,"venueId":1,"speakerId":1,"sessionTitle":"Wiring","startDateTime":"2027-01-20T10:00:00","endDateTime":"2027-01-20T11:00:00","sessionCapacity":6}
```

```json
{"sessionId":1,"eventId":1,"eventName":"Sensor Lab","venueId":1,"venueName":"Maker Lab","speakerId":1,"speakerName":"Maya Rao","sessionTitle":"Wiring","startDateTime":"2027-01-20T10:00:00","endDateTime":"2027-01-20T11:00:00","sessionCapacity":6}
```

#### RegistrationRequest → RegistrationResponse

```json
{"eventId":1,"attendeeName":"Ana Roy","attendeeEmail":"ana@example.org","phone":null,"registrationDate":"2027-01-10","registrationStatus":"REGISTERED","sessionSelection":null}
```

```json
{"registrationId":1,"eventId":1,"eventName":"Sensor Lab","attendeeName":"Ana Roy","attendeeEmail":"ana@example.org","phone":null,"registrationDate":"2027-01-10","registrationStatus":"REGISTERED","sessionSelection":null}
```

#### DashboardResponse

```json
{
  "totalEvents": 4,
  "totalVenues": 5,
  "totalSpeakers": 5,
  "totalSessions": 8,
  "activeRegistrations": 12,
  "cancelledRegistrations": 3,
  "countsByStatus": {
    "DRAFT": 1,
    "PUBLISHED": 2,
    "COMPLETED": 1,
    "CANCELLED": 0
  },
  "upcomingEvents": [
    {
      "eventId": 1,
      "eventCode": "IOT",
      "eventName": "Sensor Lab",
      "eventType": "Workshop",
      "startDate": "2027-01-20",
      "endDate": "2027-01-21",
      "description": null,
      "eventCapacity": 6,
      "eventStatus": "PUBLISHED",
      "registeredCount": 5,
      "availableSeats": 1
    },
    {
      "eventId": 2,
      "eventCode": "DEV",
      "eventName": "Developer Day",
      "eventType": "Conference",
      "startDate": "2027-02-20",
      "endDate": "2027-02-20",
      "description": null,
      "eventCapacity": 100,
      "eventStatus": "PUBLISHED",
      "registeredCount": 4,
      "availableSeats": 96
    },
    {
      "eventId": 3,
      "eventCode": "ART",
      "eventName": "Design Week",
      "eventType": "Festival",
      "startDate": "2027-03-10",
      "endDate": "2027-03-14",
      "description": null,
      "eventCapacity": 80,
      "eventStatus": "DRAFT",
      "registeredCount": 0,
      "availableSeats": 80
    }
  ]
}
```

This seeded snapshot predates the January workshop. The six totals are integer counts. `countsByStatus` contains all four event statuses, including zero counts. `upcomingEvents` contains up to five full EventResponse objects for DRAFT or PUBLISHED events starting on or after the server's current date, ordered by startDate then eventId ascending. The array can be empty.

### Shared error JSON

[ApiErrors.java](../backend/src/main/java/com/example/eventmgmt/ApiErrors.java) returns an instant, numeric HTTP status, reason phrase, message and URI path. Only field validation adds `fieldErrors`, a map with the first message per field. These examples apply across the matrix.

```json
{
  "fieldErrors": {
    "email": "must not be blank",
    "speakerName": "must not be blank"
  },
  "timestamp": "2026-12-19T06:25:12.875323948Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/speakers"
}
```

```json
{
  "timestamp": "2026-12-19T06:25:12.912055410Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Malformed JSON or invalid field type",
  "path": "/api/venues"
}
```

```json
{
  "timestamp": "2026-12-19T06:25:12.702810291Z",
  "status": 404,
  "error": "Not Found",
  "message": "Event 999 not found",
  "path": "/api/events/999"
}
```

```json
{
  "timestamp": "2026-12-19T06:25:13.872931175Z",
  "status": 409,
  "error": "Conflict",
  "message": "Event is full",
  "path": "/api/registrations"
}
```

A path or query type mismatch also returns 400 with `Invalid value for <parameter>`. A missing referenced record uses the same 404 shape as a missing primary record. Other exceptions are outside this handler.

## 5. Business rules the UI must surface

Show the server's 409 message in full, including every conflicting session ID and title. [INFERRED] The last column suggests additional guidance alongside the original message.

| Status and exact message or pattern | Trigger | UI guidance [INFERRED] |
|---|---|---|
| 400 `Validation failed` | DTO constraints | Place each fieldErrors value by its control. |
| 400 `Malformed JSON or invalid field type` or `Invalid value for <parameter>` | Unreadable body or invalid path/query type | Check dates, IDs and status values. |
| 404 `<Resource> <id> not found` | Missing target or reference | Refresh the record or dropdown. |
| 409 `Duplicate venueCode`, `Duplicate eventCode`, `Duplicate email` | Another record holds that key | Choose a different code or speaker email. |
| 409 `Capacity below an existing session` | Venue edit would make a session too large | Increase venue capacity or adjust the session first. |
| 409 `Event ends before it starts` | End date precedes start | Choose the same day or a later day. |
| 409 `Capacity below active registrations` | Event capacity below registeredCount | Keep at least the active count. |
| 409 `Sessions outside new dates: [2 Calibration]` (example) | Date edit excludes sessions | Keep the listed sessions in range or reschedule first. |
| 409 `Use whole seconds for session times`, `Session end must follow start`, `Session outside event dates` | Precision, duration or range violation | Correct both local times within the inclusive event dates. |
| 409 `Cannot schedule in a closed event` | Create or move into COMPLETED or CANCELLED | Choose DRAFT or PUBLISHED. |
| 409 `Session exceeds venue capacity` | Session too large | Reduce capacity or choose a larger venue. |
| 409 `Venue already booked`, `Speaker already booked` | Overlap across any events | Change the time or the named resource. |
| 409 `Cannot change registration event` | PUT changes eventId | Keep the original event. |
| 409 `Registration requires a published event` | Any create or reactivation on a nonpublished event | Choose a published event for new signups. |
| 409 `Event is full` | No seat on activation | Refresh the seat count. |
| 409 `Email already registered for this event` | Another REGISTERED row for the event has the same email ignoring case | Check existing active registrations. |
| 409 `Venue has sessions`, `Speaker has sessions` | Linked session prevents deletion | Reassign or remove linked sessions first. |
| 409 `Event has sessions or registrations. Set status to CANCELLED instead.` | Any session or registration, even cancelled | Offer event cancellation. |
| 409 `Cancel registration before deletion` | Active registration | Confirm cancellation first. |
| 409 `Duplicate code, speaker email or conflicting database reference` | Database integrity constraint | Refresh and check uniqueness and references. |

**Scheduling.** A conflict requires `newStart < existingEnd` and `newEnd > existingStart` for the same venue or speaker. Updates exclude the session itself. Adjacent sessions are valid. Same-event edits remain possible in closed events. Session deletion has no service restriction.

**Seats.** `registeredCount` counts REGISTERED rows for the event. `availableSeats = eventCapacity - registeredCount`. A CANCELLED row consumes no seat and permits a new signup with that email. Reactivation repeats publication, capacity and duplicate checks. Active-to-active edits still check duplicates, excluding the current ID. Cancelling the event changes only eventStatus.

## 6. Required frontend pages and behaviour

[INFERRED] Angular routes, navigation and state presentation below are proposed. API paths here are relative to `/api`. Each named form uses all fields and constraints in its section 8 row. Lists have optional filters only. All pages use the shared loading spinner and global API alert. Keep 409 text visible on the affected page.

| Page and Angular route | API calls | Fields and actions | Loading, empty and error states [INFERRED] |
|---|---|---|---|
| Dashboard `/dashboard` | GET /dashboard | Read-only cards for all six totals, status counts and upcoming events with registered/capacity progress | Spin while fetching. Show zero counts and an empty upcoming list separately. Alert on failure. |
| Directory `/directory` | Active tab uses GET /venues or /speakers | Venue and speaker tabs link to their lists and details | Spin per tab. Show empty or error in the active tab. |
| Venues `/venues`, `/venues/:id` | GET /venues?search=, GET /venues/{id}, DELETE /venues/{id} | Search, details, add/edit links and confirmed delete | Spin on load. Show no matches, missing detail or delete conflict. |
| Venue form `/venues/new`, `/venues/:id/edit` | GET /venues/{id} on edit, POST /venues or PUT /venues/{id} | Venue form | Blank create form. Spin on load/save. Keep values on code or capacity conflict. |
| Speakers `/speakers`, `/speakers/:id` | GET /speakers?search=, GET /speakers/{id}, DELETE /speakers/{id} | Search, details, add/edit links and confirmed delete | Spin on load. Show no matches, missing detail or delete conflict. |
| Speaker form `/speakers/new`, `/speakers/:id/edit` | GET /speakers/{id} on edit, POST /speakers or PUT /speakers/{id} | Speaker form | Blank create form. Spin on load/save. Keep values on duplicate email. |
| Events `/events` | GET /events?search=&status= | Search and event status, create and detail links | Spin during filter changes. Distinguish no matches from failure. |
| Event form `/events/new`, `/events/:id/edit` | GET /events/{id} on edit, POST /events or PUT /events/{id} | Event form | Blank create form. Spin on load/save. Preserve conflicts with session IDs and titles. |
| Event detail `/events/:id` | GET /events/{id}, GET /sessions?eventId=, PUT /events/{id}, DELETE /events/{id} | Badge, sessions, registeredCount, availableSeats, edit, confirmed cancel via full Event form with eventStatus CANCELLED, confirmed delete | Spin while fetching. Separate no sessions from missing event. Show blocked deletion and cancellation option. |
| Sessions `/sessions` | GET /sessions, DELETE /sessions/{id} | List, create/edit links and confirmed delete | Spin during load/delete. Show no sessions or failure. |
| Session form `/sessions/new`, `/sessions/:id/edit` | GET /events, /venues, /speakers and on edit /sessions/{id}. POST /sessions or PUT /sessions/{id} | Session form with three ID dropdowns, title, native datetime-local pair and capacity | Wait for references. Identify missing choices. Keep input on scheduling errors. |
| Timetable `/sessions/timetable` | GET /events, GET /sessions?eventId= | Optional event dropdown. Group table by start date, then venue, then ascending start time | Spin when filtering. Show no scheduled sessions or load error. |
| Registrations `/registrations` | GET /events, GET /registrations?eventId=&status=&search=, PUT /registrations/{id}, DELETE /registrations/{id} | Event/status filters, search, add/edit, confirmed cancellation by full Registration form with registrationStatus CANCELLED. Delete only cancelled rows. Export currently filtered rows to CSV locally. | Spin on filter/action. Show no matches. Explain active delete restriction and display any 409. |
| Registration form `/registrations/new`, `/registrations/:id/edit` | GET /events?status=PUBLISHED for create, GET /registrations/{id} for edit, POST /registrations or PUT /registrations/{id} | Registration form. Keep eventId in PUT even when noneditable. Confirm cancellation. | Wait for options or record. Show no published events, missing record, full event or duplicate email. |

## 7. Frontend architecture

[INFERRED] Use this layout within `frontend/src/app/`. Keep route definitions in `app.routes.ts`, redirect the root to `/dashboard` and place static paths such as `new` before ID routes.

| Location | Responsibility |
|---|---|
| `core/api/` | One HttpClient service per resource and one for the dashboard. Centralize the base URL. Type request and response DTOs separately. |
| `shared/` | Reusable table, field with validation messages, status badge, spinner, global toast/alert and custom Bootstrap confirm modal. |
| `layout/` | StageDesk sidebar, top bar and router outlet. |
| `features/` | Standalone pages grouped by dashboard, directory, venues, speakers, events, sessions and registrations. Keep timetable with sessions and CSV export with registrations. |

[INFERRED] After a successful mutation, refresh affected lists and counts. For cancellation, copy only request fields, change the status and PUT. Keep populated optional values. Use the latest filtered response for CSV, preserving commas, quotes and line breaks with CSV escaping.

## 8. Validation rules per form

Required strings must be nonblank. Numbers below are maximum string lengths unless the field is explicitly numeric. Required IDs and capacities are positive Java integers. Dates and statuses are required, with no server default. Optional properties accept null. Use `YYYY-MM-DD` for dates and local `YYYY-MM-DDTHH:mm:ss` for date-times. [INFERRED] Preserve wall-clock values without UTC conversion. Send null for a blank optional phone.

| Form | Required fields | Optional fields | Cross-field and server checks |
|---|---|---|---|
| Venue | venueCode 32, venueName 120, address 255, city 100, capacity integer | facilities 16383 | Unique code. Capacity covers every linked session. |
| Speaker | speakerName 120, email 254 valid email | organisation 150, phone 16, expertise 255 | Unique email. |
| Event | eventCode 32, eventName 120, eventType 60, startDate date, endDate date, eventCapacity integer, eventStatus enum | description 16383 | Unique code. End ≥ start. Preserve session range and active seats. |
| Session | eventId, venueId, speakerId integers, sessionTitle 160, startDateTime and endDateTime local date-times, sessionCapacity integer | None | Existing references. Whole seconds, end strictly later, inclusive event bounds, venue capacity, closed-event and overlap checks in section 5. |
| Registration | eventId integer, attendeeName 120, attendeeEmail 254 valid email, registrationDate date, registrationStatus enum | phone 16, sessionSelection 16383 | Existing event, immutable on edit. Apply section 5 activation and duplicate rules. |

- Phone must match `[+]?[0-9]{10,15}` in full when supplied. Emails use Jakarta `@Email`.
- `eventStatus` accepts `DRAFT`, `PUBLISHED`, `COMPLETED`, `CANCELLED`. `registrationStatus` accepts `REGISTERED`, `CANCELLED`.
- `eventType` and `sessionSelection` are strings. The backend does not validate selection against session IDs or reserve individual session seats.

## 9. UI/UX guidelines

Use StageDesk branding, CSS and Bootstrap throughout. Use the shared confirmation modal for destructive actions. Keep the reason for a blocked action visible.

[INFERRED] Pair badge colors with status text and progress bars with numeric seat counts. Label form controls and connect field errors to them. Focus the first invalid field after submission. Return focus to the trigger when a modal closes. Prevent duplicate submissions while saving. Preserve active filters when reloading a table after a write.

## 10. Definition of done and testing checklist

The PDF scenarios could not be verified. [INFERRED] Use these interim checks derived from the locked decisions, source and [backend verification sequence](backend-verification.md). Start with fresh seed data. The curl sequence mutates it, so run it separately from UI checks.

- [ ] Build the Angular app and exercise all section 6 routes against MySQL-backed responses. Verify navigation, empty results, loading, failure states and form errors.
- [ ] Check 4 events, 5 venues, 5 speakers, 8 sessions, 12 active and 3 cancelled registrations. Check status totals of 1 draft, 2 published, 1 completed and 0 cancelled. Allow no upcoming events after the seed dates.
- [ ] Create, inspect and edit a venue and speaker. Reject duplicate codes and emails. Block deletion of venue 1 and speaker 1. Delete unused records successfully.
- [ ] Create a same-day event. Reject reversed dates and duplicate eventCode. On event 1 reject capacity 4 and shortening the end to 2027-01-20. Verify the latter message includes `2 Calibration`.
- [ ] On 2027-01-20, session 1 occupies venue 1 and speaker 1 from 10:00 to 11:00. Test each conflict independently by changing only the other resource. Accept 11:00–12:00 and saving that slot unchanged. Verify timetable grouping and deletion.
- [ ] Reject equal session times, an end beyond the event, capacity 25 at venue 1 and moving a session into completed event 4.
- [ ] Reject a new registration on draft event 3. Event 1 starts at 5/6. Reject `ANA@example.org` and accept `farah@example.org` because row 6 is cancelled. Reject another signup and reactivation at 6/6.
- [ ] Cancel the new registration, reactivate row 6 and verify the seat count. Reject changing eventId. Check deletion only after cancellation. Verify the exported CSV matches combined search, event and status filters.
- [ ] Block deleting event 1. Cancel it via PUT and verify new signups and new sessions fail. Verify existing registrations remain unchanged.
- [ ] Check that final routes use live data, no out-of-scope dependencies, and no backend edits.

## 11. Screenshot checklist

**[INFERRED] Provisional only.** The PDF's eight exact captions and required steps are unavailable. These candidate captures use the requested pages and fresh seed records. Confirm the official list before submission.

| # | Page | Capture step |
|---|---|---|
| 1 | `/dashboard` | Load summary cards, status counts and upcoming panel. |
| 2 | `/directory` | Select Venues and search for Maker Lab. |
| 3 | `/speakers/1` | Open Maya Rao from the Speakers tab. |
| 4 | `/events/1` | Show Sensor Lab, both sessions, 5 registered and 1 available seat. |
| 5 | `/events/1/edit` | Shorten the end date to January 20 and capture the Calibration conflict. |
| 6 | `/sessions/timetable` | Filter to Sensor Lab and show the two date groups. |
| 7 | `/sessions/new` | Attempt the venue 1 conflict using speaker 2 at 10:00 on January 20 and show the rejection. |
| 8 | `/registrations` | Filter event 1 to REGISTERED and show the filtered table and CSV action. |

## 12. Git instructions

Commit frequently, one small atomic commit per logical step (e.g., project setup, each service, each page/component, shared components, routing, styling, CSV export, bug fixes), aiming for 25+ commits. Use conventional messages (feat:, fix:, style:, refactor:, docs:, chore:). Push to origin main after every few commits. Never squash. Do not commit secrets.

## 13. Discrepancies / open questions found while reviewing the backend

### Discrepancies

- `docs/requirements.pdf` was absent from the working tree and `origin/main` at review time. The original scenarios and screenshot requirements remain unverified.
- No direct contradiction with the supplied locked decisions was identified. Publication is checked on registration creation and reactivation. An existing active registration can still be edited after event closure. The lock on scheduling applies to creating or moving sessions into closed events.

### Open questions

- Where is the authoritative PDF in the repository, and which scenarios and eight screenshots does it require?
- Should closed events allow the UI to edit existing sessions and active registrations? The server permits both. Cancelling an event leaves registration statuses and seat counts unchanged.
- What text format should `sessionSelection` use? The database stores nullable text without a session relationship.
- Which CSV columns, order and headings does the owner expect? Only the filtered row set and file type are specified.
