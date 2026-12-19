package com.example.eventmgmt;

import jakarta.validation.constraints.*;
import java.time.*;

public record SpeakerRequest(
    @NotBlank @Size(max = 120) String speakerName,
    @Size(max = 150) String organisation,
    @NotBlank @Size(max = 254) @Email String email,
    @Size(max = 16) @Pattern(regexp = "[+]?[0-9]{10,15}") String phone,
    @Size(max = 255) String expertise) {
    void apply(Speaker item) {
        item.speakerName = speakerName;
        item.organisation = organisation;
        item.email = email;
        item.phone = phone;
        item.expertise = expertise;
    }
}
