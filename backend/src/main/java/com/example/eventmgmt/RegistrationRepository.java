package com.example.eventmgmt;

import java.time.*;
import java.util.List;
import org.springframework.data.jpa.repository.Query;

interface RegistrationRepository extends BaseRepository<Registration> {
  @Query(
      """
select x from Registration x where
(locate(lower(:search),lower(x.attendeeName)) > 0
or locate(lower(:search),lower(x.attendeeEmail)) > 0
or locate(lower(:search),lower(x.event.eventCode)) > 0
or locate(lower(:search),lower(x.event.eventName)) > 0)
and (:status is null or x.registrationStatus = :status)
and (:eventId is null or x.event.eventId = :eventId)
""")
  List<Registration> filter(String search, RegistrationStatus status, Integer eventId);

  long countByRegistrationStatus(RegistrationStatus status);

  long countByEventAndRegistrationStatus(Event event, RegistrationStatus status);

  boolean existsByEvent(Event event);

  boolean existsByEventAndAttendeeEmailIgnoreCaseAndRegistrationStatusAndRegistrationIdNot(
      Event event, String email, RegistrationStatus status, Integer excluded);
}
