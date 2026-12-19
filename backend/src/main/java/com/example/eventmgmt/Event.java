package com.example.eventmgmt;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "`event`")
public class Event {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer eventId;

    @Column(nullable = false, unique = true, length = 32)
    public String eventCode;

    @Column(nullable = false, length = 120)
    public String eventName;

    @Column(nullable = false, length = 60)
    public String eventType;

    @Column(nullable = false)
    public LocalDate startDate;

    @Column(nullable = false)
    public LocalDate endDate;

    @Column(columnDefinition = "TEXT")
    public String description;

    @Column(nullable = false)
    public Integer eventCapacity;

    @Enumerated(EnumType.STRING)
    @org.hibernate.annotations.JdbcTypeCode(java.sql.Types.VARCHAR)
    @Column(nullable = false, length = 16)
    public EventStatus eventStatus;
}
