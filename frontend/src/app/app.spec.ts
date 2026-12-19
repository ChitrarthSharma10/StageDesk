import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { parseApiError } from './core/utils/api-error.util';
import { buildRegistrationsCsv } from './core/utils/csv-export.util';
import { normalizeLocalDateTime } from './core/utils/date-time.util';
import {
  dateRangeValidator,
  dateTimeRangeValidator,
  optionalPhoneValidator,
  positiveIntegerValidator,
} from './core/utils/validators.util';

describe('StageDesk App & Core Utilities', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the application shell with StageDesk branding', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('StageDesk');
  });

  it('should normalize datetime-local strings to whole seconds without UTC conversion', () => {
    expect(normalizeLocalDateTime('2027-01-20T10:00')).toBe('2027-01-20T10:00:00');
    expect(normalizeLocalDateTime('2027-01-20T10:00:30.123')).toBe('2027-01-20T10:00:30');
  });

  it('should escape commas, quotes, and newlines in CSV export', () => {
    const csv = buildRegistrationsCsv([
      {
        registrationId: 1,
        eventId: 1,
        eventName: 'Sensor, "Lab"',
        attendeeName: 'Ana Roy',
        attendeeEmail: 'ana@example.org',
        phone: null,
        registrationDate: '2027-01-10',
        registrationStatus: 'REGISTERED',
        sessionSelection: 'Line 1\nLine 2',
      },
    ]);
    expect(csv).toContain('"Sensor, ""Lab"""');
    expect(csv).toContain('"Line 1\nLine 2"');
  });

  it('should parse Spring Boot 409 conflicts preserving exact backend messages', () => {
    const overlapErr = new HttpErrorResponse({
      status: 409,
      error: { status: 409, error: 'Conflict', message: 'Venue already booked' },
    });
    const parsedOverlap = parseApiError(overlapErr);
    expect(parsedOverlap.isConflict).toBe(true);
    expect(parsedOverlap.message).toBe('Venue already booked');
    expect(parsedOverlap.guidance).toContain('overlapping session');

    const dateConflictErr = new HttpErrorResponse({
      status: 409,
      error: {
        status: 409,
        error: 'Conflict',
        message: 'Sessions outside new dates: [2 Calibration]',
      },
    });
    const parsedDate = parseApiError(dateConflictErr);
    expect(parsedDate.message).toBe('Sessions outside new dates: [2 Calibration]');
    expect(parsedDate.guidance).toContain('reschedule');
  });

  it('should validate optional phones, positive integers, and date/time ranges', () => {
    const phoneCtrl = new FormControl('', optionalPhoneValidator());
    expect(phoneCtrl.valid).toBe(true);
    phoneCtrl.setValue('+919876543210');
    expect(phoneCtrl.valid).toBe(true);
    phoneCtrl.setValue('123');
    expect(phoneCtrl.valid).toBe(false);

    const capCtrl = new FormControl(0, positiveIntegerValidator());
    expect(capCtrl.valid).toBe(false);
    capCtrl.setValue(24);
    expect(capCtrl.valid).toBe(true);

    const eventGroup = new FormGroup(
      {
        startDate: new FormControl('2027-01-20'),
        endDate: new FormControl('2027-01-19'),
      },
      { validators: [dateRangeValidator('startDate', 'endDate')] },
    );
    expect(eventGroup.errors?.['dateRangeInvalid']).toBe(true);

    const sessionGroup = new FormGroup(
      {
        startDateTime: new FormControl('2027-01-20T12:00'),
        endDateTime: new FormControl('2027-01-20T12:00'),
      },
      { validators: [dateTimeRangeValidator('startDateTime', 'endDateTime')] },
    );
    expect(sessionGroup.errors?.['dateTimeRangeInvalid']).toBe(true);
  });
});
