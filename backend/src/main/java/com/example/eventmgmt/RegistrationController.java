package com.example.eventmgmt;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/registrations")
class RegistrationController {
  private final RegistrationService service;

  RegistrationController(RegistrationService service) {
    this.service = service;
  }

  @GetMapping
  List<RegistrationResponse> list(
      @RequestParam(defaultValue = "") String search,
      @RequestParam(required = false) RegistrationStatus status,
      @RequestParam(required = false) Integer eventId) {
    return service.list(search, status, eventId);
  }

  @GetMapping("/{id}")
  RegistrationResponse get(@PathVariable Integer id) {
    return service.get(id);
  }

  @PostMapping
  ResponseEntity<RegistrationResponse> create(@Valid @RequestBody RegistrationRequest request) {
    var result = service.create(request);
    return ResponseEntity.created(URI.create("/api/registrations/" + result.registrationId()))
        .body(result);
  }

  @PutMapping("/{id}")
  RegistrationResponse update(
      @PathVariable Integer id, @Valid @RequestBody RegistrationRequest request) {
    return service.update(id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable Integer id) {
    service.delete(id);
  }
}
