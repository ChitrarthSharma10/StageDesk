package com.example.eventmgmt;

import java.time.*;

public record VenueResponse(
    Integer venueId,
    String venueCode,
    String venueName,
    String address,
    String city,
    Integer capacity,
    String facilities) {
  static VenueResponse from(Venue item) {
    return new VenueResponse(
        item.venueId,
        item.venueCode,
        item.venueName,
        item.address,
        item.city,
        item.capacity,
        item.facilities);
  }
}
