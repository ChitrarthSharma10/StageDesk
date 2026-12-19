package com.example.eventmgmt;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/events")
class EventController {
  private final EventService service;

  EventController(EventService service) {
    this.service = service;
  }

  @GetMapping
  List<EventResponse> list(
      @RequestParam(defaultValue = "") String search,
      @RequestParam(required = false) EventStatus status) {
    return service.list(search, status);
  }

  @GetMapping("/{id}")
  EventResponse get(@PathVariable Integer id) {
    return service.get(id);
  }

  @PostMapping
  ResponseEntity<EventResponse> create(@Valid @RequestBody EventRequest request) {
    var result = service.create(request);
    return ResponseEntity.created(URI.create("/api/events/" + result.eventId())).body(result);
  }

  @PutMapping("/{id}")
  EventResponse update(@PathVariable Integer id, @Valid @RequestBody EventRequest request) {
    return service.update(id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable Integer id) {
    service.delete(id);
  }
}
