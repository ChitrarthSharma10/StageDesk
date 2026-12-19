package com.example.eventmgmt;

import jakarta.persistence.*;

@Entity
@Table(name = "`venue`")
public class Venue {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer venueId;

    @Column(nullable = false, unique = true, length = 32)
    public String venueCode;

    @Column(nullable = false, length = 120)
    public String venueName;

    @Column(nullable = false, length = 255)
    public String address;

    @Column(nullable = false, length = 100)
    public String city;

    @Column(nullable = false)
    public Integer capacity;

    @Column(columnDefinition = "TEXT")
    public String facilities;
}
