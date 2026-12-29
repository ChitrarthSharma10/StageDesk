import { Component, computed, input } from '@angular/core';
import { EventStatus, SessionResponse } from '../../core/models/api.models';
import { calendarLink } from '../../core/utils/calendar-link';

@Component({
  selector: 'app-add-to-calendar',
  template: `
    @if (url(); as href) {
      <a
        class="sd-btn sd-btn-ghost sd-btn-xs"
        [href]="href"
        target="_blank"
        rel="noopener noreferrer"
        [attr.aria-label]="'Add ' + session().sessionTitle + ' to Google Calendar'"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5" />
        </svg>
        Add to Google Calendar
      </a>
    }
  `,
  styles: ':host { display: block; } :host:empty { display: none; }',
})
export class AddToCalendarComponent {
  readonly session = input.required<SessionResponse>();
  readonly status = input.required<EventStatus | undefined>();
  readonly address = input<string | null>();
  readonly url = computed(() => {
    const status = this.status();
    return status && status !== 'CANCELLED' ? calendarLink(this.session(), this.address()) : null;
  });
}
