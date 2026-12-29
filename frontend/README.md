# StageDesk Frontend

Angular standalone client for the **StageDesk** Event Venue and Registration Management System, built against the Spring Boot + MySQL REST API (`http://localhost:8080/api`).

## First run

For a new checkout, follow the [full local setup](../README.md#local-setup) to clone the repository, install Java 17 and Maven, initialize MySQL, set database credentials and start Spring Boot. Leave that terminal running. Verify that [the dashboard API](http://localhost:8080/api/dashboard) returns JSON before checking UI data.

**Node.js requirement** — Angular CLI 22.3.2 in [package-lock.json](package-lock.json) requires `^22.22.3 || ^24.15.0 || >=26.0.0`. Use 22.x from 22.22.3, 24.x from 24.15.0, or 26.0.0 and later. Node.js 20 is unsupported. The root [.nvmrc](../.nvmrc) selects the tested Node.js 26.15.0. [package.json](package.json) specifies npm 12.2.3 and has no separate Node.js engines constraint.

In a second terminal, start at the repository root. If you are already in `frontend/`, skip the first line.

```sh
cd frontend
node -v
npm -v
npm ci
npm start
```

The npm scripts use the local Angular CLI. Open [http://localhost:4200](http://localhost:4200) and check that the dashboard counts match the API. With fresh sample data, Events should list Sensor Lab, Developer Day, Design Week and Open Cities.

## Configuration and restarts

- The development and production [environment files](src/environments/) both point to `http://localhost:8080/api`. Calls go directly to Spring Boot. The included proxy configuration is unnecessary for this setup.
- Spring Boot allows the origin `http://localhost:4200`. If the browser reports a CORS error, check the hostname and port. Resolve any port conflict before restarting.
- Only Spring Boot needs the database credentials. Keep them out of the browser bundle.
- Stop Angular with Ctrl+C. Run `npm start` again from `frontend/` when you return. Use `npm ci` after switching Node versions or updating the lockfile.

## Tests and production build

Run these commands from `frontend/` after installing dependencies. Tests use mocked HTTP responses. The production build needs internet access to inline Google Fonts.

```sh
npm test -- --watch=false
npm run build
```

Build output goes to `dist/stagedesk-frontend/`. The default API address is local, so an online deployment would need a reachable API URL and corresponding backend CORS configuration.

## Additional features

These three features run in the frontend and require no API key or backend changes.

| Feature | Where to find it | How it works |
| --- | --- | --- |
| Seat-fill tags | Dashboard, Events cards and table, event details, registration form and quick registration | Amber at 80% with seats left, red at 100%. Full events remain selectable for server-side validation. |
| Add to Google Calendar | Timetable, event details and venue details | Opens a draft in a new tab. The URL uses local start and end times and the venue address where loaded. Only sessions with both times and a known, non-cancelled event get a link. |
| Download PDF | Registrations, next to Export CSV | Uses the same filtered records as CSV. The first click loads jsPDF and AutoTable. Each A4 landscape page repeats the headings, totals and page count. Filtering by event removes the redundant event column. Empty results disable download. |

To check the seeded workshop, open Sensor Lab (5/6), register one more attendee, and return to Events to see **Full**. Cancel the test registration to release its seat. For a filtered PDF, select Sensor Lab, choose Cancelled and search for Farah. The original seed returns one cancelled attendee. The filename uses the event code or `all` and the local date.

## Implemented Routes

| Route | Feature |
| --- | --- |
| `/dashboard` | Live totals, event status breakdown, scroll-snapped upcoming events with seat capacity meters, and upcoming sessions |
| `/directory` | Unified tabbed Venue & Speaker directory with search and slide-over filters |
| `/venues`, `/venues/new`, `/venues/:id`, `/venues/:id/edit` | Venue inventory, detail with hosted sessions, create/edit forms, confirmed delete with 409 handling |
| `/speakers`, `/speakers/new`, `/speakers/:id`, `/speakers/:id/edit` | Speaker directory, detail with assigned sessions, create/edit forms, confirmed delete with 409 handling |
| `/events`, `/events/new`, `/events/:id`, `/events/:id/edit` | Event catalog, reactive form with date-range validation, detail page with live capacity, embedded sessions/registrations, cancel via PUT, and 409 conflict surfacing |
| `/sessions`, `/sessions/timetable`, `/timetable`, `/sessions/new`, `/sessions/:id/edit` | Grouped timetable (Date → Venue → Start Time) + scroll-snap day columns, quick-inspect drawer, and session scheduling with venue/speaker overlap conflict banners |
| `/registrations`, `/registrations/new`, `/registrations/:id/edit` | Attendee registrations with search/event/status filters, detail inspect drawer, quick-register slide-over drawer, cancel/reactivate via PUT, confirmed delete (cancelled only), and client-side CSV and PDF exports |

## Connected REST API Endpoints

All Angular services target `http://localhost:8080/api`:

| Resource | Methods & Paths | Query Parameters |
| --- | --- | --- |
| Dashboard | `GET /api/dashboard` | — |
| Venues | `GET/POST /api/venues`, `GET/PUT/DELETE /api/venues/{id}` | `search` |
| Speakers | `GET/POST /api/speakers`, `GET/PUT/DELETE /api/speakers/{id}` | `search` |
| Events | `GET/POST /api/events`, `GET/PUT/DELETE /api/events/{id}` | `search`, `status` |
| Sessions | `GET/POST /api/sessions`, `GET/PUT/DELETE /api/sessions/{id}` | `eventId`, `venueId`, `speakerId`, `date` |
| Registrations | `GET/POST /api/registrations`, `GET/PUT/DELETE /api/registrations/{id}` | `eventId`, `status`, `search` |

## End-to-End Verification Scenarios

1. Create an event, venue, and speaker, then schedule a session on `/sessions/new`.
2. Attempt a venue or speaker time overlap and verify the `409 Conflict` banner displays the backend rejection (`Venue already booked` / `Speaker already booked`).
3. Register attendees on a `PUBLISHED` event, verify live seat capacity updates, and confirm over-capacity returns `409 Event is full`.
4. Cancel a registration via the confirmation modal and confirm the active registration count decreases immediately (and cancelled rows can then be deleted).
5. Update an event's dates so an existing session falls outside the range and verify `409 Sessions outside new dates: [...]` is shown without losing form values.
