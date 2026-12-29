import { TestBed } from '@angular/core/testing';
import { SeatTagComponent } from './seat-tag.component';

it('updates the seat warning when an event fills and hides it for open events', () => {
  const fixture = TestBed.createComponent(SeatTagComponent);
  function update(count: number) {
    fixture.componentRef.setInput('event', {
      registeredCount: count,
      eventCapacity: 6,
      availableSeats: 6 - count,
    });
    fixture.detectChanges();
    return fixture.nativeElement.textContent.trim();
  }
  expect(update(5)).toBe('Almost full · 1 left');
  expect(update(6)).toBe('Full');
  expect(update(4)).toBe('');
});
