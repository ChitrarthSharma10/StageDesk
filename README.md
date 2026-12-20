# StageDesk

StageDesk is an event operations portal for the project "14. Event Venue and Registration Management System". It keeps one record of venues, events, speakers, sessions and attendee registrations. Organisers schedule sessions with a venue and a speaker, register attendees and watch seat capacity. The backend rejects double-booked venues and speakers, over-capacity registrations and other rule violations with clear messages.

Payments, QR scanning, email campaigns and authentication are out of scope. The API has no authentication, so use a private development environment.

## Features

- Venue, speaker, event, session and registration management with full create, read, update and delete.
- Event lifecycle: `DRAFT`, `PUBLISHED`, `COMPLETED`, `CANCELLED`.
- Session scheduling with venue and speaker clash checks. Back-to-back sessions are allowed.
- Seat capacity per event (`eventCapacity`). Only active registrations count.
- Dashboard with totals, events per status and the next upcoming events.
- Search and filters on every list, a session timetable and a client-side CSV export of registrations.

## Tech stack

| Layer | Technology | Version (from the repo) |
| --- | --- | --- |
| Backend | Spring Boot (Web, Data JPA, Validation) | 3.5.7 |
| Language | Java | 17 |
| Build | Maven | 3.9 or newer |
| Database | MySQL (InnoDB) | 8.0.16 or newer |
| JDBC driver | mysql-connector-j | managed by Spring Boot |
| Frontend | Angular (standalone components, Router, HttpClient, reactive forms) | ^22.3.0 |
| Styling | SCSS plus Bootstrap reboot, grid and utilities | Bootstrap ^5.3.9 |
| Frontend language | TypeScript | ~6.0.2 |
| Frontend tests | Vitest with jsdom | ^5.0.0 and ^31.0.0 |

## Prerequisites

- JDK 17 and Maven 3.9 or newer
- MySQL 8.0.16 or newer, and MySQL Workbench or the `mysql` client
- Node.js 20 or newer and npm (see [frontend/README.md](frontend/README.md))

## Repository structure

```
backend/   Spring Boot source and pom.xml
frontend/  Angular source and package.json
docs/      schema.sql, data.sql, API summary, ER diagram, Postman collection,
           test cases, frontend handoff guide, backend verification script
```

## Database setup

1. Create the schema on an empty database: run [docs/schema.sql](docs/schema.sql). It creates the database `eventdb` and the five tables.
2. Load the sample records once: run [docs/data.sql](docs/data.sql). It adds 4 events, 5 venues, 5 speakers, 8 sessions and 15 registrations (12 active, 3 cancelled).

Hibernate runs with `ddl-auto=validate`, so it checks the tables on startup and never changes them.

## Environment variables

Set these before starting the backend. Do not commit real values.

| Variable | Meaning | Default |
| --- | --- | --- |
| `DB_URL` | JDBC URL | `jdbc:mysql://localhost:3306/eventdb` |
| `DB_USERNAME` | MySQL user | none, required |
| `DB_PASSWORD` | MySQL password | none, required |

```sh
export DB_USERNAME=<DB_USERNAME>
export DB_PASSWORD=<DB_PASSWORD>
# optional: export DB_URL=jdbc:mysql://localhost:3306/eventdb
```

## Run the backend

```sh
cd backend
mvn clean test
mvn spring-boot:run
```

The API listens on http://localhost:8080 and allows browser calls from http://localhost:4200. Check it with `GET http://localhost:8080/api/dashboard`.

## Run the frontend

```sh
cd frontend
npm install
npm start
```

`npm start` runs `ng serve`. Open http://localhost:4200. The API base URL is in `frontend/src/environments/environment.ts` (`http://localhost:8080/api`).

## Tests

- Backend unit tests (`mvn clean test` in `backend/`) use mocks and need no MySQL. There are 12 test methods in 3 classes: `EventServiceTest`, `SessionServiceTest`, `RegistrationServiceTest`.
- API checks against a running backend: [docs/backend-verification.md](docs/backend-verification.md) (curl script) and the [Postman collection](docs/postman/StageDesk.postman_collection.json) with its [environment](docs/postman/StageDesk.postman_environment.json). Load `docs/data.sql` into a fresh database before each full run.
- Manual and API test table: [docs/TEST_CASES.md](docs/TEST_CASES.md).

## Business rules

- Venue code, event code and speaker email are unique.
- A session must end after it starts, sit inside the event dates and not exceed the venue capacity.
- A venue cannot host two overlapping sessions and a speaker cannot give two overlapping sessions. Back-to-back sessions are allowed.
- Sessions cannot be added to a `COMPLETED` or `CANCELLED` event.
- Registrations are accepted only for `PUBLISHED` events. Only `REGISTERED` rows count toward capacity, so a cancelled registration frees its seat.
- The same email cannot hold two active registrations for one event. Re-registering after cancelling is allowed.
- Event dates cannot change if that leaves sessions outside the new range. The error lists those sessions.
- Event capacity cannot drop below the active registrations. Venue capacity cannot drop below an existing session.

## Status and deletion rules

- A venue or speaker that has sessions cannot be deleted (409).
- An event that has sessions or registrations cannot be deleted (409). Cancel it by sending a full PUT with `eventStatus` set to `CANCELLED`.
- A registration is cancelled by a full PUT with `registrationStatus` set to `CANCELLED`. Only cancelled registrations can be deleted.
- Sessions can be deleted freely.

## API summary and Postman

- [docs/API_SUMMARY.md](docs/API_SUMMARY.md): endpoints, filters, error JSON and rule-to-status mapping.
- [docs/postman/StageDesk.postman_collection.json](docs/postman/StageDesk.postman_collection.json) and [docs/postman/StageDesk.postman_environment.json](docs/postman/StageDesk.postman_environment.json): import both into Postman and select the environment.
- [docs/ER_DIAGRAM.md](docs/ER_DIAGRAM.md): entity relationship diagram.

## Team

| Name | USN |
| --- | --- |
| Ananya Sharma | 1BM25AI205 |
| Chitrarth Sharma | 1BM25AI043 |
| Rajni Raman Tiwari | 1BM25AI204 |

## Known limitations

- No authentication or authorisation.
- List endpoints return every match, without pagination.
- Cancelling an event does not cancel its registrations or sessions automatically.
- `registration.attendeeEmail` uniqueness per event is checked in the service, not by a database constraint.
- Registration dates are supplied by the client.
- See [docs/submission/ISSUES.md](docs/submission/ISSUES.md) for mismatches found while preparing the submission.
