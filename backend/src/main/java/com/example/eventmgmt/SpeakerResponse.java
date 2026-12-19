package com.example.eventmgmt;

import java.time.*;

public record SpeakerResponse(
    Integer speakerId,
    String speakerName,
    String organisation,
    String email,
    String phone,
    String expertise) {
  static SpeakerResponse from(Speaker item) {
    return new SpeakerResponse(
        item.speakerId,
        item.speakerName,
        item.organisation,
        item.email,
        item.phone,
        item.expertise);
  }
}
