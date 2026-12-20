# StageDesk test cases

Mirrors Section 9 of the project template (Test case, Steps / input, Expected result, Actual result) and expands it. Run every test on freshly loaded sample data (`docs/schema.sql` then `docs/data.sql`): 4 events, 5 venues, 5 speakers, 8 sessions, with Sensor Lab (event 1) at 5 of 6 seats. Several tests change data, so reload `data.sql` into a fresh database before repeating a run.

## How results are recorded

- **Pass** or **Fail** appears only where the test was actually run, with the observed status code.
- **Not executed** means no one has run it yet. It does not mean it passes.
- The backend and MySQL could not be started on the machine used to prepare this document, so all API and UI rows are **Not executed**. The 12 backend unit tests were run separately (see the evidence section).

## Where to run the tests

| Kind | Tool | Notes |
| --- | --- | --- |
| API rows | Postman collection `docs/postman/StageDesk.postman_collection.json`, or `docs/backend-verification.md` (curl) | The collection has status-code assertions. The folder "Business Rules" covers the rule and scenario rows (B and S) in order. |
| UI rows | Browser at http://localhost:4200 | Backend must be running with the sample data. |
| Unit tests | `cd backend && mvn clean test` | No MySQL needed. |

## Test table

| ID | Test case | Steps / input | Expected result | Actual result |
| --- | --- | --- | --- | --- |
| C1 | Create / read (venue) | Create a valid venue (e.g. code HALL2, name Test Hall, address 1 Test Road, city Pune, capacity 30) at /venues/new, then open the list and its detail page. | Record is saved, appears in the list and detail page. API: POST /api/venues returns 201. | Not executed |
| C2 | Create / read (speaker) | Create a valid speaker at /speakers/new, then search for it in /speakers and open its detail page. | Record is saved and found by search. POST returns 201. | Not executed |
| C3 | Create / read (event) | Create a valid event at /events/new (status DRAFT, future dates, capacity 50) and open its detail page. | Event saved. registeredCount 0 and availableSeats 50. POST returns 201. | Not executed |
| C4 | Create / read (session) | Create a session at /sessions/new inside an event's dates (event 2, venue 3, speaker 3, 2027-02-20 16:00 to 17:00, capacity 40). | Session saved, appears in /sessions and the timetable. POST returns 201. | Not executed |
| C5 | Create / read (registration) | Create a registration for published event 2 at /registrations/new with a new email. | Registration saved, active count of event 2 rises by 1. POST returns 201. | Not executed |
| U1 | Update (venue) | Edit an existing venue's capacity at /venues/{id}/edit and refresh. | Updated value is still there after refresh. PUT returns 200. | Not executed |
| U2 | Update (event) | Change an event's name and capacity (not below its active registrations). | Update saved, PUT returns 200. | Not executed |
| U3 | Update (speaker) | Change a speaker's expertise and add a valid phone (+919876543210). | Update saved, PUT returns 200. | Not executed |
| U4 | Update (session) | Extend a session's end time by 30 minutes with no clash. | Update saved, PUT returns 200. Editing a session does not clash with itself. | Not executed |
| U5 | Update (registration) | Edit an attendee name on an active registration. | Update saved, PUT returns 200. | Not executed |
| D1 | Delete (speaker) | Delete a speaker that has no sessions (confirm the dialog). | Record is removed. DELETE returns 204. | Not executed |
| D2 | Delete (venue) | Delete a venue that has no sessions. | Record is removed. DELETE returns 204. | Not executed |
| D3 | Delete (session) | Delete a session. | Record is removed. DELETE returns 204. | Not executed |
| D4 | Status (cancel registration) | Cancel an active registration of event 1 from /registrations. | Status becomes CANCELLED. PUT returns 200. | Not executed |
| D5 | Status (cancel event) | Open an event with no sessions or registrations and set its status to CANCELLED, then try to delete one that has sessions or registrations. | Status changes to CANCELLED (200). Deleting an event with sessions or registrations returns 409 with the message to set status CANCELLED instead. | Not executed |
| D6 | Delete registration rules | Try to delete an active registration, then a cancelled one. | Active: 409 Cancel registration before deletion. Cancelled: 204. | Not executed |
| I1 | Invalid input (venue, blank and negative) | Submit a venue with a blank name and capacity -5. | Field-level validation errors for venueName and capacity, no row saved. API: 400 with fieldErrors. | Not executed |
| I2 | Invalid input (venue, empty body) | POST /api/venues with {}. | 400, fieldErrors for venueCode, venueName, address, city, capacity. | Not executed |
| I3 | Invalid input (venue, zero capacity) | POST a venue with capacity 0. | 400, fieldErrors.capacity. | Not executed |
| I4 | Invalid input (venue, wrong type) | POST a venue with capacity "abc". | 400, message Malformed JSON or invalid field type. | Not executed |
| I5 | Invalid input (venue, too long) | POST a venue with venueCode of 33 characters. | 400, fieldErrors.venueCode. | Not executed |
| I6 | Invalid input (malformed JSON) | POST /api/venues with the body { | 400, message Malformed JSON or invalid field type. | Not executed |
| I7 | Invalid input (event, missing name) | POST an event without eventName. | 400, fieldErrors.eventName. | Not executed |
| I8 | Invalid input (event, bad status) | POST an event with eventStatus ACTIVE. | 400, malformed or invalid field type. | Not executed |
| I9 | Invalid input (event, bad date) | POST an event with startDate 2027-13-45. | 400, malformed or invalid field type. | Not executed |
| I10 | Invalid input (event, zero capacity) | POST an event with eventCapacity 0. | 400, fieldErrors.eventCapacity. | Not executed |
| I11 | Invalid input (event, reversed dates) | POST an event with endDate before startDate. | 409, message Event ends before it starts. | Not executed |
| I12 | Invalid input (speaker, missing name) | POST a speaker without speakerName. | 400, fieldErrors.speakerName. | Not executed |
| I13 | Invalid input (speaker, bad email) | POST a speaker with email not-an-email. | 400, fieldErrors.email. | Not executed |
| I14 | Invalid input (speaker, bad phone) | POST a speaker with phone 12345. | 400, fieldErrors.phone (needs 10 to 15 digits, optional +). | Not executed |
| I15 | Invalid input (session, zero capacity) | POST a session with sessionCapacity 0. | 400, fieldErrors.sessionCapacity. | Not executed |
| I16 | Invalid input (session, missing event) | POST a session without eventId. | 400, fieldErrors.eventId. | Not executed |
| I17 | Invalid input (session, bad time) | POST a session with startDateTime tomorrow. | 400, malformed or invalid field type. | Not executed |
| I18 | Invalid input (session, end not after start) | POST a session whose end equals its start. | 409, message Session end must follow start. | Not executed |
| I19 | Invalid input (session, unknown venue) | POST a session with venueId 9999. | 404, message Venue 9999 not found. | Not executed |
| I20 | Invalid input (registration, bad email) | POST a registration with attendeeEmail not-an-email. | 400, fieldErrors.attendeeEmail. | Not executed |
| I21 | Invalid input (registration, bad status) | POST a registration with registrationStatus PENDING. | 400, malformed or invalid field type. | Not executed |
| I22 | Invalid input (registration, unknown event) | POST a registration with eventId 9999. | 404, message Event 9999 not found. | Not executed |
| I23 | Invalid input (registration, missing date) | POST a registration without registrationDate. | 400, fieldErrors.registrationDate. | Not executed |
| I24 | Invalid input (bad id and filter) | GET /api/events/abc and GET /api/events?status=XYZ. | 400, message Invalid value for id or status. | Not executed |
| I25 | Not found | GET /api/events/999. | 404, message Event 999 not found. | Not executed |
| B1 | Business rule (venue in use) | Try to delete venue 1, which has sessions. | Rejected with 409 and message Venue has sessions. | Not executed |
| B2 | Business rule (speaker in use) | Try to delete speaker 1. | 409, message Speaker has sessions. | Not executed |
| B3 | Business rule (event in use) | Try to delete event 1. | 409, message Event has sessions or registrations. Set status to CANCELLED instead. | Not executed |
| B4 | Business rule (duplicate codes) | Create a venue with an existing venueCode (LAB), an event with eventCode IOT, a speaker with email maya@example.org. | Each rejected with 409 (Duplicate venueCode, Duplicate eventCode, Duplicate email). | Not executed |
| B5 | Business rule (session outside event) | Schedule a session for event 1 on 2027-01-25. | 409, message Session outside event dates. | Not executed |
| B6 | Business rule (session over venue capacity) | Schedule a session at venue 1 (capacity 24) with sessionCapacity 25. | 409, message Session exceeds venue capacity. | Not executed |
| B7 | Business rule (closed event) | Schedule a session for COMPLETED event 4. | 409, message Cannot schedule in a closed event. | Not executed |
| B8 | Business rule (draft event) | Register an attendee for draft event 3. | Rejected with 409, message Registration requires a published event. | Not executed |
| B9 | Business rule (venue capacity cut) | Reduce venue 1 capacity to 5 while session 1 has capacity 6. | 409, message Capacity below an existing session. | Not executed |
| B10 | Business rule (event capacity cut) | Reduce event 1 capacity to 4 while it has 5 active registrations. | 409, message Capacity below active registrations. | Not executed |
| S1 | Scenario: create event, venue, speaker, then schedule a session | Create a venue, a speaker and an event (PUBLISHED, dates 2027-05-01 to 2027-05-02), then add a session on /sessions/new using them. | Session is saved and appears in the timetable at /sessions/timetable. | Not executed |
| S2 | Scenario: venue overlap | Schedule a second session at venue 1 on 2027-01-20 from 10:00 to 11:00 with speaker 2. | Rejected with 409 Venue already booked. | Not executed |
| S3 | Scenario: speaker overlap | Use speaker 1 at venue 2 for event 1 on 2027-01-20 from 10:00 to 11:00. | Rejected with 409 Speaker already booked. | Not executed |
| S4 | Scenario: back-to-back sessions | Schedule 11:00 to 12:00 at venue 1 with speaker 1 on 2027-01-20. | Accepted, 201. | Not executed |
| S5 | Scenario: capacity count | Event 1 has 5 of 6 seats. Register one more attendee (6 of 6), then add one more. | Seat count updates to 6 of 6 and availableSeats 0. The extra signup is rejected with 409 Event is full. | Not executed |
| S6 | Scenario: cancel a registration | Cancel an active registration for event 1. | Status becomes CANCELLED. Active count and seats taken drop by 1 (dashboard activeRegistrations and the event's registeredCount). | Not executed |
| S7 | Scenario: duplicate email | Register the same email twice for one event. | Second one rejected with 409 Email already registered for this event. | Not executed |
| S8 | Scenario: re-register after cancel | After cancelling a registration, register the same email for the same event again. | Accepted, 201, as long as seats are free. | Not executed |
| S9 | Scenario: update event dates | Shorten event 1 so its end date is 2027-01-20 (session 2 is on 2027-01-21). | Rejected with 409 listing the session now outside the dates: Sessions outside new dates. | Not executed |
| S10 | Scenario: update event dates (valid) | Extend event 1 to end on 2027-01-22. | Accepted, 200. | Not executed |

## Manual steps for a human tester

1. Create an empty MySQL 8 database `eventdb` by running `docs/schema.sql`, then run `docs/data.sql` once.
2. Set `DB_USERNAME` and `DB_PASSWORD` (see README), then run `mvn spring-boot:run` in `backend/`. Confirm `GET http://localhost:8080/api/dashboard` shows 4 events, 5 venues, 5 speakers, 8 sessions, 12 active registrations and 3 cancellations.
3. Import the Postman collection and environment, select "StageDesk Local", and run the folders in this order on fresh data: Dashboard, Venues, Events, Speakers, Sessions, Registrations. Then reload `data.sql` and run "Business Rules". Record the pass or fail count from the runner.
4. For rows D, U, C and S that name a UI page, repeat them in the browser at http://localhost:4200 and note what you see.
5. Replace "Not executed" in the table above with **Pass (status code)** or **Fail (status code and what happened)**. Attach the Postman runner screenshot as evidence for Screenshot 7 in the report.

## Evidence that was gathered

| Evidence | Result |
| --- | --- |
| `mvn clean test` in `backend/` (20-12-2026, Maven 3.9.9, JDK 26.0.2, project targets Java 17) | **Pass**. BUILD SUCCESS. 12 tests run, 0 failures, 0 errors, 0 skipped: `SessionServiceTest` 6, `RegistrationServiceTest` 5, `EventServiceTest` 1. |
| API rows C, U, D, I, B, S above | **Not executed**. MySQL was not available. |
| UI rows | **Not executed**. The backend was not running. |

The unit tests use mocked repositories, so they do not prove the SQL queries or the HTTP layer. Run the Postman collection against a real database to complete the table.
