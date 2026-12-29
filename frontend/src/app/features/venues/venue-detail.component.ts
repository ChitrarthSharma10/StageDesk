import { EventService } from '../../core/services/event.service';
import { AddToCalendarComponent } from '../../shared/components/add-to-calendar.component';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { EventStatus, ParsedApiError, SessionResponse, VenueResponse } from '../../core/models/api.models';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { VenueService } from '../../core/services/venue.service';
import { parseApiError } from '../../core/utils/api-error.util';
import {
  extractLocalDate,
  formatDisplayDate,
  formatTimeSlot,
} from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-venue-detail',
  standalone: true,
  imports: [
    AddToCalendarComponent,
    RouterLink,
    ConfirmDialogComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ApiErrorBannerComponent,
  ],
  template: `
    <section class="sd-container sd-page">
      <div class="mb-3">
        <a routerLink="/directory" [queryParams]="{ tab: 'venues' }" class="sd-btn sd-btn-ghost sd-btn-xs">
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>Back to Venues</span>
        </a>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else if (venue(); as v) {
        <div class="sd-page-header">
          <div>
            <div class="sd-eyebrow mb-2">{{ v.venueCode }} · {{ v.city }}</div>
            <h1 class="sd-page-title">{{ v.venueName }}</h1>
            <p class="sd-page-subtitle">{{ v.address }}, {{ v.city }}</p>
          </div>
          <div class="d-flex flex-wrap gap-2">
            <a [routerLink]="['/sessions/new']" [queryParams]="{ venueId: v.venueId }" class="sd-btn sd-btn-secondary">
              Schedule Session Here
            </a>
            <a [routerLink]="['/venues', v.venueId, 'edit']" class="sd-btn sd-btn-primary">Edit Venue</a>
            <button type="button" class="sd-btn sd-btn-danger-outline" (click)="confirmOpen.set(true)">
              Delete
            </button>
          </div>
        </div>

        <div class="row g-4 mb-5">
          <div class="col-md-4">
            <div class="sd-stone p-4 h-100">
              <div class="sd-eyebrow mb-2">Room Capacity</div>
              <div class="sd-heading tabular-nums" style="font-size: 2.25rem;">{{ v.capacity }}</div>
              <div class="small sd-muted mt-1">Maximum seats per scheduled session</div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="sd-stone p-4 h-100">
              <div class="sd-eyebrow mb-2">Location</div>
              <div class="fw-semibold">{{ v.city }}</div>
              <div class="small sd-muted mt-1">{{ v.address }}</div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="sd-stone p-4 h-100">
              <div class="sd-eyebrow mb-2">Facilities & Equipment</div>
              <div class="small" style="white-space: pre-wrap;">
                {{ v.facilities || 'No additional facilities noted.' }}
              </div>
            </div>
          </div>
        </div>

        <div class="sd-panel">
          <div class="d-flex justify-content-between align-items-end mb-3">
            <div>
              <div class="sd-eyebrow mb-1">Venue Bookings</div>
              <h2 class="sd-section-title">Scheduled Sessions ({{ sessions().length }})</h2>
            </div>
          </div>

          @if (sessions().length === 0) {
            <app-empty-state
              icon="event_seat"
              title="No sessions scheduled in this venue"
              description="This space currently has no booked sessions."
              ctaLabel="Schedule Session"
              [ctaLink]="['/sessions/new']"
              [ctaQueryParams]="{ venueId: v.venueId }"
            />
          } @else {
            <div class="sd-table-wrap">
              <table class="sd-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Session</th>
                    <th>Event</th>
                    <th>Speaker</th>
                    <th class="text-end">Seats</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of sessions(); track s.sessionId) {
                    <tr>
                      <td class="tabular-nums text-nowrap">
                        <div class="fw-medium">{{ formatDisplayDate(extractLocalDate(s.startDateTime)) }}</div>
                        <div class="small sd-muted">{{ formatTimeSlot(s.startDateTime, s.endDateTime) }}</div>
                      </td>
                      <td>
                        <a [routerLink]="['/sessions', s.sessionId, 'edit']" class="fw-semibold text-decoration-none">
                          {{ s.sessionTitle }}
                        </a>
                        <app-add-to-calendar [session]="s" [status]="eventStatuses().get(s.eventId)" [address]="v.address" />
                      </td>
                      <td>
                        <a [routerLink]="['/events', s.eventId]" class="sd-muted text-decoration-none">
                          {{ s.eventName }}
                        </a>
                      </td>
                      <td>
                        <a [routerLink]="['/speakers', s.speakerId]" class="sd-muted text-decoration-none">
                          {{ s.speakerName }}
                        </a>
                      </td>
                      <td class="text-end tabular-nums">{{ s.sessionCapacity }} / {{ v.capacity }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <app-confirm-dialog
          [open]="confirmOpen()"
          [title]="'Delete venue ' + v.venueName + '?'"
          message="Are you sure you want to delete this venue? Venues with assigned sessions will be rejected with a 409 conflict."
          confirmLabel="Delete Venue"
          [busy]="deleting()"
          (confirmed)="deleteVenue(v)"
          (cancelled)="confirmOpen.set(false)"
        />
      }
    </section>
  `,
})
export class VenueDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  readonly eventStatuses = signal(new Map<number, EventStatus>());
  private readonly venueService = inject(VenueService);
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly venue = signal<VenueResponse | null>(null);
  readonly sessions = signal<SessionResponse[]>([]);
  readonly confirmOpen = signal(false);
  readonly deleting = signal(false);

  readonly formatDisplayDate = formatDisplayDate;
  readonly formatTimeSlot = formatTimeSlot;
  readonly extractLocalDate = extractLocalDate;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isInteger(id) || id <= 0) {
        this.error.set(parseApiError(new Error('Invalid venue ID.')));
        this.loading.set(false);
        return;
      }

      this.loading.set(true);
      this.error.set(null);
      forkJoin({
        // Sessions carry event IDs but omit cancellation status.
        events: this.eventService.getAll().pipe(catchError(() => of([]))),
        venue: this.venueService.getById(id),
        sessions: this.sessionService.getAll({ venueId: id }).pipe(catchError(() => of([]))),
      }).subscribe({
        next: ({ venue, sessions, events }) => {
          this.eventStatuses.set(new Map(events.map(e => [e.eventId, e.eventStatus])));
          this.venue.set(venue);
          this.sessions.set(sessions);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err, 'Failed to load venue.'));
          this.loading.set(false);
        },
      });
    });
  }

  deleteVenue(v: VenueResponse): void {
    this.deleting.set(true);
    this.error.set(null);

    this.venueService.delete(v.venueId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.toast.success('Venue deleted', `${v.venueName} was removed.`);
        this.router.navigate(['/directory'], { queryParams: { tab: 'venues' } });
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Unable to delete venue.');
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.error.set(parsed);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
      },
    });
  }
}
