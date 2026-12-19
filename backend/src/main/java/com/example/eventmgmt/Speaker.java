package com.example.eventmgmt;

import jakarta.persistence.*;

@Entity
@Table(name = "`speaker`")
public class Speaker {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer speakerId;

    @Column(nullable = false, length = 120)
    public String speakerName;

    @Column(length = 150)
    public String organisation;

    @Column(nullable = false, unique = true, length = 254)
    public String email;

    @Column(length = 16)
    public String phone;

    @Column(length = 255)
    public String expertise;
}
