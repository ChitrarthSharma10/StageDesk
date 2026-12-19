package com.example.eventmgmt;

import jakarta.validation.constraints.*;
import java.time.*;

public record SessionRequest(
    @NotNull @Positive Integer eventId,
    @NotNull @Positive Integer venueId,
    @NotNull @Positive Integer speakerId,
    @NotBlank @Size(max = 160) String sessionTitle,
    @NotNull LocalDateTime startDateTime,
    @NotNull LocalDateTime endDateTime,
    @NotNull @Positive Integer sessionCapacity) {
    void apply(Session item) {
        item.sessionTitle = sessionTitle;
        item.startDateTime = startDateTime;
        item.endDateTime = endDateTime;
        item.sessionCapacity = sessionCapacity;
    }
}
