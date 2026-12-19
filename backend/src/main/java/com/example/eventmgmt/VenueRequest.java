package com.example.eventmgmt;

import jakarta.validation.constraints.*;
import java.time.*;

public record VenueRequest(
    @NotBlank @Size(max = 32) String venueCode,
    @NotBlank @Size(max = 120) String venueName,
    @NotBlank @Size(max = 255) String address,
    @NotBlank @Size(max = 100) String city,
    @NotNull @Positive Integer capacity,
    @Size(max = 16383) String facilities) {
    void apply(Venue item) {
        item.venueCode = venueCode;
        item.venueName = venueName;
        item.address = address;
        item.city = city;
        item.capacity = capacity;
        item.facilities = facilities;
    }
}
