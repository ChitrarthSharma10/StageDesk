import { AddToCalendarComponent } from '../../shared/components/add-to-calendar.component';
import { seatStatus } from '../../core/utils/seat-status';
import { SeatMeterComponent } from '../../shared/components/seat-meter.component';
import { SeatTagComponent } from '../../shared/components/seat-tag.component';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  EventResponse,
  ParsedApiError,
  RegistrationResponse,
  SessionResponse,
} from '../../core/models/api.models';
import { EventService } from '../../core/services/event.service';
import { HapticService } from '../../core/services/haptic.service';
import { RegistrationService } from '../../core/services/registration.service';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/utils/api-error.util';
import {
  extractLocalDate,
  formatDateRange,
  formatDisplayDate,
  formatTimeSlot,
} from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [
    AddToCalendarComponent,
    SeatMeterComponent,
    SeatTagComponent,
    RouterLink,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ApiErrorBannerComponent,
  ],
  template: `
    <section class="sd-container sd-page pb-5">
      <div class="mb-3">
        <a routerLink="/events" class="sd-btn sd-btn-ghost sd-btn-xs">
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>Back to Events</span>
        </a>
      </div>

      <app-api-error-banner
        [error]="error()"
        [actionLabel]="showCancelShortcut() ? 'Cancel Event Instead' : ''"
        (actionClick)="requestCancelEvent()"
        (dismiss)="clearError()"
      />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else if (event(); as ev) {
        <div class="sd-page-header">
          <div>
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="sd-code-inline">{{ ev.eventCode }}</span>
              <span class="sd-eyebrow">{{ ev.eventType }}</span>
              <app-status-badge [status]="ev.eventStatus" />
            </div>
            <h1 class="sd-page-title">{{ ev.eventName }}</h1>
            <p class="sd-page-subtitle tabular-nums">
              {{ formatDateRange(ev.startDate, ev.endDate) }}
              @if (ev.description) {
                <span> · {{ ev.description }}</span>
              }
            </p>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <a
              [routerLink]="['/sessions/new']"
              [queryParams]="{ eventId: ev.eventId }"
              class="sd-btn sd-btn-secondary"
            >
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">schedule</span>
              <span>Schedule Session</span>
            </a>
            @if (ev.eventStatus === 'PUBLISHED') {
              <a
                [routerLink]="['/registrations/new']"
                [queryParams]="{ eventId: ev.eventId }"
                class="sd-btn sd-btn-primary"
              >
                <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">person_add</span>
                <span>Register Attendee</span>
              </a>
            }
            <a [routerLink]="['/events', ev.eventId, 'edit']" class="sd-btn sd-btn-secondary">
              Edit
            </a>
            @if (ev.eventStatus !== 'CANCELLED') {
              <button type="button" class="sd-btn sd-btn-secondary" (click)="requestCancelEvent()">
                Cancel Event
              </button>
            }
            <button type="button" class="sd-btn sd-btn-danger-outline" (click)="requestDeleteEvent()">
              Delete
            </button>
          </div>
        </div>

        <!-- Live Capacity Summary Strip (Warm-Stone) -->
        <div class="row g-3 mb-5">
          <div class="col-md-5">
            <div class="sd-stone p-4 h-100">
              <div class="d-flex justify-content-between align-items-baseline mb-2">
                <span class="sd-eyebrow">Live Seat Capacity</span>
                <span class="small fw-semibold tabular-nums">
                  {{ occupancyPct() }}% filled
                </span>
              </div>
              <div class="d-flex align-items-baseline gap-2 mb-3">
                <span class="sd-heading tabular-nums" style="font-size: 2rem;">
                  {{ ev.registeredCount }}
                </span>
                <span class="sd-muted tabular-nums">
                  / {{ ev.eventCapacity }} registered
                </span>
              </div>
              <app-seat-meter [event]="ev" />
              <div class="small sd-muted mt-2 tabular-nums">
                <app-seat-tag [event]="ev">
                  <strong>{{ ev.availableSeats }}</strong> available seats remaining (cancelled registrations excluded)
                </app-seat-tag>
              </div>
            </div>
          </div>

          <div class="col-6 col-md-3">
            <div class="sd-stone p-4 h-100 d-flex flex-column justify-content-between">
              <span class="sd-eyebrow">Scheduled Sessions</span>
              <div class="sd-heading tabular-nums" style="font-size: 2rem;">
                {{ sessions().length }}
              </div>
              <a
                [routerLink]="['/sessions/timetable']"
                [queryParams]="{ eventId: ev.eventId }"
                class="small text-decoration-none fw-medium"
              >
                Open in timetable →
              </a>
            </div>
          </div>

          <div class="col-6 col-md-4">
            <div class="sd-stone p-4 h-100 d-flex flex-column justify-content-between">
              <span class="sd-eyebrow">Registration Policy</span>
              <div class="fw-semibold">
                @if (ev.eventStatus === 'PUBLISHED') {
                  Open for attendee signup
                } @else if (ev.eventStatus === 'DRAFT') {
                  Publish event to accept signups
                } @else {
                  Closed to new signups & sessions
                }
              </div>
              <div class="small sd-muted tabular-nums">
                {{ cancelledRegCount() }} cancelled · {{ registrations().length }} total records
              </div>
            </div>
          </div>
        </div>

        <!-- Embedded Scheduled Sessions -->
        <div class="sd-panel mb-5">
          <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
            <div>
              <div class="sd-eyebrow mb-1">Agenda</div>
              <h2 class="sd-section-title">Scheduled Sessions ({{ sessions().length }})</h2>
            </div>
            <a
              [routerLink]="['/sessions/new']"
              [queryParams]="{ eventId: ev.eventId }"
              class="sd-btn sd-btn-secondary sd-btn-sm"
            >
              + Schedule Session
            </a>
          </div>

          @if (sessions().length === 0) {
            <app-empty-state
              icon="calendar_clock"
              title="No sessions scheduled for this event"
              description="Assign venues, speakers, and time slots inside the event date range."
              ctaLabel="Schedule Session"
              [ctaLink]="['/sessions/new']"
              [ctaQueryParams]="{ eventId: ev.eventId }"
            />
          } @else {
            <div class="sd-table-wrap">
              <table class="sd-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Session</th>
                    <th>Venue</th>
                    <th>Speaker</th>
                    <th class="text-end">Capacity</th>
                    <th class="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of sessions(); track s.sessionId) {
                    <tr>
                      <td class="tabular-nums text-nowrap">
                        <div class="fw-medium">{{ formatDisplayDate(extractLocalDate(s.startDateTime)) }}</div>
                        <div class="small sd-muted">{{ formatTimeSlot(s.startDateTime, s.endDateTime) }}</div>
                      </td>
                      <td class="fw-semibold">
                        {{ s.sessionTitle }}
                        <app-add-to-calendar [session]="s" [status]="ev.eventStatus" />
                      </td>
                      <td>
                        <a [routerLink]="['/venues', s.venueId]" class="sd-muted text-decoration-none">
                          {{ s.venueName }}
                        </a>
                      </td>
                      <td>
                        <a [routerLink]="['/speakers', s.speakerId]" class="sd-muted text-decoration-none">
                          {{ s.speakerName }}
                        </a>
                      </td>
                      <td class="text-end tabular-nums">{{ s.sessionCapacity }}</td>
                      <td class="text-end text-nowrap">
                        <div class="d-inline-flex gap-1">
                          <a [routerLink]="['/sessions', s.sessionId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">
                            Edit
                          </a>
                          <button
                            type="button"
                            class="sd-btn sd-btn-danger-outline sd-btn-xs"
                            (click)="requestDeleteSession(s)"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Embedded Attendee Registrations -->
        <div class="sd-panel">
          <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
            <div>
              <div class="sd-eyebrow mb-1">Roster</div>
              <h2 class="sd-section-title">Attendee Registrations ({{ registrations().length }})</h2>
            </div>
            <div class="d-flex gap-2">
              <a
                [routerLink]="['/registrations']"
                [queryParams]="{ eventId: ev.eventId }"
                class="sd-btn sd-btn-ghost sd-btn-sm"
              >
                Open in Registrations
              </a>
              <a
                [routerLink]="['/registrations/new']"
                [queryParams]="{ eventId: ev.eventId }"
                class="sd-btn sd-btn-secondary sd-btn-sm"
              >
                + Register Attendee
              </a>
            </div>
          </div>

          @if (registrations().length === 0) {
            <app-empty-state
              icon="how_to_reg"
              title="No attendee registrations yet"
              description="Published events can accept attendee registrations up to event capacity."
              [ctaLabel]="ev.eventStatus === 'PUBLISHED' ? 'Register Attendee' : ''"
              [ctaLink]="ev.eventStatus === 'PUBLISHED' ? ['/registrations/new'] : null"
              [ctaQueryParams]="ev.eventStatus === 'PUBLISHED' ? { eventId: ev.eventId } : null"
            />
          } @else {
            <div class="sd-table-wrap">
              <table class="sd-table">
                <thead>
                  <tr>
                    <th>Attendee</th>
                    <th>Contact</th>
                    <th>Registered On</th>
                    <th>Status</th>
                    <th>Session Note</th>
                    <th class="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (reg of registrations(); track reg.registrationId) {
                    <tr>
                      <td class="fw-semibold">{{ reg.attendeeName }}</td>
                      <td>
                        <div>{{ reg.attendeeEmail }}</div>
                        @if (reg.phone) {
                          <div class="small sd-muted tabular-nums">{{ reg.phone }}</div>
                        }
                      </td>
                      <td class="tabular-nums text-nowrap">{{ formatDisplayDate(reg.registrationDate) }}</td>
                      <td><app-status-badge [status]="reg.registrationStatus" /></td>
                      <td class="small sd-muted">{{ reg.sessionSelection || '—' }}</td>
                      <td class="text-end text-nowrap">
                        <div class="d-inline-flex gap-1">
                          <a
                            [routerLink]="['/registrations', reg.registrationId, 'edit']"
                            class="sd-btn sd-btn-secondary sd-btn-xs"
                          >
                            Edit
                          </a>
                          @if (reg.registrationStatus === 'REGISTERED') {
                            <button
                              type="button"
                              class="sd-btn sd-btn-ghost sd-btn-xs"
                              (click)="requestCancelRegistration(reg)"
                            >
                              Cancel
                            </button>
                          } @else {
                            <button
                              type="button"
                              class="sd-btn sd-btn-ghost sd-btn-xs"
                              (click)="requestReactivateRegistration(reg)"
                            >
                              Reactivate
                            </button>
                          }
                          <button
                            type="button"
                            class="sd-btn sd-btn-danger-outline sd-btn-xs"
                            (click)="requestDeleteRegistration(reg)"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Floating Glass Capacity Bar -->
        <div class="sd-floating-bar-wrap">
          <div class="sd-floating-bar sd-glass-elevated">
            <div class="d-flex align-items-center gap-3">
              <app-status-badge [status]="ev.eventStatus" />
              <div class="small tabular-nums">
                <strong>{{ ev.registeredCount }} / {{ ev.eventCapacity }}</strong> active seats
                <span class="sd-muted ms-1">({{ ev.availableSeats }} left)</span>
              </div>
            </div>
            <div class="d-flex align-items-center gap-2">
              <a
                [routerLink]="['/sessions/new']"
                [queryParams]="{ eventId: ev.eventId }"
                class="sd-btn sd-btn-secondary sd-btn-xs"
              >
                + Session
              </a>
              @if (ev.eventStatus === 'PUBLISHED') {
                <a
                  [routerLink]="['/registrations/new']"
                  [queryParams]="{ eventId: ev.eventId }"
                  class="sd-btn sd-btn-primary sd-btn-xs"
                >
                  + Register
                </a>
              }
            </div>
          </div>
        </div>

        <app-confirm-dialog
          [open]="pendingAction() !== null"
          [title]="pendingAction()?.title ?? ''"
          [message]="pendingAction()?.message ?? ''"
          [confirmLabel]="pendingAction()?.confirmLabel ?? 'Confirm'"
          [destructive]="pendingAction()?.destructive ?? true"
          [busy]="mutating()"
          (confirmed)="executePending()"
          (cancelled)="pendingAction.set(null)"
        />
      }
    </section>
  `,
  styles: [
    `
      .sd-code-inline {
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        padding: 0.2rem 0.55rem;
        border-radius: 6px;
        background: var(--sd-surface);
        color: var(--sd-ink-secondary);
      }

      .sd-floating-bar-wrap {
        position: sticky;
        bottom: 16px;
        margin-top: 2.5rem;
        display: flex;
        justify-content: center;
        pointer-events: none;
        z-index: 1005;
      }

      .sd-floating-bar {
        pointer-events: auto;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.65rem 1rem;
        border-radius: 9999px;
        width: min(680px, 100%);
      }
    `,
  ],
})
export class EventDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly sessionService = inject(SessionService);
  private readonly registrationService = inject(RegistrationService);
  private readonly toast = inject(ToastService);
  readonly haptic = inject(HapticService);

  private eventId = 0;

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly showCancelShortcut = signal(false);

  readonly event = signal<EventResponse | null>(null);
  readonly sessions = signal<SessionResponse[]>([]);
  readonly registrations = signal<RegistrationResponse[]>([]);

  readonly mutating = signal(false);
  readonly pendingAction = signal<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive: boolean;
    run: () => void;
  } | null>(null);

  readonly formatDateRange = formatDateRange;
  readonly formatDisplayDate = formatDisplayDate;
  readonly formatTimeSlot = formatTimeSlot;
  readonly extractLocalDate = extractLocalDate;

  readonly occupancyPct = computed(() => {
    const ev = this.event();
    return ev ? seatStatus(ev.registeredCount, ev.eventCapacity).percent : 0;
  });

  readonly cancelledRegCount = computed(
    () => this.registrations().filter((r) => r.registrationStatus === 'CANCELLED').length,
  );

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isInteger(id) || id <= 0) {
        this.error.set(parseApiError(new Error('Invalid event ID.')));
        this.loading.set(false);
        return;
      }
      this.eventId = id;
      this.loadAll();
    });
  }

  loadAll(): void {
    this.loading.set(true);
    this.clearError();

    forkJoin({
      event: this.eventService.getById(this.eventId),
      sessions: this.sessionService.getAll({ eventId: this.eventId }).pipe(catchError(() => of([]))),
      registrations: this.registrationService
        .getAll({ eventId: this.eventId })
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ event, sessions, registrations }) => {
        this.event.set(event);
        this.sessions.set(sessions);
        this.registrations.set(registrations);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load event details.'));
        this.loading.set(false);
      },
    });
  }

  clearError(): void {
    this.error.set(null);
    this.showCancelShortcut.set(false);
  }

  requestCancelEvent(): void {
    const ev = this.event();
    if (!ev) return;
    this.pendingAction.set({
      title: `Cancel event "${ev.eventName}"?`,
      message:
        'Sets status to CANCELLED via PUT. New sessions and new registrations will be rejected while preserving existing history.',
      confirmLabel: 'Cancel Event',
      destructive: true,
      run: () => {
        this.mutating.set(true);
        this.eventService.cancel(ev).subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            this.toast.success('Event cancelled', `${ev.eventName} status set to CANCELLED.`);
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to cancel event.'),
        });
      },
    });
  }

  requestDeleteEvent(): void {
    const ev = this.event();
    if (!ev) return;
    this.pendingAction.set({
      title: `Delete event "${ev.eventName}"?`,
      message:
        'Permanent deletion only succeeds if the event has zero sessions and zero registrations.',
      confirmLabel: 'Delete Event',
      destructive: true,
      run: () => {
        this.mutating.set(true);
        this.eventService.delete(ev.eventId).subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            this.toast.success('Event deleted', `${ev.eventName} was permanently removed.`);
            this.router.navigate(['/events']);
          },
          error: (err) => {
            const parsed = parseApiError(err, 'Failed to delete event.');
            this.mutating.set(false);
            this.pendingAction.set(null);
            this.error.set(parsed);
            if (parsed.isConflict && ev.eventStatus !== 'CANCELLED') {
              this.showCancelShortcut.set(true);
            }
            this.toast.error(parsed.message, parsed.guidance ?? undefined);
          },
        });
      },
    });
  }

  requestDeleteSession(session: SessionResponse): void {
    this.pendingAction.set({
      title: `Delete session "${session.sessionTitle}"?`,
      message: 'This removes the scheduled session and frees the venue and speaker time slot.',
      confirmLabel: 'Delete Session',
      destructive: true,
      run: () => {
        this.mutating.set(true);
        this.sessionService.delete(session.sessionId).subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            this.toast.success('Session deleted', `${session.sessionTitle} was removed.`);
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to delete session.'),
        });
      },
    });
  }

  requestCancelRegistration(reg: RegistrationResponse): void {
    this.pendingAction.set({
      title: `Cancel registration for ${reg.attendeeName}?`,
      message: 'Changes status to CANCELLED and immediately frees one seat on this event.',
      confirmLabel: 'Cancel Registration',
      destructive: true,
      run: () => {
        this.mutating.set(true);
        this.registrationService.setStatus(reg, 'CANCELLED').subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            this.toast.success('Registration cancelled', `${reg.attendeeName} cancelled; seat freed.`);
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to cancel registration.'),
        });
      },
    });
  }

  requestReactivateRegistration(reg: RegistrationResponse): void {
    this.pendingAction.set({
      title: `Reactivate registration for ${reg.attendeeName}?`,
      message:
        'Sets status back to REGISTERED. Requires the event to be PUBLISHED with available seats and no duplicate active email.',
      confirmLabel: 'Reactivate',
      destructive: false,
      run: () => {
        this.mutating.set(true);
        this.registrationService.setStatus(reg, 'REGISTERED').subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            this.toast.success('Registration reactivated', `${reg.attendeeName} is REGISTERED.`);
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to reactivate registration.'),
        });
      },
    });
  }

  requestDeleteRegistration(reg: RegistrationResponse): void {
    this.pendingAction.set({
      title: `Delete registration for ${reg.attendeeName}?`,
      message:
        'Only CANCELLED registrations may be deleted. Active registrations will return a 409 conflict.',
      confirmLabel: 'Delete Registration',
      destructive: true,
      run: () => {
        this.mutating.set(true);
        this.registrationService.delete(reg.registrationId).subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            this.toast.success('Registration deleted');
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to delete registration.'),
        });
      },
    });
  }

  executePending(): void {
    this.pendingAction()?.run();
  }

  private handleMutationError(err: unknown, fallback: string): void {
    const parsed = parseApiError(err, fallback);
    this.mutating.set(false);
    this.pendingAction.set(null);
    this.error.set(parsed);
    this.toast.error(parsed.message, parsed.guidance ?? undefined);
  }
}
