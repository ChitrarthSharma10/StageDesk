# StageDesk Frontend

Angular standalone client for the **StageDesk** Event Venue and Registration Management System, built against the Spring Boot + MySQL REST API (`http://localhost:8080/api`).

## Prerequisites

- **Node.js** 20+ and **npm**
- **StageDesk Spring Boot backend** running on `http://localhost:8080` with MySQL 8 initialized via `docs/schema.sql` and `docs/data.sql`

## Setup & Run

```bash
cd frontend
npm install
npm start
```

Open [http://localhost:4200](http://localhost:4200) in your browser.

- API base URL is configured in `src/environments/environment.ts` (`http://localhost:8080/api`).
- An optional dev proxy is also provided in `proxy.conf.json` if you prefer `ng serve --proxy-config proxy.conf.json`.

## Production Build & Unit Tests

```bash
cd frontend
npm run build
npm test -- --watch=false
```

## Implemented Routes

| Route | Feature |
| --- | --- |
| `/dashboard` | Live totals, event status breakdown, scroll-snapped upcoming events with seat capacity meters, and upcoming sessions |
| `/directory` | Unified tabbed Venue & Speaker directory with search and slide-over filters |
| `/venues`, `/venues/new`, `/venues/:id`, `/venues/:id/edit` | Venue inventory, detail with hosted sessions, create/edit forms, confirmed delete with 409 handling |
| `/speakers`, `/speakers/new`, `/speakers/:id`, `/speakers/:id/edit` | Speaker directory, detail with assigned sessions, create/edit forms, confirmed delete with 409 handling |
| `/events`, `/events/new`, `/events/:id`, `/events/:id/edit` | Event catalog, reactive form with date-range validation, detail page with live capacity, embedded sessions/registrations, cancel via PUT, and 409 conflict surfacing |
| `/sessions`, `/sessions/timetable`, `/timetable`, `/sessions/new`, `/sessions/:id/edit` | Grouped timetable (Date → Venue → Start Time) + scroll-snap day columns, quick-inspect drawer, and session scheduling with venue/speaker overlap conflict banners |
| `/registrations`, `/registrations/new`, `/registrations/:id/edit` | Attendee registrations with search/event/status filters, detail inspect drawer, quick-register slide-over drawer, cancel/reactivate via PUT, confirmed delete (cancelled only), and client-side CSV export |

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
