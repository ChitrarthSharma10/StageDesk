package com.example.eventmgmt;

import java.util.List;
import java.time.*;
import org.springframework.data.jpa.repository.Query;

interface SpeakerRepository extends BaseRepository<Speaker> {
@Query("""
select x from Speaker x where
(locate(lower(:search),lower(x.speakerName)) > 0
or locate(lower(:search),lower(x.email)) > 0)

""")
List<Speaker> filter(String search);

}
