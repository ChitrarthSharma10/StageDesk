import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { DirectoryComponent } from './features/directory/directory.component';
import { EventDetailComponent } from './features/events/event-detail.component';
import { EventFormComponent } from './features/events/event-form.component';
import { RegistrationListComponent } from './features/registrations/registration-list.component';
import { SessionFormComponent } from './features/sessions/session-form.component';
import { SessionTimetableComponent } from './features/sessions/session-timetable.component';
import { SpeakerFormComponent } from './features/speakers/speaker-form.component';
import { VenueFormComponent } from './features/venues/venue-form.component';

const API = 'http://localhost:8080/api';

const SAMPLE_EVENT = {
  eventId: 1,
  eventCode: 'IOT',
  eventName: 'Sensor Lab',
  eventType: 'Workshop',
  startDate: '2027-01-20',
  endDate: '2027-01-21',
  description: 'Hands-on workshop',
  eventCapacity: 6,
  eventStatus: 'PUBLISHED' as const,
  registeredCount: 5,
  availableSeats: 1,
};

const SAMPLE_VENUE = {
  venueId: 1,
  venueCode: 'LAB',
  venueName: 'Maker Lab',
  address: '12 Park Road',
  city: 'Pune',
  capacity: 24,
  facilities: 'Workbenches',
};

const SAMPLE_SPEAKER = {
  speakerId: 1,
  speakerName: 'Maya Rao',
  organisation: 'Circuit Works',
  email: 'maya@example.org',
  phone: null,
  expertise: 'Sensors',
};

