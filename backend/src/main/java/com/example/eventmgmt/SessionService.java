package com.example.eventmgmt;

import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
class SessionService extends CrudService<Session, SessionRequest, SessionResponse> {
  private final SessionRepository sessions;
  private final EventRepository events;
  private final VenueRepository venues;
  private final SpeakerRepository speakers;

  SessionService(
      SessionRepository sessions,
      EventRepository events,
      VenueRepository venues,
      SpeakerRepository speakers) {
    super(sessions, "Session");
    this.sessions = sessions;
    this.events = events;
    this.venues = venues;
    this.speakers = speakers;
  }

  public List<SessionResponse> list(
      Integer eventId, Integer venueId, Integer speakerId, LocalDate date) {
    return sessions
        .filter(
            eventId,
            venueId,
            speakerId,
            date == null ? null : date.atStartOfDay(),
            date == null ? null : date.plusDays(1).atStartOfDay())
        .stream()
        .map(this::response)
        .toList();
  }

  @Override
  Session newItem() {
    return new Session();
  }

  @Override
  SessionResponse response(Session item) {
    return SessionResponse.from(item);
  }

  @Override
  void apply(Session item, SessionRequest q) {
    var start = q.startDateTime();
    var end = q.endDateTime();
    reject(start.getNano() != 0 || end.getNano() != 0, "Use whole seconds for session times");
    reject(!end.isAfter(start), "Session end must follow start");
    var event = lock(events, q.eventId(), "Event");
    boolean entering = item.sessionId == null || !item.event.eventId.equals(q.eventId());
    reject(
        entering
            && (event.eventStatus == EventStatus.COMPLETED
                || event.eventStatus == EventStatus.CANCELLED),
        "Cannot schedule in a closed event");
    reject(
        start.toLocalDate().isBefore(event.startDate) || end.toLocalDate().isAfter(event.endDate),
        "Session outside event dates");
    var venue = lock(venues, q.venueId(), "Venue");
    reject(q.sessionCapacity() > venue.capacity, "Session exceeds venue capacity");
    var speaker = lock(speakers, q.speakerId(), "Speaker");
    int excluded = item.sessionId == null ? 0 : item.sessionId;
    reject(sessions.overlapsVenue(venue, excluded, start, end), "Venue already booked");
    reject(sessions.overlapsSpeaker(speaker, excluded, start, end), "Speaker already booked");
    item.event = event;
    item.venue = venue;
    item.speaker = speaker;
    q.apply(item);
  }

  @Override
  void checkDelete(Session item) {
    // Sessions have no dependent records.
  }
}
