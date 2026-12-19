package com.example.eventmgmt;

import jakarta.validation.constraints.*;
import java.time.*;

public record EventRequest(
    @NotBlank @Size(max = 32) String eventCode,
    @NotBlank @Size(max = 120) String eventName,
    @NotBlank @Size(max = 60) String eventType,
    @NotNull LocalDate startDate,
    @NotNull LocalDate endDate,
    @Size(max = 16383) String description,
    @NotNull @Positive Integer eventCapacity,
    @NotNull EventStatus eventStatus) {
    void apply(Event item) {
        item.eventCode = eventCode;
        item.eventName = eventName;
        item.eventType = eventType;
        item.startDate = startDate;
        item.endDate = endDate;
        item.description = description;
        item.eventCapacity = eventCapacity;
        item.eventStatus = eventStatus;
    }
}
