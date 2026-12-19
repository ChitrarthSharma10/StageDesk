package com.example.eventmgmt;

import java.util.*;

public record DashboardResponse(
    long totalEvents,
    long totalVenues,
    long totalSpeakers,
    long totalSessions,
    long activeRegistrations,
    long cancelledRegistrations,
    Map<EventStatus, Long> countsByStatus,
    List<EventResponse> upcomingEvents) {}
