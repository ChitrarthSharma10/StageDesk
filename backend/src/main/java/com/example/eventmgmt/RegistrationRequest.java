package com.example.eventmgmt;

import jakarta.validation.constraints.*;
import java.time.*;

public record RegistrationRequest(
    @NotNull @Positive Integer eventId,
    @NotBlank @Size(max = 120) String attendeeName,
    @NotBlank @Size(max = 254) @Email String attendeeEmail,
    @Size(max = 16) @Pattern(regexp = "[+]?[0-9]{10,15}") String phone,
    @NotNull LocalDate registrationDate,
    @NotNull RegistrationStatus registrationStatus,
    @Size(max = 16383) String sessionSelection) {
    void apply(Registration item) {
        item.attendeeName = attendeeName;
        item.attendeeEmail = attendeeEmail;
        item.phone = phone;
        item.registrationDate = registrationDate;
        item.registrationStatus = registrationStatus;
        item.sessionSelection = sessionSelection;
    }
}
