CREATE DATABASE IF NOT EXISTS eventdb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE eventdb;

CREATE TABLE `venue` (
    venueId INT AUTO_INCREMENT PRIMARY KEY,
    venueCode VARCHAR(32) NOT NULL UNIQUE,
    venueName VARCHAR(120) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    capacity INT NOT NULL CHECK (capacity > 0),
    facilities TEXT
) ENGINE=InnoDB;

CREATE TABLE `event` (
    eventId INT AUTO_INCREMENT PRIMARY KEY,
    eventCode VARCHAR(32) NOT NULL UNIQUE,
    eventName VARCHAR(120) NOT NULL,
    eventType VARCHAR(60) NOT NULL,
    startDate DATE NOT NULL,
    endDate DATE NOT NULL,
    description TEXT,
    eventCapacity INT NOT NULL CHECK (eventCapacity > 0),
    eventStatus VARCHAR(16) NOT NULL CHECK (eventStatus IN ('DRAFT', 'PUBLISHED', 'COMPLETED', 'CANCELLED'))
) ENGINE=InnoDB;

CREATE TABLE `speaker` (
    speakerId INT AUTO_INCREMENT PRIMARY KEY,
    speakerName VARCHAR(120) NOT NULL,
    organisation VARCHAR(150),
    email VARCHAR(254) NOT NULL UNIQUE,
    phone VARCHAR(16),
    expertise VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE `session` (
    sessionId INT AUTO_INCREMENT PRIMARY KEY,
    eventId INT NOT NULL,
    venueId INT NOT NULL,
    speakerId INT NOT NULL,
    sessionTitle VARCHAR(160) NOT NULL,
    startDateTime DATETIME NOT NULL,
    endDateTime DATETIME NOT NULL,
    sessionCapacity INT NOT NULL CHECK (sessionCapacity > 0),
    FOREIGN KEY (eventId) REFERENCES `event` (eventId),
    FOREIGN KEY (venueId) REFERENCES `venue` (venueId),
    FOREIGN KEY (speakerId) REFERENCES `speaker` (speakerId),
    INDEX venue_time (venueId, startDateTime),
    INDEX speaker_time (speakerId, startDateTime)
) ENGINE=InnoDB;

CREATE TABLE `registration` (
    registrationId INT AUTO_INCREMENT PRIMARY KEY,
    eventId INT NOT NULL,
    attendeeName VARCHAR(120) NOT NULL,
    attendeeEmail VARCHAR(254) NOT NULL,
    phone VARCHAR(16),
    registrationDate DATE NOT NULL,
    registrationStatus VARCHAR(16) NOT NULL CHECK (registrationStatus IN ('REGISTERED', 'CANCELLED')),
    sessionSelection TEXT,
    FOREIGN KEY (eventId) REFERENCES `event` (eventId),
    INDEX event_status (eventId, registrationStatus)
) ENGINE=InnoDB;

