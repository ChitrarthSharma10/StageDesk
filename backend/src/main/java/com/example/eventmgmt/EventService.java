package com.example.eventmgmt;

import java.util.List;
import org.springframework.stereotype.Service;

@Service
class EventService extends CrudService<Event, EventRequest, EventResponse> {
  private final EventRepository events;
  private final SessionRepository sessions;
  private final RegistrationRepository registrations;

  EventService(
      EventRepository events, SessionRepository sessions, RegistrationRepository registrations) {
    super(events, "Event");
    this.events = events;
    this.sessions = sessions;
    this.registrations = registrations;
  }

  public List<EventResponse> list(String search, EventStatus status) {
    return events.filter(search, status).stream().map(this::response).toList();
  }

  private long count(Event item) {
    return registrations.countByEventAndRegistrationStatus(item, RegistrationStatus.REGISTERED);
  }

  @Override
  Event newItem() {
    return new Event();
  }

  @Override
  EventResponse response(Event item) {
    return EventResponse.from(item, count(item));
  }

  @Override
  void apply(Event item, EventRequest q) {
    reject(
        events.existsByEventCodeAndEventIdNot(
            q.eventCode(), item.eventId == null ? 0 : item.eventId),
        "Duplicate eventCode");
    reject(q.endDate().isBefore(q.startDate()), "Event ends before it starts");
    if (item.eventId != null) {
      reject(count(item) > q.eventCapacity(), "Capacity below active registrations");
      var conflicts =
          sessions.findByEvent(item).stream()
              .filter(
                  s ->
                      s.startDateTime.toLocalDate().isBefore(q.startDate())
                          || s.endDateTime.toLocalDate().isAfter(q.endDate()))
              .map(s -> s.sessionId + " " + s.sessionTitle)
              .toList();
      reject(!conflicts.isEmpty(), "Sessions outside new dates: " + conflicts);
    }
    q.apply(item);
  }

  @Override
  void checkDelete(Event item) {
    reject(
        !sessions.findByEvent(item).isEmpty() || registrations.existsByEvent(item),
        "Event has sessions or registrations. Set status to CANCELLED instead.");
  }
}
