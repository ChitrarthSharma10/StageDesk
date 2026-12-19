package com.example.eventmgmt;

import java.time.*;
import java.util.List;
import org.springframework.data.jpa.repository.Query;

interface EventRepository extends BaseRepository<Event> {
  boolean existsByEventCodeAndEventIdNot(String value, Integer excluded);

  @Query(
      """
select x from Event x where
(locate(lower(:search),lower(x.eventName)) > 0
or locate(lower(:search),lower(x.eventCode)) > 0)
and (:status is null or x.eventStatus = :status)
""")
  List<Event> filter(String search, EventStatus status);

  long countByEventStatus(EventStatus status);

  List<Event> findTop5ByStartDateGreaterThanEqualAndEventStatusInOrderByStartDateAscEventIdAsc(
      LocalDate today, List<EventStatus> statuses);
}
