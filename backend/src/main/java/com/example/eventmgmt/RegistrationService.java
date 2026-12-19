package com.example.eventmgmt;

import java.util.List;
import org.springframework.stereotype.Service;

@Service
class RegistrationService
    extends CrudService<Registration, RegistrationRequest, RegistrationResponse> {
  private final RegistrationRepository registrations;
  private final EventRepository events;

  RegistrationService(RegistrationRepository registrations, EventRepository events) {
    super(registrations, "Registration");
    this.registrations = registrations;
    this.events = events;
  }

  public List<RegistrationResponse> list(
      String search, RegistrationStatus status, Integer eventId) {
    return registrations.filter(search, status, eventId).stream().map(this::response).toList();
  }

  @Override
  Registration newItem() {
    return new Registration();
  }

  @Override
  RegistrationResponse response(Registration item) {
    return RegistrationResponse.from(item);
  }

  @Override
  void apply(Registration item, RegistrationRequest q) {
    boolean creating = item.registrationId == null;
    reject(
        !creating && !item.event.eventId.equals(q.eventId()), "Cannot change registration event");
    var event = lock(events, q.eventId(), "Event");
    boolean activating = creating || item.registrationStatus == RegistrationStatus.CANCELLED;
    if (creating || (activating && q.registrationStatus() == RegistrationStatus.REGISTERED))
      reject(event.eventStatus != EventStatus.PUBLISHED, "Registration requires a published event");
    if (q.registrationStatus() == RegistrationStatus.REGISTERED) {
      if (activating)
        reject(
            registrations.countByEventAndRegistrationStatus(event, RegistrationStatus.REGISTERED)
                >= event.eventCapacity,
            "Event is full");
      reject(
          registrations
              .existsByEventAndAttendeeEmailIgnoreCaseAndRegistrationStatusAndRegistrationIdNot(
                  event,
                  q.attendeeEmail(),
                  RegistrationStatus.REGISTERED,
                  creating ? 0 : item.registrationId),
          "Email already registered for this event");
    }
    item.event = event;
    q.apply(item);
  }

  @Override
  void checkDelete(Registration item) {
    reject(
        item.registrationStatus != RegistrationStatus.CANCELLED,
        "Cancel registration before deletion");
  }
}
