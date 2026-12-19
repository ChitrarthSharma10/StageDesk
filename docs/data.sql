-- Run once after schema.sql in an empty database.
USE eventdb;
START TRANSACTION;

INSERT INTO venue (venueId, venueCode, venueName, address, city, capacity, facilities) VALUES
(1,'LAB','Maker Lab','12 Park Road','Pune',24,'Workbenches'),
(2,'HALL','River Hall','7 Bund Road','Pune',180,'Stage and projector'),
(3,'LOFT','Studio Loft','5 Lake Lane','Mumbai',50,'Audio console'),
(4,'ATRIUM','West Atrium','9 Hill Road','Mumbai',120,'Exhibition booths'),
(5,'HUB','Civic Hub','4 MG Road','Bengaluru',90,NULL);

INSERT INTO `event` (eventId,eventCode,eventName,eventType,startDate,endDate,eventCapacity,eventStatus) VALUES
(1,'IOT','Sensor Lab','Workshop','2027-01-20','2027-01-21',6,'PUBLISHED'),
(2,'DEV','Developer Day','Conference','2027-02-20','2027-02-20',100,'PUBLISHED'),
(3,'ART','Design Week','Festival','2027-03-10','2027-03-14',80,'DRAFT'),
(4,'CITY','Open Cities','Forum','2026-12-05','2026-12-06',90,'COMPLETED');

INSERT INTO speaker (speakerId,speakerName,organisation,email,expertise) VALUES
(1,'Maya Rao','Circuit Works','maya@example.org','Sensors'),
(2,'Ishan Das','Cloud Bay','ishan@example.org','Data engineering'),
(3,'Dia Paul','Paper House','dia@example.org','Illustration'),
(4,'Rahul Jain','Common Streets','rahul@example.org','Planning'),
(5,'Rani Sen','Pixel Studio','rani@example.org','Typography');

INSERT INTO `session` (sessionId,eventId,venueId,speakerId,sessionTitle,startDateTime,endDateTime,sessionCapacity) VALUES
(1,1,1,1,'Wiring','2027-01-20 10:00:00','2027-01-20 11:00:00',6),
(2,1,1,1,'Calibration','2027-01-21 10:00:00','2027-01-21 11:00:00',6),
(3,2,2,2,'Data pipelines','2027-02-20 10:00:00','2027-02-20 11:00:00',100),
(4,2,2,1,'Edge computing','2027-02-20 14:00:00','2027-02-20 15:00:00',100),
(5,3,3,3,'Sketching','2027-03-10 10:00:00','2027-03-10 11:00:00',40),
(6,3,4,5,'Type design','2027-03-14 10:00:00','2027-03-14 11:00:00',80),
(7,4,5,4,'Transit','2026-12-05 10:00:00','2026-12-05 11:00:00',90),
(8,4,5,2,'Public spaces','2026-12-06 10:00:00','2026-12-06 11:00:00',90);

INSERT INTO registration (registrationId,eventId,attendeeName,attendeeEmail,registrationDate,registrationStatus) VALUES
(1,1,'Ana Roy','ana@example.org','2027-01-10','REGISTERED'),
(2,1,'Ben Das','ben@example.org','2027-01-10','REGISTERED'),
(3,1,'Chitra Sen','chitra@example.org','2027-01-10','REGISTERED'),
(4,1,'Dalip Shah','dalip@example.org','2027-01-10','REGISTERED'),
(5,1,'Esha Paul','esha@example.org','2027-01-10','REGISTERED'),
(6,1,'Farah Khan','farah@example.org','2027-01-10','CANCELLED'),
(7,2,'Gita Rao','gita@example.org','2027-02-11','REGISTERED'),
(8,2,'Hari Dev','hari@example.org','2027-02-11','REGISTERED'),
(9,2,'Indu Jain','indu@example.org','2027-02-11','REGISTERED'),
(10,2,'Jay Patel','jay@example.org','2027-02-11','REGISTERED'),
(11,2,'Kiara Shah','kiara@example.org','2027-02-11','CANCELLED'),
(12,4,'Lalit Singh','lalit@example.org','2026-11-30','REGISTERED'),
(13,4,'Mahi Sen','mahi@example.org','2026-11-30','REGISTERED'),
(14,4,'Neel Kumar','neel@example.org','2026-11-30','REGISTERED'),
(15,4,'Om Roy','om@example.org','2026-11-30','CANCELLED');
COMMIT;
