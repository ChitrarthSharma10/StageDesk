import { Component, computed, input } from '@angular/core';
import { EventResponse } from '../../core/models/api.models';
import { seatStatus } from '../../core/utils/seat-status';
import { StatusBadgeComponent } from './status-badge.component';

@Component({
  selector: 'app-seat-tag',
  imports: [StatusBadgeComponent],
  template: `
    @if (fill().level === 'almost') {
      <app-status-badge
        status="almost"
        tone="amber"
        [label]="fill().label + ' · ' + event().availableSeats + ' left'"
      />
    } @else if (fill().level === 'full') {
      <app-status-badge status="full" tone="rose" [label]="fill().label" />
    } @else {
      <ng-content />
    }
  `,
})
export class SeatTagComponent {
  readonly event =
    input.required<Pick<EventResponse, 'registeredCount' | 'eventCapacity' | 'availableSeats'>>();
  readonly fill = computed(() =>
    seatStatus(this.event().registeredCount, this.event().eventCapacity),
  );
}
