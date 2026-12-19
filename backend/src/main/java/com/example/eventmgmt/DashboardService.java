package com.example.eventmgmt;

import java.time.LocalDate;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class DashboardService {
  private final EventRepository events;
  private final VenueRepository venues;
  private final SpeakerRepository speakers;
  private final SessionRepository sessions;
  private final RegistrationRepository registrations;

  DashboardService(
      EventRepository events,
      VenueRepository venues,
      SpeakerRepository speakers,
      SessionRepository sessions,
      RegistrationRepository registrations) {
    this.events = events;
    this.venues = venues;
    this.speakers = speakers;
    this.sessions = sessions;
    this.registrations = registrations;
  }

  @Transactional(readOnly = true)
  public DashboardResponse summary() {
    var counts = new EnumMap<EventStatus, Long>(EventStatus.class);
    for (var status : EventStatus.values()) counts.put(status, events.countByEventStatus(status));
    var upcoming =
        events
            .findTop5ByStartDateGreaterThanEqualAndEventStatusInOrderByStartDateAscEventIdAsc(
                LocalDate.now(), List.of(EventStatus.PUBLISHED, EventStatus.DRAFT))
            .stream()
            .map(
                event ->
                    EventResponse.from(
                        event,
                        registrations.countByEventAndRegistrationStatus(
                            event, RegistrationStatus.REGISTERED)))
            .toList();
    return new DashboardResponse(
        events.count(),
        venues.count(),
        speakers.count(),
        sessions.count(),
        registrations.countByRegistrationStatus(RegistrationStatus.REGISTERED),
        registrations.countByRegistrationStatus(RegistrationStatus.CANCELLED),
        counts,
        upcoming);
  }
}
