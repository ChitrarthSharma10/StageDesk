package com.example.eventmgmt;

import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sessions")
class SessionController {
  private final SessionService service;

  SessionController(SessionService service) {
    this.service = service;
  }

  @GetMapping
  List<SessionResponse> list(
      @RequestParam(required = false) Integer eventId,
      @RequestParam(required = false) Integer venueId,
      @RequestParam(required = false) Integer speakerId,
      @RequestParam(required = false) LocalDate date) {
    return service.list(eventId, venueId, speakerId, date);
  }

  @GetMapping("/{id}")
  SessionResponse get(@PathVariable Integer id) {
    return service.get(id);
  }

  @PostMapping
  ResponseEntity<SessionResponse> create(@Valid @RequestBody SessionRequest request) {
    var result = service.create(request);
    return ResponseEntity.created(URI.create("/api/sessions/" + result.sessionId())).body(result);
  }

  @PutMapping("/{id}")
  SessionResponse update(@PathVariable Integer id, @Valid @RequestBody SessionRequest request) {
    return service.update(id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable Integer id) {
    service.delete(id);
  }
}
