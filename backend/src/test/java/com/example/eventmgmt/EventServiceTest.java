package com.example.eventmgmt;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.*;
import java.util.List;
import org.junit.jupiter.api.*;

class EventServiceTest {
  EventRepository events = mock(EventRepository.class);
  SessionRepository sessions = mock(SessionRepository.class);
  RegistrationRepository registrations = mock(RegistrationRepository.class);
  Event event = new Event();
  LocalDate day = LocalDate.of(2027, 1, 20);

  @BeforeEach
  void setup() {
    event.eventId = 1;
    event.startDate = day;
    event.endDate = day;
    event.eventStatus = EventStatus.PUBLISHED;
    event.eventCapacity = 1;
    when(events.lockById(1)).thenReturn(java.util.Optional.of(event));
  }

  @Test
  void dateChangeListsSession() {
    Session session = new Session();
    session.sessionId = 7;
    session.sessionTitle = "Wiring";
    session.startDateTime = day.atTime(9, 0);
    session.endDateTime = day.atTime(10, 0);
    when(sessions.findByEvent(event)).thenReturn(List.of(session));
    var service = new EventService(events, sessions, registrations);
    var request =
        new EventRequest(
            "LAB", "Lab", "Tech", day.plusDays(1), day.plusDays(1), null, 1, EventStatus.PUBLISHED);
    var error = assertThrows(BusinessRuleException.class, () -> service.update(1, request));
    assertTrue(error.getMessage().contains("7 Wiring"));
  }
}
