# StageDesk test cases

Mirrors Section 9 of the project template (Test case, Steps / input, Expected result, Actual result) and expands it. Run every test on freshly loaded sample data (`docs/schema.sql` then `docs/data.sql`): 4 events, 5 venues, 5 speakers, 8 sessions, with Sensor Lab (event 1) at 5 of 6 seats. Several tests change data, so reload `data.sql` into a fresh database before repeating a run.

## How results are recorded

- **Pass** or **Fail** appears only where the test was actually run, with the observed status code.
- **Not executed** means no one has run it yet. It does not mean it passes.
- On 20-12-2026 the real backend (Spring Boot) and a local MySQL 26.10 with `schema.sql` and `data.sql` were run, so every API row below was executed against the live API and its observed status code is recorded. Rows that mention a page were not clicked through in the browser unless the row says "UI also run" or the extra UI run below covers them. The 12 backend unit tests were also run.

## Where to run the tests

| Kind | Tool | Notes |
| --- | --- | --- |
| API rows | Postman collection `docs/postman/StageDesk.postman_collection.json`, or `docs/backend-verification.md` (curl) | The collection has status-code assertions. The "Business Rules" folder contains 13 requests covering a subset of the B and S cases in its own order. |
| UI rows | Browser at http://localhost:4200 | Backend must be running with the sample data. |
| Unit tests | `cd backend && mvn clean test` | No MySQL needed. |

## Test table

