package com.example.eventmgmt;

import org.springframework.web.bind.annotation.*;

@RestController
class DashboardController {
  private final DashboardService service;

  DashboardController(DashboardService service) {
    this.service = service;
  }

  @GetMapping("/api/dashboard")
  DashboardResponse summary() {
    return service.summary();
  }
}
