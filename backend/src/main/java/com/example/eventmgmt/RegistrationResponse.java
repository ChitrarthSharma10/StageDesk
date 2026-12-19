package com.example.eventmgmt;

import java.time.*;

public record RegistrationResponse(
    Integer registrationId,
    Integer eventId,
    String eventName,
    String attendeeName,
    String attendeeEmail,
    String phone,
    LocalDate registrationDate,
    RegistrationStatus registrationStatus,
    String sessionSelection) {
  static RegistrationResponse from(Registration item) {
    return new RegistrationResponse(
        item.registrationId,
        item.event.eventId,
        item.event.eventName,
        item.attendeeName,
        item.attendeeEmail,
        item.phone,
        item.registrationDate,
        item.registrationStatus,
        item.sessionSelection);
  }
}
