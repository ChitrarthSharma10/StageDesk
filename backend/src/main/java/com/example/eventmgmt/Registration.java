package com.example.eventmgmt;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "`registration`")
public class Registration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer registrationId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "eventId", nullable = false)
    public Event event;

    @Column(nullable = false, length = 120)
    public String attendeeName;

    @Column(nullable = false, length = 254)
    public String attendeeEmail;

    @Column(length = 16)
    public String phone;

    @Column(nullable = false)
    public LocalDate registrationDate;

    @Enumerated(EnumType.STRING)
    @org.hibernate.annotations.JdbcTypeCode(java.sql.Types.VARCHAR)
    @Column(nullable = false, length = 16)
    public RegistrationStatus registrationStatus;

    @Column(columnDefinition = "TEXT")
    public String sessionSelection;
}
