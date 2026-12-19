package com.example.eventmgmt;

import java.util.List;
import org.springframework.stereotype.Service;

@Service
class SpeakerService extends CrudService<Speaker, SpeakerRequest, SpeakerResponse> {
  private final SpeakerRepository speakers;
  private final SessionRepository sessions;

  SpeakerService(SpeakerRepository speakers, SessionRepository sessions) {
    super(speakers, "Speaker");
    this.speakers = speakers;
    this.sessions = sessions;
  }

  public List<SpeakerResponse> list(String search) {
    return speakers.filter(search).stream().map(this::response).toList();
  }

  @Override
  Speaker newItem() {
    return new Speaker();
  }

  @Override
  SpeakerResponse response(Speaker item) {
    return SpeakerResponse.from(item);
  }

  @Override
  void apply(Speaker item, SpeakerRequest q) {
    reject(
        speakers.existsByEmailAndSpeakerIdNot(
            q.email(), item.speakerId == null ? 0 : item.speakerId),
        "Duplicate email");

    q.apply(item);
  }

  @Override
  void checkDelete(Speaker item) {
    reject(sessions.existsBySpeaker(item), "Speaker has sessions");
  }
}
