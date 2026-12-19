package com.example.eventmgmt;

import java.time.*;

public record EventResponse(
    Integer eventId,
    String eventCode,
    String eventName,
    String eventType,
    LocalDate startDate,
    LocalDate endDate,
    String description,
    Integer eventCapacity,
    EventStatus eventStatus,
    long registeredCount,
    long availableSeats) {
  static EventResponse from(Event item, long count) {
    return new EventResponse(
        item.eventId,
        item.eventCode,
        item.eventName,
        item.eventType,
        item.startDate,
        item.endDate,
        item.description,
        item.eventCapacity,
        item.eventStatus,
        count,
        item.eventCapacity - count);
  }
}
