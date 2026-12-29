import { Component, computed, input } from '@angular/core';
import { EventResponse } from '../../core/models/api.models';
import { seatStatus } from '../../core/utils/seat-status';

@Component({
  selector: 'app-seat-meter',
  host: { class: 'sd-meter-track d-block' },
  template: `
    <div
      class="sd-meter-fill"
      [class.sd-meter-fill--full]="fill().level === 'full'"
      [class.sd-meter-fill--warn]="fill().level === 'almost'"
      [style.width.%]="fill().percent"
    ></div>
  `,
})
export class SeatMeterComponent {
  readonly event = input.required<EventResponse>();
  readonly fill = computed(() =>
    seatStatus(this.event().registeredCount, this.event().eventCapacity),
  );
}
