# StageDesk

Java 17 REST backend for venue scheduling and attendee registration. The frontend directory is reserved.

## Run locally

1. In MySQL Workbench on MySQL 8.0.16+ run [schema.sql](docs/schema.sql) on an empty database, then [data.sql](docs/data.sql) once for sample records.
2. Set `DB_USERNAME` and `DB_PASSWORD` in the environment. Override `DB_URL` if needed (default `jdbc:mysql://localhost:3306/eventdb`). Hibernate validates the existing schema on startup.
3. With Maven 3.9 and JDK 17 on your path, run the following from the repository root.

```sh
cd backend
mvn clean test
mvn spring-boot:run
```

Tests use mocks and can run without MySQL. The API listens on port 8080 and permits browser calls from http://localhost:4200. It has no authentication. Use a private development environment.

## Routes

All five collections accept GET and POST. Append `/{id}` for GET, PUT and DELETE. PUT replaces the writable fields. To cancel an event or registration, send a full PUT with the corresponding status set to `CANCELLED`.

| Collection | Optional GET parameters |
| --- | --- |
| /api/venues | search |
| /api/events | search, status |
| /api/speakers | search |
| /api/sessions | eventId, venueId, speakerId, date |
| /api/registrations | eventId, status, search |

GET `/api/dashboard` includes counts and up to five draft or published events starting today or later by the server calendar. Dates use YYYY-MM-DD. Session times are local ISO date-times at whole-second precision. The date filter matches the session start. Registration dates come from the client. Session selection is optional free text.

See the [curl checklist](docs/backend-verification.md) for sample payloads and expected HTTP responses.

## Team

| Name | USN |
| --- | --- |
| Chitrarth Sharma | 1BM25AI043 |
| Rajni Raman Tiwari | 1BM25AI204 |
