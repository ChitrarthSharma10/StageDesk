import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventResponse } from '../../core/models/api.models';
import { formatDateRange } from '../../core/utils/date-time.util';
import { StatusBadgeComponent } from './status-badge.component';

@Component({
  selector: 'app-event-card',
  imports: [DatePipe, RouterLink, StatusBadgeComponent],
  host: { class: 'sd-editorial-card' },
  template: `
    @let ev = event();
    <div class="sd-editorial-frame poster" [attr.data-theme]="theme()">
      <svg
        class="sd-art"
        viewBox="0 0 360 156"
        preserveAspectRatio="xMaxYMid slice"
        aria-hidden="true"
      >
        @switch (theme()) {
          @case ('workshop') {
            <g stroke="currentColor" fill="none" stroke-width="2">
              @for (n of tracks; track n) {
                <path
                  [attr.transform]="'translate(' + n * 12 + ' 0)'"
                  d="M94 168v-33l55-55V49l42-42v-24"
                />
                <circle [attr.cx]="149 + n * 12" cy="70" r="3" fill="currentColor" />
              }
            </g>
            <g transform="translate(243 85) rotate(-30)" stroke="#b0fff0" fill="#125960">
              <rect x="-40" y="-40" width="80" height="80" rx="11" />
              <rect x="-31" y="-31" width="62" height="62" rx="6" fill="#70e4cb" />
              <path
                d="M-9 -10l-11 10 11 10M9 -10L20 0 9 10M4 -16L-4 16"
                stroke="#084650"
                fill="none"
                stroke-width="4"
              />
            </g>
          }
          @case ('festival') {
            <g transform="translate(253 83)">
              @for (n of tracks; track n) {
                <ellipse
                  [attr.transform]="'rotate(' + n * 30 + ')'"
                  cy="-49"
                  rx="16"
                  ry="44"
                  [attr.fill]="n % 2 ? '#ff9983' : '#ffce7e'"
                />
              }
              <circle r="33" fill="#ffdf9c" />
              <circle r="18" fill="#a73752" />
            </g>
          }
          @case ('conference') {
            @for (n of tracks; track n) {
              <ellipse
                [attr.cx]="157 + n * 14"
                [attr.cy]="114 - n * 5"
                rx="49"
                ry="76"
                [attr.transform]="'rotate(32 ' + (157 + n * 14) + ' ' + (114 - n * 5) + ')'"
                stroke="currentColor"
                fill="none"
                stroke-width="2"
              />
            }
            <circle cx="256" cy="82" r="26" fill="#ffcd82" />
          }
          @default {
            <circle cx="259" cy="70" r="51" fill="#ffe1ae" />
            @for (n of tracks; track n) {
              <path
                [attr.transform]="'translate(0 ' + n * 7 + ')'"
                d="M86 146Q172 30 232 91T386 52"
                fill="none"
                stroke="currentColor"
                stroke-width="5"
              />
            }
          }
        }
      </svg>
      <div class="d-flex align-items-center justify-content-between gap-2">
        <span class="sd-code-pill text-truncate">{{ ev.eventCode }}</span>
        <app-status-badge [status]="ev.eventStatus" />
      </div>
      <time [attr.datetime]="ev.startDate" aria-hidden="true">
        {{ ev.startDate | date: 'dd' }} <small>{{ ev.startDate | date: 'MMM' }}</small>
      </time>
      <div class="sd-card-actions-overlay sd-glass"><ng-content /></div>
    </div>
    <div class="sd-editorial-meta">
      <span class="sd-eyebrow">{{ ev.eventType }}</span>
      <a [routerLink]="['/events', ev.eventId]" class="sd-card-title">{{ ev.eventName }}</a>
      <span class="small sd-muted">{{ formatDateRange(ev.startDate, ev.endDate) }}</span>
      <div class="d-flex justify-content-between flex-wrap gap-1 small mt-auto pt-2 tabular-nums">
        <span>{{ ev.registeredCount }} / {{ ev.eventCapacity }} seats</span>
        <strong>{{ ev.availableSeats ? ev.availableSeats + ' left' : 'Full' }}</strong>
      </div>
      <div class="sd-meter-track">
        <div
          class="sd-meter-fill"
          [class.sd-meter-fill--full]="!ev.availableSeats"
          [class.sd-meter-fill--warn]="ev.availableSeats > 0 && percent() >= 80"
          [style.width.%]="percent()"
        ></div>
      </div>
    </div>
  `,
  styles: `
    .poster {
      background: linear-gradient(110deg, #13394b, #207e89);
      color: #40c6bc;
    }
    [data-theme='workshop'] {
      background: linear-gradient(120deg, #063747, #148477);
      color: #55cdb8;
    }
    [data-theme='conference'] {
      background: linear-gradient(120deg, #17245e, #5063ae);
      color: #95c7ff;
    }
    [data-theme='festival'] {
      background: linear-gradient(120deg, #70204b, #cd5662);
      color: #ffce7e;
    }
    time {
      display: flex;
      align-items: baseline;
      gap: 0.35rem;
      color: white;
      font: 700 3rem/1 var(--sd-font-display);
      letter-spacing: -0.05em;
    }
    @media (hover: hover) and (min-width: 601px) {
      time {
        margin-bottom: 2.6rem;
      }
    }
    small {
      font-size: 1rem;
      text-transform: uppercase;
      letter-spacing: 0.07em;
    }
  `,
})
export class EventCardComponent {
  readonly event = input.required<EventResponse>();
  readonly tracks = Array.from({ length: 12 }, (_, i) => i);
  readonly formatDateRange = formatDateRange;
  readonly percent = computed(() =>
    Math.min(100, Math.round((100 * this.event().registeredCount) / this.event().eventCapacity)),
  );
  readonly theme = computed(() => {
    const type = this.event().eventType.trim().toLowerCase();
    return ['workshop', 'conference', 'festival'].includes(type) ? type : 'other';
  });
}
