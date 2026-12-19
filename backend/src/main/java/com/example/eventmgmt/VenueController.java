package com.example.eventmgmt;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/venues")
class VenueController {
  private final VenueService service;

  VenueController(VenueService service) {
    this.service = service;
  }

  @GetMapping
  List<VenueResponse> list(@RequestParam(defaultValue = "") String search) {
    return service.list(search);
  }

  @GetMapping("/{id}")
  VenueResponse get(@PathVariable Integer id) {
    return service.get(id);
  }

  @PostMapping
  ResponseEntity<VenueResponse> create(@Valid @RequestBody VenueRequest request) {
    var result = service.create(request);
    return ResponseEntity.created(URI.create("/api/venues/" + result.venueId())).body(result);
  }

  @PutMapping("/{id}")
  VenueResponse update(@PathVariable Integer id, @Valid @RequestBody VenueRequest request) {
    return service.update(id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable Integer id) {
    service.delete(id);
  }
}