| ID | Test case | Steps / input | Expected result | Actual result |
| --- | --- | --- | --- | --- |
| C1 | Create / read (venue) | Create a valid venue (e.g. code HALL2, name Test Hall, address 1 Test Road, city Pune, capacity 30) at /venues/new, then open the list and its detail page. | Record is saved, appears in the list and detail page. API: POST /api/venues returns 201. | **Pass** (API, run 20-12-2026): POST venue 201; listed; GET detail 200. UI also run: venue created at /venues/new, saved record shown (screenshots 03, 03b). |
| C2 | Create / read (speaker) | Create a valid speaker at /speakers/new, then search for it in /speakers and open its detail page. | Record is saved and found by search. POST returns 201. | **Pass** (API, run 20-12-2026): POST speaker 201; search finds 1. UI not executed. |
| C3 | Create / read (event) | Create a valid event at /events/new (status DRAFT, future dates, capacity 50) and open its detail page. | Event saved. registeredCount 0 and availableSeats 50. POST returns 201. | **Pass** (API, run 20-12-2026): POST event 201; registeredCount 0, availableSeats 50. UI not executed. |
| C4 | Create / read (session) | Create a session at /sessions/new inside an event's dates (event 2, venue 3, speaker 3, 2027-02-20 16:00 to 17:00, capacity 40). | Session saved, appears in /sessions and the timetable. POST returns 201. | **Pass** (API, run 20-12-2026): POST session 201; listed under event 2. UI not executed. |
| C5 | Create / read (registration) | Create a registration for published event 2 at /registrations/new with a new email. | Registration saved, active count of event 2 rises by 1. POST returns 201. | **Pass** (API, run 20-12-2026): POST registration 201; active 12 to 13. UI not executed. |
| U1 | Update (venue) | Edit an existing venue's capacity at /venues/{id}/edit and refresh. | Updated value is still there after refresh. PUT returns 200. | **Pass** (API, run 20-12-2026): PUT venue 200; re-read capacity 40. UI also run: venue capacity edited to 200 and still 200 after refresh (screenshots 05, 05b). |
| U2 | Update (event) | Change an event's name and capacity (not below its active registrations). | Update saved, PUT returns 200. | **Pass** (API, run 20-12-2026): PUT event 200; re-read capacity 60. UI not executed. |
| U3 | Update (speaker) | Change a speaker's expertise and add a valid phone (+919876543210). | Update saved, PUT returns 200. | **Pass** (API, run 20-12-2026): PUT speaker 200; re-read phone +919876543210. UI not executed. |
| U4 | Update (session) | Extend a session's end time by 30 minutes with no clash. | Update saved, PUT returns 200. Editing a session does not clash with itself. | **Pass** (API, run 20-12-2026): PUT session 200. UI not executed. |
| U5 | Update (registration) | Edit an attendee name on an active registration. | Update saved, PUT returns 200. | **Pass** (API, run 20-12-2026): PUT registration 200. UI not executed. |
| D1 | Delete (speaker) | Delete a speaker that has no sessions (confirm the dialog). | Record is removed. DELETE returns 204. | **Pass** (API, run 20-12-2026): DELETE speaker 204. UI not executed. |
| D2 | Delete (venue) | Delete a venue that has no sessions. | Record is removed. DELETE returns 204. | **Pass** (API, run 20-12-2026): DELETE venue 204. UI also run: unused venue deleted after the confirm dialog (screenshots 06, 06b). |
| D3 | Delete (session) | Delete a session. | Record is removed. DELETE returns 204. | **Pass** (API, run 20-12-2026): DELETE session 204. UI not executed. |
| D4 | Status (cancel registration) | Cancel an active registration of event 1 from /registrations. | Status becomes CANCELLED. PUT returns 200. | **Pass** (API, run 20-12-2026): PUT status CANCELLED 200; status CANCELLED. UI not executed. |
| D5 | Status (cancel event) | Open an event with no sessions or registrations and set its status to CANCELLED, then try to delete one that has sessions or registrations. | Status changes to CANCELLED (200). Deleting an event with sessions or registrations returns 409 with the message to set status CANCELLED instead. | **Pass** (API, run 20-12-2026): PUT event CANCELLED 200; DELETE event 1 409; contains 'CANCELLED'. UI not executed. |
| D6 | Delete registration rules | Try to delete an active registration, then a cancelled one. | Active: 409 Cancel registration before deletion. Cancelled: 204. | **Pass** (API, run 20-12-2026): DELETE active registration 409; contains 'Cancel registration before deletion'; DELETE cancelled registration 204. UI not executed. |
| I1 | Invalid input (venue, blank and negative) | Submit a venue with a blank name and capacity -5. | Field-level validation errors for venueName and capacity, no row saved. API: 400 with fieldErrors. | **Pass** (API, run 20-12-2026): POST 400; fieldErrors ['capacity', 'venueName']. UI not executed. |
| I2 | Invalid input (venue, empty body) | POST /api/venues with {}. | 400, fieldErrors for venueCode, venueName, address, city, capacity. | **Pass** (API, run 20-12-2026): POST {} 400; fieldErrors ['address', 'capacity', 'city', 'venueCode', 'venueName']. UI not executed. |
| I3 | Invalid input (venue, zero capacity) | POST a venue with capacity 0. | 400, fieldErrors.capacity. | **Pass** (API, run 20-12-2026): POST capacity 0 400; fieldErrors.capacity. UI not executed. |
| I4 | Invalid input (venue, wrong type) | POST a venue with capacity "abc". | 400, message Malformed JSON or invalid field type. | **Pass** (API, run 20-12-2026): POST capacity abc 400; contains 'Malformed JSON or invalid field type'. UI not executed. |
| I5 | Invalid input (venue, too long) | POST a venue with venueCode of 33 characters. | 400, fieldErrors.venueCode. | **Pass** (API, run 20-12-2026): POST venueCode 33 chars 400; fieldErrors.venueCode. UI not executed. |
| I6 | Invalid input (malformed JSON) | POST /api/venues with the body { | 400, message Malformed JSON or invalid field type. | **Pass** (API, run 20-12-2026): POST malformed JSON 400; contains 'Malformed JSON or invalid field type'. UI not executed. |
| I7 | Invalid input (event, missing name) | POST an event without eventName. | 400, fieldErrors.eventName. | **Pass** (API, run 20-12-2026): POST no eventName 400; fieldErrors.eventName. UI not executed. |
| I8 | Invalid input (event, bad status) | POST an event with eventStatus ACTIVE. | 400, malformed or invalid field type. | **Pass** (API, run 20-12-2026): POST status ACTIVE 400; contains 'Malformed JSON or invalid field type'. UI not executed. |
| I9 | Invalid input (event, bad date) | POST an event with startDate 2027-13-45. | 400, malformed or invalid field type. | **Pass** (API, run 20-12-2026): POST bad date 400; contains 'Malformed JSON or invalid field type'. UI not executed. |
| I10 | Invalid input (event, zero capacity) | POST an event with eventCapacity 0. | 400, fieldErrors.eventCapacity. | **Pass** (API, run 20-12-2026): POST capacity 0 400; fieldErrors.eventCapacity. UI not executed. |
| I11 | Invalid input (event, reversed dates) | POST an event with endDate before startDate. | 409, message Event ends before it starts. | **Pass** (API, run 20-12-2026): POST reversed dates 409; contains 'Event ends before it starts'. UI not executed. |
| I12 | Invalid input (speaker, missing name) | POST a speaker without speakerName. | 400, fieldErrors.speakerName. | **Pass** (API, run 20-12-2026): POST no name 400; fieldErrors.speakerName. UI not executed. |
| I13 | Invalid input (speaker, bad email) | POST a speaker with email not-an-email. | 400, fieldErrors.email. | **Pass** (API, run 20-12-2026): POST bad email 400; fieldErrors.email. UI not executed. |
| I14 | Invalid input (speaker, bad phone) | POST a speaker with phone 12345. | 400, fieldErrors.phone (needs 10 to 15 digits, optional +). | **Pass** (API, run 20-12-2026): POST phone 12345 400; fieldErrors.phone. UI not executed. |
| I15 | Invalid input (session, zero capacity) | POST a session with sessionCapacity 0. | 400, fieldErrors.sessionCapacity. | **Pass** (API, run 20-12-2026): POST capacity 0 400; fieldErrors.sessionCapacity. UI not executed. |
| I16 | Invalid input (session, missing event) | POST a session without eventId. | 400, fieldErrors.eventId. | **Pass** (API, run 20-12-2026): POST no eventId 400; fieldErrors.eventId. UI not executed. |
| I17 | Invalid input (session, bad time) | POST a session with startDateTime tomorrow. | 400, malformed or invalid field type. | **Pass** (API, run 20-12-2026): POST startDateTime tomorrow 400; contains 'Malformed JSON or invalid field type'. UI not executed. |
| I18 | Invalid input (session, end not after start) | POST a session whose end equals its start. | 409, message Session end must follow start. | **Pass** (API, run 20-12-2026): POST end equals start 409; contains 'Session end must follow start'. UI not executed. |
| I19 | Invalid input (session, unknown venue) | POST a session with venueId 9999. | 404, message Venue 9999 not found. | **Pass** (API, run 20-12-2026): POST venueId 9999 404; contains 'Venue 9999 not found'. UI not executed. |
| I20 | Invalid input (registration, bad email) | POST a registration with attendeeEmail not-an-email. | 400, fieldErrors.attendeeEmail. | **Pass** (API, run 20-12-2026): POST bad email 400; fieldErrors.attendeeEmail. UI not executed. |
| I21 | Invalid input (registration, bad status) | POST a registration with registrationStatus PENDING. | 400, malformed or invalid field type. | **Pass** (API, run 20-12-2026): POST status PENDING 400; contains 'Malformed JSON or invalid field type'. UI not executed. |
| I22 | Invalid input (registration, unknown event) | POST a registration with eventId 9999. | 404, message Event 9999 not found. | **Pass** (API, run 20-12-2026): POST eventId 9999 404; contains 'Event 9999 not found'. UI not executed. |
| I23 | Invalid input (registration, missing date) | POST a registration without registrationDate. | 400, fieldErrors.registrationDate. | **Pass** (API, run 20-12-2026): POST no date 400; fieldErrors.registrationDate. UI not executed. |
| I24 | Invalid input (bad id and filter) | GET /api/events/abc and GET /api/events?status=XYZ. | 400, message Invalid value for id or status. | **Pass** (API, run 20-12-2026): GET events/abc 400; contains 'Invalid value for id'; GET status=XYZ 400; contains 'Invalid value for status'. UI not executed. |
| I25 | Not found | GET /api/events/999. | 404, message Event 999 not found. | **Pass** (API, run 20-12-2026): GET events/999 404; contains 'Event 999 not found'. UI not executed. |
| B1 | Business rule (venue in use) | Try to delete venue 1, which has sessions. | Rejected with 409 and message Venue has sessions. | **Pass** (API, run 20-12-2026): DELETE venue 1 409; contains 'Venue has sessions'. UI not executed. |
| B2 | Business rule (speaker in use) | Try to delete speaker 1. | 409, message Speaker has sessions. | **Pass** (API, run 20-12-2026): DELETE speaker 1 409; contains 'Speaker has sessions'. UI not executed. |
| B3 | Business rule (event in use) | Try to delete event 1. | 409, message Event has sessions or registrations. Set status to CANCELLED instead. | **Pass** (API, run 20-12-2026): DELETE event 1 409; contains 'Set status to CANCELLED'. UI not executed. |
| B4 | Business rule (duplicate codes) | Create a venue with an existing venueCode (LAB), an event with eventCode IOT, a speaker with email maya@example.org. | Each rejected with 409 (Duplicate venueCode, Duplicate eventCode, Duplicate email). | **Pass** (API, run 20-12-2026): POST venue code LAB 409; contains 'Duplicate venueCode'; POST event code IOT 409; contains 'Duplicate eventCode'; POST speaker maya 409; contains 'Duplicate email'. UI not executed. |
| B5 | Business rule (session outside event) | Schedule a session for event 1 on 2027-01-25. | 409, message Session outside event dates. | **Pass** (API, run 20-12-2026): POST session 2027-01-25 409; contains 'Session outside event dates'. UI not executed. |
| B6 | Business rule (session over venue capacity) | Schedule a session at venue 1 (capacity 24) with sessionCapacity 25. | 409, message Session exceeds venue capacity. | **Pass** (API, run 20-12-2026): POST session capacity 25 at venue cap 24 409; contains 'Session exceeds venue capacity'. UI not executed. |
| B7 | Business rule (closed event) | Schedule a session for COMPLETED event 4. | 409, message Cannot schedule in a closed event. | **Pass** (API, run 20-12-2026): POST session in COMPLETED event 4 409; contains 'Cannot schedule in a closed event'. UI not executed. |
| B8 | Business rule (draft event) | Register an attendee for draft event 3. | Rejected with 409, message Registration requires a published event. | **Pass** (API, run 20-12-2026): POST registration for DRAFT event 3 409; contains 'Registration requires a published event'. UI not executed. |
| B9 | Business rule (venue capacity cut) | Reduce venue 1 capacity to 5 while session 1 has capacity 6. | 409, message Capacity below an existing session. | **Pass** (API, run 20-12-2026): PUT venue 1 capacity 5 409; contains 'Capacity below an existing session'. UI not executed. |
| B10 | Business rule (event capacity cut) | Reduce event 1 capacity to 4 while it has 5 active registrations. | 409, message Capacity below active registrations. | **Pass** (API, run 20-12-2026): PUT event 1 capacity 4 409; contains 'Capacity below active registrations'. UI not executed. |
| S1 | Scenario: create event, venue, speaker, then schedule a session | Create a venue, a speaker and an event (PUBLISHED, dates 2027-05-01 to 2027-05-02), then add a session on /sessions/new using them. | Session is saved and appears in the timetable at /sessions/timetable. | **Pass** (API, run 20-12-2026): POST session 201; appears in session list for the event (1). UI not executed. |
| S2 | Scenario: venue overlap | Schedule a second session at venue 1 on 2027-01-20 from 10:00 to 11:00 with speaker 2. | Rejected with 409 Venue already booked. | **Pass** (API, run 20-12-2026): POST venue 1, speaker 2, 10:00-11:00 409; contains 'Venue already booked'. UI not executed. |
| S3 | Scenario: speaker overlap | Use speaker 1 at venue 2 for event 1 on 2027-01-20 from 10:00 to 11:00. | Rejected with 409 Speaker already booked. | **Pass** (API, run 20-12-2026): POST speaker 1 at venue 2 409; contains 'Speaker already booked'. UI not executed. |
| S4 | Scenario: back-to-back sessions | Schedule 11:00 to 12:00 at venue 1 with speaker 1 on 2027-01-20. | Accepted, 201. | **Pass** (API, run 20-12-2026): POST 11:00-12:00 201. UI not executed. |
| S5 | Scenario: capacity count | Event 1 has 5 of 6 seats. Register one more attendee (6 of 6), then add one more. | Seat count updates to 6 of 6 and availableSeats 0. The extra signup is rejected with 409 Event is full. | **Pass** (API, run 20-12-2026): POST 6th seat 201; registeredCount 6, availableSeats 0; POST 7th 409; contains 'Event is full'. UI not executed. |
| S6 | Scenario: cancel a registration | Cancel an active registration for event 1. | Status becomes CANCELLED. Active count and seats taken drop by 1 (dashboard activeRegistrations and the event's registeredCount). | **Pass** (API, run 20-12-2026): PUT CANCELLED 200; active 13 to 12, event registeredCount 5. UI not executed. |
| S7 | Scenario: duplicate email | Register the same email twice for one event. | Second one rejected with 409 Email already registered for this event. | **Pass** (API, run 20-12-2026): POST duplicate ana@example.org 409; contains 'Email already registered for this event'. UI not executed. |
| S8 | Scenario: re-register after cancel | After cancelling a registration, register the same email for the same event again. | Accepted, 201, as long as seats are free. | **Pass** (API, run 20-12-2026): POST same email after cancel 201. UI not executed. |
| S9 | Scenario: update event dates | Shorten event 1 so its end date is 2027-01-20 (session 2 is on 2027-01-21). | Rejected with 409 listing the session now outside the dates: Sessions outside new dates. | **Pass** (API, run 20-12-2026): PUT endDate 2027-01-20 409; contains 'Sessions outside new dates'. UI not executed. |
| S10 | Scenario: update event dates (valid) | Extend event 1 to end on 2027-01-22. | Accepted, 200. | **Pass** (API, run 20-12-2026): PUT endDate 2027-01-22 200. UI not executed. |

## Manual steps for a human tester

1. Create an empty MySQL 8 database `eventdb` by running `docs/schema.sql`, then run `docs/data.sql` once.
2. Set `DB_USERNAME` and `DB_PASSWORD` (see README), then run `mvn spring-boot:run` in `backend/`. Confirm `GET http://localhost:8080/api/dashboard` shows 4 events, 5 venues, 5 speakers, 8 sessions, 12 active registrations and 3 cancellations.
3. Import the Postman collection and environment, select "StageDesk Local", and run the folders in this order on fresh data: Dashboard, Venues, Events, Speakers, Sessions, Registrations. Then use a fresh empty database with `schema.sql` followed by `data.sql` for "Business Rules". Running the seed again on existing rows causes duplicate keys. Record the pass or fail count from the runner.
4. For rows D, U, C and S that name a UI page, repeat them in the browser at http://localhost:4200 and note what you see.
5. Replace "Not executed" in the table above with **Pass (status code)** or **Fail (status code and what happened)**. Attach the Postman runner screenshot as evidence for Screenshot 7 in the report.

## Evidence that was gathered

| Evidence | Result |
| --- | --- |
| `mvn clean test` in `backend/` (20-12-2026, Maven 3.9.9, JDK 26.0.2, project targets Java 17) | **Pass**. BUILD SUCCESS. 12 tests run, 0 failures, 0 errors, 0 skipped: `SessionServiceTest` 6, `RegistrationServiceTest` 5, `EventServiceTest` 1. |
| Postman collection run with Newman against the live backend, resource folders (Dashboard, Venues, Events, Speakers, Sessions, Registrations) on freshly loaded `data.sql` | **Pass**. 34 requests, 39 assertions, 0 failed. |
| Postman collection, "Business Rules" folder, on freshly reloaded `data.sql` | **Pass**. 13 requests, 25 assertions, 0 failed. |
| All 61 test rows above, each called once against the live API with a scripted client, data reloaded between groups | **Pass**, 61 of 61, with the status codes shown in the table. |
| UI run in Chrome against the live app: dashboard, create, search and detail, edit and refresh, confirmed delete (venue) | Done. Screenshots 02 to 06 in `docs/screenshots/`. The other UI pages were not clicked through. |
| Postman desktop app and MySQL Workbench | **Not executed**. Neither desktop app was used in that run. The repository now includes [Postman evidence](screenshots/07-postman.png) and [database evidence](screenshots/08-database.png). |

Environment: MySQL 26.10.0 (Homebrew) on localhost with the root account and no password, backend started with `DB_USERNAME=root` and an empty `DB_PASSWORD`. The unit tests use mocked repositories. The Newman and scripted API runs hit the real database.

## Extra UI run (21-12-2026)

Against the live backend and sample data, in Chrome driven by a script: all 22 frontend routes (dashboard, directory, venues, speakers, events, sessions, timetable and registrations: lists, details, new and edit forms) loaded with no API error and no console error. Through the forms, a speaker was created (saved, found by the API) and edited (organisation updated), and a registration for a published event was created (status REGISTERED) and then cancelled from the list (status CANCELLED). The test records were deleted afterwards. Event and session create, update and delete were run through the API only.
