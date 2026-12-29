# StageDesk

StageDesk is a web application for managing venues, events, speakers, sessions and attendee registrations. Angular calls the Spring Boot API, which stores records in MySQL and checks scheduling conflicts and seat limits.

**First time here?** Start with [local setup](#local-setup). Allow two terminals, one for the API and one for Angular. The API has no authentication. Keep this setup private and use sample data.

| Directory | Contents |
| --- | --- |
| [backend](backend/) | Java API, Maven project and unit tests |
| [frontend](frontend/) | Angular app, npm lockfile and UI tests |
| [docs](docs/) | SQL scripts, ER diagram, API reference, Postman collection and verification steps |

## Features

- Venue, speaker, event, session and registration management with full create, read, update and delete.
- Event lifecycle: `DRAFT`, `PUBLISHED`, `COMPLETED`, `CANCELLED`.
- Session scheduling with venue and speaker clash checks. Back-to-back sessions are allowed.
- Seat capacity per event (`eventCapacity`). Only active registrations count.
- Dashboard with totals, events per status and the next upcoming events.
- Search and filters across the directories, a session timetable and client-side CSV and PDF exports of filtered registrations.

## Additional features

These three features run in the frontend and require no API key or backend changes.

- **Seat availability.** Dashboard cards, Events cards and table, event details and registration event options show “Almost full” from 80% and “Full” at capacity. The seat meters use the same thresholds. Full events remain selectable, and the server enforces the limit.
- **Google Calendar.** Choose **Add to Google Calendar** on a timetable session or in the session list on an event or venue detail page. Review and save the draft in the new tab. The link preserves local wall-clock times and is hidden for cancelled events and incomplete times.
- **Attendee PDFs.** Under **Registrations**, apply any event, status and search filters, then choose **Download PDF** beside **Export CSV**. The landscape roster includes matching cancelled registrations, page numbers and active, cancelled and total counts.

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

## Local setup

### 1. Install and verify the tools

**Recommended Node.js version: 26.15.0** with npm 12.2.3. The [lockfile](frontend/package-lock.json) pins Angular CLI 22.3.2, which requires `^22.22.3 || ^24.15.0 || >=26.0.0`. This means 22.x from 22.22.3, 24.x from 24.15.0, or 26.0.0 and later. Node.js 20 is unsupported. The project includes a local Angular CLI.

| Install | Requirement | Check in a new terminal |
| --- | --- | --- |
| [Git](https://git-scm.com/downloads) | Git CLI | `git --version` |
| [JDK](https://adoptium.net/temurin/releases/?version=17) | Java 17 development kit | `java -version` and `javac -version` |
| [Maven](https://maven.apache.org/download.cgi) | 3.9+ using Java 17 | `mvn -v` |
| [MySQL Community Server](https://dev.mysql.com/downloads/mysql/) | MySQL 8.0.16+ with the mysql client or [Workbench](https://dev.mysql.com/downloads/workbench/) | `SELECT VERSION();` in MySQL |
| [Node.js and npm](https://nodejs.org/en/download) | Use the supported versions above | `node -v` and `npm -v` |

Start the MySQL service and keep its administrator login handy. Workbench is a client and requires a running server. The defaults are MySQL on port 3306, Spring Boot on 8080 and Angular on 4200. Allow internet access for dependency downloads and Google Fonts during the production build.

### 2. Clone the repository

```sh
git clone https://github.com/ChitrarthSharma10/StageDesk.git
cd StageDesk
```

The folder containing `backend/`, `frontend/` and `docs/` is the repository root. Start both terminals here. If you use nvm, run `nvm install` and `nvm use` here to select the tested Node.js version from [.nvmrc](.nvmrc).

### 3. Create the database once

Use a fresh local MySQL instance or confirm that `eventdb` is unused. If you already have a working StageDesk database, skip the imports. Both scripts explicitly select `eventdb`. Running them again can cause duplicate table or key errors.

**Option A — MySQL Workbench.** Connect to your local server as an administrator. Use **File → Open SQL Script** to open and execute all of [schema.sql](docs/schema.sql), then [data.sql](docs/data.sql). Run the second script once for sample records.

**Option B — MySQL CLI.** From the repository root, run the following command in Bash or PowerShell. Enter your local administrator password at the prompt.

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p
```

At the `mysql>` prompt, run these lines in order. The paths are relative to the folder where you launched the client.

```text
SOURCE docs/schema.sql
SOURCE docs/data.sql
```

**For either option**, check the import in the same MySQL session.

```sql
SHOW TABLES FROM eventdb;
SELECT registrationStatus, COUNT(*) AS total
FROM eventdb.registration
GROUP BY registrationStatus;
```

Expect five tables and, after seeding, 12 REGISTERED and 3 CANCELLED registrations.

Use a local account with read and write access to `eventdb`. If you need one, replace the password placeholder below with a unique local password before executing the SQL as an administrator. Skip this step if the account already exists.

```sql
CREATE USER 'stagedesk'@'localhost' IDENTIFIED BY '<choose-a-local-password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON eventdb.* TO 'stagedesk'@'localhost';
```

Type `exit` to leave the mysql client. Spring Boot validates the existing schema at startup. It does not create tables or import sample data.

### 4. Terminal A — configure and start Spring Boot

Set the following variables in the shell that will run Maven. Use the account from step 3. Keep database credentials out of Git and the Angular app.

| Variable | Value |
| --- | --- |
| `DB_USERNAME` | Required MySQL username, for example `stagedesk` |
| `DB_PASSWORD` | Required password for that account |
| `DB_URL` | Optional. Defaults to `jdbc:mysql://localhost:3306/eventdb`. Adjust the port if needed. |

**macOS or Linux** — run `bash` first if your default shell is different.

```bash
export DB_USERNAME=stagedesk
read -rsp "MySQL password: " DB_PASSWORD
echo
export DB_PASSWORD
# Optional override for a different port
# export DB_URL=jdbc:mysql://localhost:3307/eventdb
```

**Windows PowerShell**

```powershell
$env:DB_USERNAME = 'stagedesk'
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'MySQL password' -AsSecureString)).Password
# Optional override for a different port
# $env:DB_URL = 'jdbc:mysql://localhost:3307/eventdb'
```

**Both platforms** — run from the repository root in the same terminal.

```sh
cd backend
mvn clean test
mvn spring-boot:run
```

Leave the server running. Open [the dashboard API](http://localhost:8080/api/dashboard) in a browser. A fresh seed returns JSON with 4 events, 5 venues, 5 speakers, 8 sessions, 12 active registrations and 3 cancellations. If this fails, resolve the backend error before starting Angular.

### 5. Terminal B — install and start Angular

From the repository root in a second terminal, install the exact versions in the committed lockfile.

```sh
cd frontend
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). Check the dashboard totals against the API, then open **Events** and search for **Sensor Lab**. The seeded workshop has 5 of 6 seats filled. The upcoming list depends on the server date and can be empty after the sample events have passed.

### 6. Stop and restart

Press Ctrl+C in each server terminal to stop the app. On later runs start MySQL, set the backend variables again in any new shell and run `mvn spring-boot:run` from `backend/`. Run `npm start` from `frontend/`. Repeat `npm ci` when the lockfile changes. Keep your existing database between runs.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Angular reports an unsupported Node version | Check `node -v` in Terminal B, switch to the recommended version, then run `npm ci` again. |
| Maven reports an invalid Java release | Check `mvn -v`. Set `JAVA_HOME` to the JDK 17 directory and add its bin directory to PATH. |
| Database connection refused or access denied | Check MySQL is running, the JDBC port matches and the same username and password work in Workbench. Confirm the variables are set in Terminal A. |
| Missing table or schema validation error | Confirm `DB_URL` selects the instance where you ran the schema script. Check `SHOW TABLES FROM eventdb;` before attempting another import. |
| UI loads but requests fail | Open the dashboard API directly. Use exactly `http://localhost:4200` in the browser, the origin allowed by [WebConfig](backend/src/main/java/com/example/eventmgmt/WebConfig.java). |
| Port already in use | Stop the conflicting local process before restarting. Accepting a different Angular port also changes the browser origin. |

## Tests

- From `frontend/`, run `npm test -- --watch=false` for a single test run and `npm run build` for a production build. See the [frontend guide](frontend/README.md) for routes and manual checks.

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
