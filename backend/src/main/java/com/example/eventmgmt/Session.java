package com.example.eventmgmt;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "`session`")
public class Session {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer sessionId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "eventId", nullable = false)
    public Event event;

    @ManyToOne(optional = false)
    @JoinColumn(name = "venueId", nullable = false)
    public Venue venue;

    @ManyToOne(optional = false)
    @JoinColumn(name = "speakerId", nullable = false)
    public Speaker speaker;

    @Column(nullable = false, length = 160)
    public String sessionTitle;

    @Column(nullable = false, columnDefinition = "DATETIME")
    public LocalDateTime startDateTime;

    @Column(nullable = false, columnDefinition = "DATETIME")
    public LocalDateTime endDateTime;

    @Column(nullable = false)
    public Integer sessionCapacity;
}
