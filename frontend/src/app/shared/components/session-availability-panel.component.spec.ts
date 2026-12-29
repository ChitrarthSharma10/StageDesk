import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SessionResponse } from '../../core/models/api.models';
import { SessionAvailabilityPanelComponent } from './session-availability-panel.component';

const API = 'http://localhost:8080/api';

const WIRING: SessionResponse = {
  sessionId: 1,
  eventId: 1,
  eventName: 'Sensor Lab',
  venueId: 1,
  venueName: 'Maker Lab',
  speakerId: 1,
  speakerName: 'Maya Rao',
  sessionTitle: 'Wiring',
  startDateTime: '2027-01-20T10:00:00',
  endDateTime: '2027-01-20T11:00:00',
  sessionCapacity: 6,
};

describe('SessionAvailabilityPanelComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [SessionAvailabilityPanelComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  it('fetches venue and speaker slots, flags overlap, and emits next open slot on click', () => {
    const fixture = TestBed.createComponent(SessionAvailabilityPanelComponent);
    fixture.componentRef.setInput('date', '2027-01-20');
    fixture.componentRef.setInput('venueId', 1);
    fixture.componentRef.setInput('venueName', 'Maker Lab');
    fixture.componentRef.setInput('speakerId', 2);
    fixture.componentRef.setInput('speakerName', 'Ishan Das');
    fixture.componentRef.setInput('startDateTime', '2027-01-20T10:00');
    fixture.componentRef.setInput('endDateTime', '2027-01-20T11:00');
    fixture.detectChanges();

    vi.advanceTimersByTime(200);

    httpMock.expectOne(`${API}/sessions?venueId=1&date=2027-01-20`).flush([WIRING]);
    httpMock.expectOne(`${API}/sessions?speakerId=2&date=2027-01-20`).flush([]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Booked Slots on 20 Jan 2027');
    expect(text).toContain('Wiring');
    expect(text).toContain('Overlap detected');
    expect(text).toContain('Next Open Slot (11:00 – 12:00)');

    let emitted: { startDateTime: string; endDateTime: string } | null = null;
    fixture.componentInstance.applySlot.subscribe((slot) => (emitted = slot));

    const btn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button');
    expect(btn).toBeTruthy();
    btn!.click();

    expect(emitted).toEqual({
      startDateTime: '2027-01-20T11:00',
      endDateTime: '2027-01-20T12:00',
    });
  });

  it('cancels stale in-flight requests cleanly when venue changes rapidly (switchMap)', () => {
    const fixture = TestBed.createComponent(SessionAvailabilityPanelComponent);
    fixture.componentRef.setInput('date', '2027-01-20');
    fixture.componentRef.setInput('venueId', 1);
    fixture.detectChanges();

    vi.advanceTimersByTime(200);
    const staleReq = httpMock.expectOne(`${API}/sessions?venueId=1&date=2027-01-20`);

    // User switches to Venue 2 before Venue 1 responds
    fixture.componentRef.setInput('venueId', 2);
    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    expect(staleReq.cancelled).toBe(true);
    httpMock.expectOne(`${API}/sessions?venueId=2&date=2027-01-20`).flush([]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('completely open');
  });

  it('excludes current session when editing so no false self-conflict appears', () => {
    const fixture = TestBed.createComponent(SessionAvailabilityPanelComponent);
    fixture.componentRef.setInput('date', '2027-01-20');
    fixture.componentRef.setInput('venueId', 1);
    fixture.componentRef.setInput('speakerId', 1);
    fixture.componentRef.setInput('startDateTime', '2027-01-20T10:00');
    fixture.componentRef.setInput('endDateTime', '2027-01-20T11:00');
    fixture.componentRef.setInput('excludeSessionId', 1);
    fixture.detectChanges();

    vi.advanceTimersByTime(200);
    httpMock.expectOne(`${API}/sessions?venueId=1&date=2027-01-20`).flush([WIRING]);
    httpMock.expectOne(`${API}/sessions?speakerId=1&date=2027-01-20`).flush([WIRING]);
    fixture.detectChanges();

    expect(fixture.componentInstance.summary().hasConflict).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Overlap detected');
  });

  it('degrades gracefully when the backend is offline without crashing', () => {
    const fixture = TestBed.createComponent(SessionAvailabilityPanelComponent);
    fixture.componentRef.setInput('date', '2027-01-20');
    fixture.componentRef.setInput('venueId', 1);
    fixture.detectChanges();

    vi.advanceTimersByTime(200);
    httpMock
      .expectOne(`${API}/sessions?venueId=1&date=2027-01-20`)
      .error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(fixture.componentInstance.loadFailed()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Live schedule preview unavailable right now',
    );
  });
});
