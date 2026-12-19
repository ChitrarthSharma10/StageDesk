package com.example.eventmgmt;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.*;
import org.junit.jupiter.api.*;

class SessionServiceTest {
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

  VenueRepository venues = mock(VenueRepository.class);
  SpeakerRepository speakers = mock(SpeakerRepository.class);
  SessionService service = new SessionService(sessions, events, venues, speakers);
  Venue venue = new Venue();
  Speaker speaker = new Speaker();
  LocalDateTime start = day.atTime(10, 0), end = start.plusHours(1);

  @BeforeEach
  void resources() {
    venue.capacity = 10;
    when(venues.lockById(1)).thenReturn(java.util.Optional.of(venue));
    when(speakers.lockById(1)).thenReturn(java.util.Optional.of(speaker));
    when(sessions.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
  }

  SessionRequest request() {
    return new SessionRequest(1, 1, 1, "Lab", start, end, 10);
  }

  void conflict(String expected) {
    var ex = assertThrows(BusinessRuleException.class, () -> service.create(request()));
    assertTrue(ex.getMessage().contains(expected));
  }

  @Test
  void venueOverlap() {
    when(sessions.overlapsVenue(venue, 0, start, end)).thenReturn(true);
    conflict("Venue");
  }

  @Test
  void speakerOverlap() {
    when(sessions.overlapsSpeaker(speaker, 0, start, end)).thenReturn(true);
    conflict("Speaker");
  }

  @Test
  void backToBack() {
    var previousEnd = start;
    when(sessions.overlapsVenue(venue, 0, start, end)).thenReturn(start.isBefore(previousEnd));
    assertEquals(start, service.create(request()).startDateTime());
    verify(sessions).overlapsSpeaker(speaker, 0, start, end);
  }

  @Test
  void outsideDates() {
    end = day.plusDays(1).atStartOfDay();
    conflict("outside");
  }

  @Test
  void oversized() {
    venue.capacity = 9;
    conflict("capacity");
  }

  @Test
  void closed() {
    event.eventStatus = EventStatus.COMPLETED;
    conflict("closed");
  }
}
