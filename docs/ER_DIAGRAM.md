# StageDesk ER diagram

Derived from [schema.sql](schema.sql). Database `eventdb`, MySQL 8, InnoDB.

```mermaid
erDiagram
    VENUE ||--o{ SESSION : "hosts (venueId)"
    EVENT ||--o{ SESSION : "contains (eventId)"
    SPEAKER ||--o{ SESSION : "delivers (speakerId)"
    EVENT ||--o{ REGISTRATION : "receives (eventId)"

    VENUE {
        int venueId PK
        varchar venueCode UK "NOT NULL, unique"
        varchar venueName
        varchar address
        varchar city
        int capacity "CHECK capacity > 0"
        text facilities "nullable"
    }
    EVENT {
        int eventId PK
        varchar eventCode UK "NOT NULL, unique"
        varchar eventName
        varchar eventType
        date startDate
        date endDate
        text description "nullable"
        int eventCapacity "CHECK eventCapacity > 0"
        varchar eventStatus "DRAFT, PUBLISHED, COMPLETED, CANCELLED"
    }
    SPEAKER {
        int speakerId PK
        varchar speakerName
        varchar organisation "nullable"
        varchar email UK "NOT NULL, unique"
        varchar phone "nullable"
        varchar expertise "nullable"
    }
    SESSION {
        int sessionId PK
        int eventId FK "NOT NULL"
        int venueId FK "NOT NULL"
        int speakerId FK "NOT NULL"
        varchar sessionTitle
        datetime startDateTime
        datetime endDateTime
        int sessionCapacity "CHECK sessionCapacity > 0"
    }
    REGISTRATION {
        int registrationId PK
        int eventId FK "NOT NULL"
        varchar attendeeName
        varchar attendeeEmail
        varchar phone "nullable"
        date registrationDate
        varchar registrationStatus "REGISTERED, CANCELLED"
        text sessionSelection "nullable free text"
    }
```

## Relationships

| Parent | Child | Cardinality | Foreign key | Optional? |
| --- | --- | --- | --- | --- |
| Venue | Session | one to many | `session.venueId` | No. `NOT NULL`, so every session has exactly one venue. A venue may have zero sessions. |
| Event | Session | one to many | `session.eventId` | No. `NOT NULL`. An event may have zero sessions. |
| Speaker | Session | one to many | `session.speakerId` | No. `NOT NULL`. A speaker may have zero sessions. |
| Event | Registration | one to many | `registration.eventId` | No. `NOT NULL`. An event may have zero registrations. |

The child side of each relationship is mandatory. The parent side is optional in the sense that a parent row may exist with no children. There are no nullable foreign keys, no many-to-many tables and no foreign keys on `venue`, `event` or `speaker`. In the diagram the `o{` symbol means "zero or more" children.

## Constraints and indexes

- Unique: `venue.venueCode`, `event.eventCode`, `speaker.email`.
- `registration.attendeeEmail` is not unique in the schema. Uniqueness of an *active* email per event is enforced in `RegistrationService`, not in the database.
- CHECK: `venue.capacity > 0`, `event.eventCapacity > 0`, `session.sessionCapacity > 0`, `event.eventStatus IN (...)`, `registration.registrationStatus IN (...)`.
- Indexes: `session(venueId, startDateTime)`, `session(speakerId, startDateTime)`, `registration(eventId, registrationStatus)`.
- Foreign keys have no `ON DELETE` action, so deleting a referenced parent row is blocked by the database. The service layer also checks first and returns 409 with a message.

## Image

`er-diagram.png` is rendered from the Mermaid source above. See the note in [submission/SUBMISSION_CHECKLIST.md](submission/SUBMISSION_CHECKLIST.md) if the image could not be regenerated on your machine. The template also asks for an export from MySQL Workbench (Database > Reverse Engineer) for the final report. That export is not produced here.
