# Issues, mismatches and assumptions

Facts found while reading the code against the project template. Nothing here was fixed. `/backend` and `/frontend` were not modified.

## Missing inputs

| # | Item | Fact |
| --- | --- | --- |
| M1 | `/docs/requirements.pdf` | Not in the repository. The template used is `StageDesk skill lab project report.pdf` from the preparer's Downloads folder. Its structure and wording were used as the source of truth. |
| M2 | Template sections | That PDF has 9 sections. The request asked for a Section 10 (final checklist). Section 10 was added after Section 9 and is not part of the template. |
| M3 | `/docs/student-details.txt` | Resolved 21-12-2026. The team gave the details in chat: no separate group name, three members (Ananya Sharma 1BM25AI205, Chitrarth Sharma 1BM25AI043, Rajni Raman Tiwari 1BM25AI204), Skill Lab, AIML, Section 3D, submission date 21-12-2026. The file was created from them. |
| M4 | `/docs/screenshots/` | Missing at the start. Screenshots 1 to 6 were then captured from the running app and GitHub (headless Chrome driven by a script, real pages and real data). Screenshots 7 (Postman) and 8 (MySQL Workbench) are still missing. |
| M5 | Executed tests | MySQL 26.10 (Homebrew) was installed locally, `schema.sql` and `data.sql` were loaded, and the real backend was run. The Postman collection was run with Newman (47 requests, 64 assertions, 0 failed) and all 61 test rows were run through the API (61 pass). The 12 unit tests pass. The UI was exercised only for the venue create, read, update and delete flow. |
| M6 | MySQL Workbench ER export | The template asks for an export from MySQL Workbench. That needs the database and the tool. A diagram rendered from the Mermaid source (derived from `schema.sql`) with mermaid-cli is provided instead. |
| M7 | Dashboard charts | The two chart cards (seats filled, events by status) exist only on the branch `design/restyle`. They are not on `main`, so the report does not describe them. |

## Code versus template

| # | Template statement | Fact in the code |
| --- | --- | --- |
| C1 | Section 3 says the design system has "an indigo accent". | The merged restyle uses a petrol teal (`--sd-brand: #0f5f7a` in `frontend/src/styles.scss`). The report text was written to match the code (teal) and does not say indigo. |
| C2 | Duplicate email test expects "Email already registered for this event". | `RegistrationService` checks capacity first. If the event is full, a duplicate attempt returns "Event is full" instead. The duplicate message appears only while seats remain. |
| C3 | Section 4 lists the rules for sessions as end after start, inside event dates, within venue capacity, no overlaps. | The code also rejects sessions in `COMPLETED` or `CANCELLED` events, requires whole-second times, and checks the venue first, then the speaker. Rules not in the template but enforced: venue capacity cannot drop below an existing session, event capacity cannot drop below active registrations. |
| C4 | Section 4 says "Event dates cannot be changed in a way that leaves existing sessions outside the new range". | Enforced. The check compares dates only, not times. |
| C5 | Template says sessions are scheduled for an event. | A session can be added to a `DRAFT` event. Only registrations require `PUBLISHED`. |
| C6 | Template does not mention session capacity against event capacity. | Not enforced. A session capacity can exceed `eventCapacity`. |
| C7 | Cancelling an event. | Setting `eventStatus` to `CANCELLED` does not change its sessions or registrations. Existing active registrations stay `REGISTERED`. |
| C8 | Section 3 route table lists `/sessions/timetable`. | The router also defines `/timetable` as a second path to the same page. |
| C9 | Section 3 says styling is on top of Bootstrap's reboot, grid and utility classes. | Matches `angular.json`, which loads only `bootstrap-reboot`, `bootstrap-grid` and `bootstrap-utilities` CSS. No Bootstrap JavaScript or component CSS is loaded. |
| C10 | Template says the database login is read from environment variables. | `application.properties` reads `DB_USERNAME` and `DB_PASSWORD` with no default, so the backend will not start without them. `DB_URL` defaults to `jdbc:mysql://localhost:3306/eventdb`. |
| C11 | `registration.attendeeEmail` | No database unique constraint. Uniqueness of an active email per event exists only in the service. A race between two concurrent requests relies on the row lock taken on the event. |

## Repository and tooling

| # | Fact |
| --- | --- |
| R1 | The original root README said "The frontend directory is reserved" and gave no frontend instructions. It was replaced by the new README. |
| R2 | `frontend/README.md` says Node.js 20 or newer. `package.json` has no `engines` field, and Angular ^22.3.0 and TypeScript ~6.0.2 may need a newer Node. The minimum Node version was not verified. |
| R3 | The project targets Java 17. The preparation machine has only JDK 26. The unit tests passed on JDK 26 (compiling for Java 17 through the Spring Boot parent), but they were not run on a JDK 17 runtime. |
| R4 | `frontend/package.json` sets `"packageManager": "npm@12.2.3"`. |

## Assumptions

- The team listed in the README and report is the three members named in the template's Section 1.
- The GitHub repository link is taken from the template: https://github.com/ChitrarthSharma10/StageDesk.
- Example bodies in the Postman collection and test cases use the seed IDs from `docs/data.sql` (event 1 has 5 of 6 seats and session 1 is on 2027-01-20 from 10:00 to 11:00).
- Seed dates are in 2027. The dashboard's upcoming list depends on today's date, so the counts there change over time.
