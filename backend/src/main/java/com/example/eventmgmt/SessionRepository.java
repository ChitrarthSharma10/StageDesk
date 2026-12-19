package com.example.eventmgmt;

import java.time.*;
import java.util.List;
import org.springframework.data.jpa.repository.Query;

interface SessionRepository extends BaseRepository<Session> {
  @Query(
      """
select x from Session x where (:eventId is null or x.event.eventId = :eventId)
and (:venueId is null or x.venue.venueId = :venueId)
and (:speakerId is null or x.speaker.speakerId = :speakerId)
and (:start is null or x.startDateTime >= :start)
and (:end is null or x.startDateTime < :end) order by x.startDateTime
""")
  List<Session> filter(
      Integer eventId, Integer venueId, Integer speakerId, LocalDateTime start, LocalDateTime end);

  List<Session> findByEvent(Event event);

  boolean existsByVenue(Venue venue);

  boolean existsBySpeaker(Speaker speaker);

  boolean existsByVenueAndSessionCapacityGreaterThan(Venue venue, int capacity);

  @Query(
      """
select count(x) > 0 from Session x where x.venue = :resource
and x.sessionId <> :excluded and x.startDateTime < :end and x.endDateTime > :start
""")
  boolean overlapsVenue(Venue resource, Integer excluded, LocalDateTime start, LocalDateTime end);

  @Query(
      """
select count(x) > 0 from Session x where x.speaker = :resource
and x.sessionId <> :excluded and x.startDateTime < :end and x.endDateTime > :start
""")
  boolean overlapsSpeaker(
      Speaker resource, Integer excluded, LocalDateTime start, LocalDateTime end);
}
