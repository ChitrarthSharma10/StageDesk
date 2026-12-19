package com.example.eventmgmt;

import java.time.*;
import java.util.List;
import org.springframework.data.jpa.repository.Query;

interface VenueRepository extends BaseRepository<Venue> {
  boolean existsByVenueCodeAndVenueIdNot(String value, Integer excluded);

  @Query(
      """
select x from Venue x where
(locate(lower(:search),lower(x.venueName)) > 0
or locate(lower(:search),lower(x.venueCode)) > 0)

""")
  List<Venue> filter(String search);
}
