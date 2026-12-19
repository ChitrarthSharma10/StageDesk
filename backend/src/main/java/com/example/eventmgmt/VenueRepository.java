package com.example.eventmgmt;

import java.util.List;
import java.time.*;
import org.springframework.data.jpa.repository.Query;

interface VenueRepository extends BaseRepository<Venue> {
@Query("""
select x from Venue x where
(locate(lower(:search),lower(x.venueName)) > 0
or locate(lower(:search),lower(x.venueCode)) > 0)

""")
List<Venue> filter(String search);

}
