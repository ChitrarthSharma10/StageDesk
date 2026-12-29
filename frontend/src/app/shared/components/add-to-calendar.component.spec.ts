import { TestBed } from '@angular/core/testing';
import { AddToCalendarComponent } from './add-to-calendar.component';

it('only links complete sessions with a known, non-cancelled event', () => {
  const fixture = TestBed.createComponent(AddToCalendarComponent);
  const session = {
    sessionTitle: 'Wiring',
    startDateTime: '2027-01-20T10:00:00',
    endDateTime: '2027-01-20T11:00:00',
  };
  function link(status?: string, endDateTime = session.endDateTime) {
    fixture.componentRef.setInput('session', { ...session, endDateTime });
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('a');
  }
  expect(link()).toBeNull();
  expect(link('CANCELLED')).toBeNull();
  expect(link('PUBLISHED', '')).toBeNull();
  const anchor = link('PUBLISHED');
  expect(anchor.getAttribute('aria-label')).toBe('Add Wiring to Google Calendar');
  expect(anchor.target).toBe('_blank');
  expect(anchor.rel).toBe('noopener noreferrer');
});
