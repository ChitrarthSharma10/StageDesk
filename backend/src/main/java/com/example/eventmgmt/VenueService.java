package com.example.eventmgmt;

import java.util.List;
import org.springframework.stereotype.Service;

@Service
class VenueService extends CrudService<Venue, VenueRequest, VenueResponse> {
  private final VenueRepository venues;
  private final SessionRepository sessions;

  VenueService(VenueRepository venues, SessionRepository sessions) {
    super(venues, "Venue");
    this.venues = venues;
    this.sessions = sessions;
  }

  public List<VenueResponse> list(String search) {
    return venues.filter(search).stream().map(this::response).toList();
  }

  @Override
  Venue newItem() {
    return new Venue();
  }

  @Override
  VenueResponse response(Venue item) {
    return VenueResponse.from(item);
  }

  @Override
  void apply(Venue item, VenueRequest q) {
    reject(
        venues.existsByVenueCodeAndVenueIdNot(
            q.venueCode(), item.venueId == null ? 0 : item.venueId),
        "Duplicate venueCode");
    if (item.venueId != null)
      reject(
          sessions.existsByVenueAndSessionCapacityGreaterThan(item, q.capacity()),
          "Capacity below an existing session");
    q.apply(item);
  }

  @Override
  void checkDelete(Venue item) {
    reject(sessions.existsByVenue(item), "Venue has sessions");
  }
}
