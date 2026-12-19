package com.example.eventmgmt;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.*;
import org.junit.jupiter.api.*;

class RegistrationServiceTest {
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

  RegistrationService service = new RegistrationService(registrations, events);
  RegistrationRequest request =
      new RegistrationRequest(
          1, "Ann", "ann@example.org", null, day, RegistrationStatus.REGISTERED, null);

  @BeforeEach
  void saves() {
    when(registrations.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
  }

  @Test
  void full() {
    when(registrations.countByEventAndRegistrationStatus(event, RegistrationStatus.REGISTERED))
        .thenReturn(1L);
    assertThrows(BusinessRuleException.class, () -> service.create(request));
  }

  @Test
  void cancelledDoesNotUseSeat() {
    when(registrations.countByEventAndRegistrationStatus(event, RegistrationStatus.CANCELLED))
        .thenReturn(1L);
    assertEquals(RegistrationStatus.REGISTERED, service.create(request).registrationStatus());
    verify(registrations).countByEventAndRegistrationStatus(event, RegistrationStatus.REGISTERED);
  }

  void existing(RegistrationStatus status) {
    when(registrations
            .existsByEventAndAttendeeEmailIgnoreCaseAndRegistrationStatusAndRegistrationIdNot(
                event, request.attendeeEmail(), status, 0))
        .thenReturn(true);
  }

  @Test
  void duplicateActive() {
    existing(RegistrationStatus.REGISTERED);
    assertThrows(BusinessRuleException.class, () -> service.create(request));
  }

  @Test
  void reRegisterAfterCancellation() {
    existing(RegistrationStatus.CANCELLED);
    assertEquals(request.attendeeEmail(), service.create(request).attendeeEmail());
  }

  @Test
  void cannotReactivateWhenFull() {
    Registration old = new Registration();
    old.registrationId = 2;
    old.event = event;
    old.registrationStatus = RegistrationStatus.CANCELLED;
    when(registrations.lockById(2)).thenReturn(java.util.Optional.of(old));
    when(registrations.countByEventAndRegistrationStatus(event, RegistrationStatus.REGISTERED))
        .thenReturn(1L);
    assertThrows(BusinessRuleException.class, () -> service.update(2, request));
  }
}
