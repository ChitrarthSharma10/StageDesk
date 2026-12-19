package com.example.eventmgmt;

import java.time.*;
import java.util.List;
import org.springframework.data.jpa.repository.Query;

interface SpeakerRepository extends BaseRepository<Speaker> {
  boolean existsByEmailAndSpeakerIdNot(String value, Integer excluded);

  @Query(
      """
select x from Speaker x where
(locate(lower(:search),lower(x.speakerName)) > 0
or locate(lower(:search),lower(x.email)) > 0)

""")
  List<Speaker> filter(String search);
}
