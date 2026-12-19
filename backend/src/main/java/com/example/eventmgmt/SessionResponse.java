package com.example.eventmgmt;

import java.time.*;

public record SessionResponse(
    Integer sessionId,
    Integer eventId,
    String eventName,
    Integer venueId,
    String venueName,
    Integer speakerId,
    String speakerName,
    String sessionTitle,
    LocalDateTime startDateTime,
    LocalDateTime endDateTime,
    Integer sessionCapacity) {
  static SessionResponse from(Session item) {
    return new SessionResponse(
        item.sessionId,
        item.event.eventId,
        item.event.eventName,
        item.venue.venueId,
        item.venue.venueName,
        item.speaker.speakerId,
        item.speaker.speakerName,
        item.sessionTitle,
        item.startDateTime,
        item.endDateTime,
        item.sessionCapacity);
  }
}
