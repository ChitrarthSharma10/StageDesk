package com.example.eventmgmt;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/speakers")
class SpeakerController {
  private final SpeakerService service;

  SpeakerController(SpeakerService service) {
    this.service = service;
  }

  @GetMapping
  List<SpeakerResponse> list(@RequestParam(defaultValue = "") String search) {
    return service.list(search);
  }

  @GetMapping("/{id}")
  SpeakerResponse get(@PathVariable Integer id) {
    return service.get(id);
  }

  @PostMapping
  ResponseEntity<SpeakerResponse> create(@Valid @RequestBody SpeakerRequest request) {
    var result = service.create(request);
    return ResponseEntity.created(URI.create("/api/speakers/" + result.speakerId())).body(result);
  }

  @PutMapping("/{id}")
  SpeakerResponse update(@PathVariable Integer id, @Valid @RequestBody SpeakerRequest request) {
    return service.update(id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(@PathVariable Integer id) {
    service.delete(id);
  }
}