const SAMPLE_SESSION = {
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

const SAMPLE_REG = {
  registrationId: 1,
  eventId: 1,
  eventName: 'Sensor Lab',
  attendeeName: 'Ana Roy',
  attendeeEmail: 'ana@example.org',
  phone: '+919876543210',
  registrationDate: '2027-01-10',
  registrationStatus: 'REGISTERED' as const,
  sessionSelection: 'Wiring track',
};

describe('StageDesk End-to-End Frontend Contract & Workflow Verification', () => {
  let httpMock: HttpTestingController;

  function setupTestBed(routeParams: Record<string, string> = {}, queryParams: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(routeParams),
              queryParamMap: convertToParamMap(queryParams),
            },
            paramMap: of(convertToParamMap(routeParams)),
            queryParamMap: of(convertToParamMap(queryParams)),
          },
        },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('Dashboard loads live totals, status counts, upcoming events, and upcoming sessions', () => {
    setupTestBed();
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API}/dashboard`).flush({
      totalEvents: 4,
      totalVenues: 5,
      totalSpeakers: 5,
      totalSessions: 8,
      activeRegistrations: 12,
      cancelledRegistrations: 3,
      countsByStatus: { DRAFT: 1, PUBLISHED: 2, COMPLETED: 1, CANCELLED: 0 },
      upcomingEvents: [SAMPLE_EVENT],
    });
    httpMock.expectOne(`${API}/venues`).flush([SAMPLE_VENUE]);
    httpMock.expectOne(`${API}/sessions`).flush([SAMPLE_SESSION]);

    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sensor Lab');
    expect(text).toContain('5 / 6');
    expect(text).toContain('24 total venue seats');
    expect(text).toContain('Wiring');
  });

  it('VenueForm sends null for blank facilities and displays 409 Duplicate venueCode', () => {
    setupTestBed();
    const fixture = TestBed.createComponent(VenueFormComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.form.setValue({
      venueCode: 'LAB',
      venueName: 'Maker Lab',
      address: '12 Park Road',
      city: 'Pune',
      capacity: 24,
      facilities: '   ',
    });
    comp.submit();

    const req = httpMock.expectOne(`${API}/venues`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      venueCode: 'LAB',
      venueName: 'Maker Lab',
      address: '12 Park Road',
      city: 'Pune',
      capacity: 24,
      facilities: null,
    });

    req.flush(
      { status: 409, error: 'Conflict', message: 'Duplicate venueCode' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Duplicate venueCode');
    expect(comp.form.controls.venueCode.value).toBe('LAB');
  });

  it('SpeakerForm converts blank optional phone to null so backend @Pattern succeeds', () => {
    setupTestBed();
    const fixture = TestBed.createComponent(SpeakerFormComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.form.setValue({
      speakerName: 'Maya Rao',
      organisation: '',
      email: 'maya@example.org',
      phone: '',
      expertise: 'Sensors',
    });
    comp.submit();

    const req = httpMock.expectOne(`${API}/speakers`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      speakerName: 'Maya Rao',
      organisation: null,
      email: 'maya@example.org',
      phone: null,
      expertise: 'Sensors',
    });
    req.flush(SAMPLE_SPEAKER, { status: 201, statusText: 'Created' });
  });

  it('EventForm edit surfaces exact 409 session date conflict without clearing inputs', () => {
    setupTestBed({ id: '1' });
    const fixture = TestBed.createComponent(EventFormComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API}/events/1`).flush(SAMPLE_EVENT);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.form.controls.endDate.setValue('2027-01-20');
    comp.submit();

    const putReq = httpMock.expectOne(`${API}/events/1`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body.endDate).toBe('2027-01-20');
    expect(putReq.request.body.description).toBe('Hands-on workshop');

    putReq.flush(
      { status: 409, error: 'Conflict', message: 'Sessions outside new dates: [2 Calibration]' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sessions outside new dates: [2 Calibration]');
    expect(comp.form.controls.endDate.value).toBe('2027-01-20');
  });

  it('EventDetail blocks delete with 409, offers Cancel Event Instead, and sends full PUT with CANCELLED', () => {
    setupTestBed({ id: '1' });
    const fixture = TestBed.createComponent(EventDetailComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API}/events/1`).flush(SAMPLE_EVENT);
    httpMock.expectOne(`${API}/sessions?eventId=1`).flush([SAMPLE_SESSION]);
    httpMock.expectOne(`${API}/registrations?eventId=1`).flush([SAMPLE_REG]);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    // Trigger delete event and confirm
    comp.requestDeleteEvent();
    comp.executePending();

    const delReq = httpMock.expectOne(`${API}/events/1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(
      {
        status: 409,
        error: 'Conflict',
        message: 'Event has sessions or registrations. Set status to CANCELLED instead.',
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(comp.showCancelShortcut()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cancel Event Instead');

    // Trigger cancel via shortcut and confirm
    comp.requestCancelEvent();
    comp.executePending();

    const putReq = httpMock.expectOne(`${API}/events/1`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({
      eventCode: 'IOT',
      eventName: 'Sensor Lab',
      eventType: 'Workshop',
      startDate: '2027-01-20',
      endDate: '2027-01-21',
      description: 'Hands-on workshop',
      eventCapacity: 6,
      eventStatus: 'CANCELLED',
    });
    putReq.flush({ ...SAMPLE_EVENT, eventStatus: 'CANCELLED' });

    // Reload after cancellation
    httpMock.expectOne(`${API}/events/1`).flush({ ...SAMPLE_EVENT, eventStatus: 'CANCELLED' });
    httpMock.expectOne(`${API}/sessions?eventId=1`).flush([SAMPLE_SESSION]);
    httpMock.expectOne(`${API}/registrations?eventId=1`).flush([SAMPLE_REG]);
  });

  it('SessionForm sends whole-second LocalDateTime and displays 409 Venue already booked', () => {
    setupTestBed();
    const fixture = TestBed.createComponent(SessionFormComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API}/events`).flush([SAMPLE_EVENT]);
    httpMock.expectOne(`${API}/venues`).flush([SAMPLE_VENUE]);
    httpMock.expectOne(`${API}/speakers`).flush([SAMPLE_SPEAKER]);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.form.setValue({
      eventId: 1,
      venueId: 1,
      speakerId: 1,
      sessionTitle: 'Overlap Test',
      startDateTime: '2027-01-20T10:00',
      endDateTime: '2027-01-20T11:00',
      sessionCapacity: 6,
    });
    comp.submit();

    const postReq = httpMock.expectOne(`${API}/sessions`);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      eventId: 1,
      venueId: 1,
      speakerId: 1,
      sessionTitle: 'Overlap Test',
      startDateTime: '2027-01-20T10:00:00',
      endDateTime: '2027-01-20T11:00:00',
      sessionCapacity: 6,
    });

    postReq.flush(
      { status: 409, error: 'Conflict', message: 'Venue already booked' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Venue already booked');
  });

  it('SessionForm live preview shows booked slots and applies one-click Next Open Slot', () => {
    vi.useFakeTimers();
    try {
      setupTestBed();
      const fixture = TestBed.createComponent(SessionFormComponent);
      fixture.detectChanges();

      httpMock.expectOne(`${API}/events`).flush([SAMPLE_EVENT]);
      httpMock.expectOne(`${API}/venues`).flush([SAMPLE_VENUE]);
      httpMock.expectOne(`${API}/speakers`).flush([SAMPLE_SPEAKER]);
      fixture.detectChanges();

      const comp = fixture.componentInstance;
      comp.form.patchValue({
        eventId: 1,
        venueId: 1,
        speakerId: 1,
        sessionTitle: 'Follow-up Lab',
        startDateTime: '2027-01-20T10:00',
        endDateTime: '2027-01-20T11:00',
        sessionCapacity: 6,
      });
      fixture.detectChanges();

      vi.advanceTimersByTime(200);
      httpMock.expectOne(`${API}/sessions?venueId=1&date=2027-01-20`).flush([SAMPLE_SESSION]);
      httpMock.expectOne(`${API}/sessions?speakerId=1&date=2027-01-20`).flush([SAMPLE_SESSION]);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Wiring');
      expect(el.textContent).toContain('Next Open Slot (11:00 – 12:00)');

      const suggestBtn = Array.from(el.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Next Open Slot'),
      );
      expect(suggestBtn).toBeTruthy();
      suggestBtn!.click();
      fixture.detectChanges();

      expect(comp.form.controls.startDateTime.value).toBe('2027-01-20T11:00');
      expect(comp.form.controls.endDateTime.value).toBe('2027-01-20T12:00');
      expect(el.textContent).toContain('Selected time window has no venue or speaker conflicts');
    } finally {
      vi.useRealTimers();
    }
  });

  it('SessionTimetable groups by date and venue, inspects session, and deletes via confirmation', () => {
    setupTestBed({}, { eventId: '1' });
    const fixture = TestBed.createComponent(SessionTimetableComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API}/events`).flush([SAMPLE_EVENT]);
    httpMock.expectOne(`${API}/venues`).flush([SAMPLE_VENUE]);
    httpMock.expectOne(`${API}/speakers`).flush([SAMPLE_SPEAKER]);
    httpMock.expectOne(`${API}/sessions?eventId=1`).flush([SAMPLE_SESSION]);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.groupedByDate().length).toBe(1);
    expect(comp.groupedByDate()[0].venues[0].venueName).toBe('Maker Lab');

    comp.inspectSession(SAMPLE_SESSION);
    fixture.detectChanges();
    expect(comp.inspectedSession()?.sessionId).toBe(1);

    comp.pendingDelete.set(SAMPLE_SESSION);
    comp.confirmDelete();
    const delReq = httpMock.expectOne(`${API}/sessions/1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null, { status: 204, statusText: 'No Content' });

    httpMock.expectOne(`${API}/sessions?eventId=1`).flush([]);
    expect(comp.inspectedSession()).toBeNull();
  });

  it('RegistrationList cancels via full PUT preserving optional fields and surfaces 409 on active delete', () => {
    setupTestBed();
    const fixture = TestBed.createComponent(RegistrationListComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API}/events`).flush([SAMPLE_EVENT]);
    httpMock.expectOne(`${API}/registrations`).flush([SAMPLE_REG]);
    fixture.detectChanges();

    const comp = fixture.componentInstance;

    // Attempting delete on active registration surfaces 409
    comp.requestDelete(SAMPLE_REG);
    comp.executePending();
    const delReq = httpMock.expectOne(`${API}/registrations/1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(
      { status: 409, error: 'Conflict', message: 'Cancel registration before deletion' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Cancel registration before deletion',
    );

    // Cancelling registration sends full PUT preserving phone & sessionSelection
    comp.requestCancel(SAMPLE_REG);
    comp.executePending();
    const putReq = httpMock.expectOne(`${API}/registrations/1`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({
      eventId: 1,
      attendeeName: 'Ana Roy',
      attendeeEmail: 'ana@example.org',
      phone: '+919876543210',
      registrationDate: '2027-01-10',
      registrationStatus: 'CANCELLED',
      sessionSelection: 'Wiring track',
    });
    putReq.flush({ ...SAMPLE_REG, registrationStatus: 'CANCELLED' });

    // Refreshes both events (for live capacity) and registrations
    httpMock.expectOne(`${API}/events`).flush([
      { ...SAMPLE_EVENT, registeredCount: 4, availableSeats: 2 },
    ]);
    httpMock.expectOne(`${API}/registrations`).flush([
      { ...SAMPLE_REG, registrationStatus: 'CANCELLED' },
    ]);
  });

  it('Directory switches tabs between Venues and Speakers and surfaces 409 Venue has sessions', () => {
    setupTestBed();
    const fixture = TestBed.createComponent(DirectoryComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API}/venues`).flush([SAMPLE_VENUE]);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.requestDeleteVenue(SAMPLE_VENUE);
    comp.confirmDelete();
    const delReq = httpMock.expectOne(`${API}/venues/1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(
      { status: 409, error: 'Conflict', message: 'Venue has sessions' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Venue has sessions');

    comp.switchTab('speakers');
    httpMock.expectOne(`${API}/speakers`).flush([SAMPLE_SPEAKER]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Maya Rao');
  });
});
