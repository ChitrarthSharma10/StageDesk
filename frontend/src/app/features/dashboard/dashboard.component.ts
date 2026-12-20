import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  DashboardResponse,
  EVENT_STATUSES,
  EventResponse,
  EventStatus,
  ParsedApiError,
  SessionResponse,
  VenueResponse,
} from '../../core/models/api.models';
import { DashboardService } from '../../core/services/dashboard.service';
import { HapticService } from '../../core/services/haptic.service';
import { SessionService } from '../../core/services/session.service';
import { VenueService } from '../../core/services/venue.service';
import { parseApiError } from '../../core/utils/api-error.util';
import {
  extractLocalDate,
  formatDateRange,
  formatDisplayDate,
  formatTimeSlot,
  todayLocalIsoDate,
} from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    StatusBadgeComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ApiErrorBannerComponent,
  ],
  template: `
    <section class="sd-container sd-page">
      <div class="sd-hero">
        <div class="sd-eyebrow mb-2">Operations Overview</div>
        <h1 class="sd-hero__title">StageDesk</h1>
        <p class="sd-hero__subtitle">
          Live venue inventory, session schedules, and attendee registration capacity across your events.
        </p>
        <div class="sd-hero__actions">
          <a routerLink="/events/new" class="sd-btn sd-btn-primary" (click)="haptic.tick()">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
            <span>Create Event</span>
          </a>
          <a routerLink="/sessions/new" class="sd-btn sd-btn-secondary" (click)="haptic.tick()">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">schedule</span>
            <span>Schedule Session</span>
          </a>
          <a routerLink="/registrations/new" class="sd-btn sd-btn-secondary" (click)="haptic.tick()">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">person_add</span>
            <span>Register Attendee</span>
          </a>
        </div>
      </div>

      <app-api-error-banner
        [error]="error()"
        actionLabel="Retry"
        (actionClick)="loadDashboard()"
        (dismiss)="error.set(null)"
      />

      @if (loading()) {
        <app-skeleton-loader variant="kpis" [count]="4" />
        <div class="mt-5">
          <app-skeleton-loader variant="cards" [count]="3" />
        </div>
      } @else if (summary(); as data) {
        <!-- 4 Primary KPI Metric Blocks (Warm-Stone, Tabular Numbers) -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-sm-6 col-lg-3">
            <a routerLink="/events" class="sd-kpi-card sd-stone" (click)="haptic.tick()">
              <div class="d-flex align-items-center justify-content-between">
                <span class="sd-eyebrow">Events</span>
                <span class="material-symbols-outlined sd-muted" aria-hidden="true">event</span>
              </div>
              <div class="sd-kpi-value tabular-nums">{{ data.totalEvents }}</div>
              <div class="sd-kpi-sub tabular-nums">
                {{ data.countsByStatus['PUBLISHED'] ?? 0 }} published · {{ data.upcomingEvents.length }} upcoming
              </div>
            </a>
          </div>

          <div class="col-12 col-sm-6 col-lg-3">
            <a routerLink="/registrations" class="sd-kpi-card sd-stone" (click)="haptic.tick()">
              <div class="d-flex align-items-center justify-content-between">
                <span class="sd-eyebrow">Active Registrations</span>
                <span class="material-symbols-outlined sd-muted" aria-hidden="true">how_to_reg</span>
              </div>
              <div class="sd-kpi-value tabular-nums">{{ data.activeRegistrations }}</div>
              <div class="sd-kpi-sub tabular-nums">
                {{ data.cancelledRegistrations }} cancelled · excludes cancelled seats
              </div>
            </a>
          </div>

          <div class="col-12 col-sm-6 col-lg-3">
            <a routerLink="/directory" class="sd-kpi-card sd-stone" (click)="haptic.tick()">
              <div class="d-flex align-items-center justify-content-between">
                <span class="sd-eyebrow">Venues & Speakers</span>
                <span class="material-symbols-outlined sd-muted" aria-hidden="true">apartment</span>
              </div>
              <div class="sd-kpi-value tabular-nums">
                {{ data.totalVenues }}
                <span class="sd-kpi-slash">/</span>
                {{ data.totalSpeakers }}
              </div>
              <div class="sd-kpi-sub tabular-nums">
                {{ totalVenueCapacity() }} total venue seats across {{ data.totalVenues }} spaces
              </div>
            </a>
          </div>

          <div class="col-12 col-sm-6 col-lg-3">
            <a routerLink="/sessions/timetable" class="sd-kpi-card sd-stone" (click)="haptic.tick()">
              <div class="d-flex align-items-center justify-content-between">
                <span class="sd-eyebrow">Scheduled Sessions</span>
                <span class="material-symbols-outlined sd-muted" aria-hidden="true">calendar_view_day</span>
              </div>
              <div class="sd-kpi-value tabular-nums">{{ data.totalSessions }}</div>
              <div class="sd-kpi-sub tabular-nums">
                {{ upcomingSessions().length }} upcoming on schedule
              </div>
            </a>
          </div>
        </div>

        <!-- Chart cards -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-lg-7">
            <div class="sd-chart-card sd-stone">
              <div class="sd-chart-head">
                <div>
                  <div class="sd-chart-title">Seats filled by upcoming event</div>
                  <div class="sd-chart-sub">Active registrations against capacity</div>
                </div>
              </div>
              @if (data.upcomingEvents.length === 0) {
                <div class="sd-chart-empty">No upcoming events to chart yet.</div>
              } @else {
                <div class="sd-bars" role="img" aria-label="Seats filled per upcoming event">
                  @for (ev of data.upcomingEvents.slice(0, 8); track ev.eventId) {
                    <a [routerLink]="['/events', ev.eventId]" class="sd-bar-col" [attr.title]="ev.eventName + ': ' + ev.registeredCount + ' / ' + ev.eventCapacity">
                      <span class="sd-bar-value tabular-nums">{{ capacityPct(ev) }}%</span>
                      <span class="sd-bar-track">
                        <span class="sd-bar-fill" [style.height.%]="capacityPct(ev)"></span>
                      </span>
                      <span class="sd-bar-label">{{ ev.eventCode }}</span>
                    </a>
                  }
                </div>
              }
            </div>
          </div>

          <div class="col-12 col-lg-5">
            <div class="sd-chart-card sd-stone">
              <div class="sd-chart-head">
                <div>
                  <div class="sd-chart-title">Events by status</div>
                  <div class="sd-chart-sub">{{ data.totalEvents }} events in total</div>
                </div>
              </div>
              <div class="sd-split-list">
                @for (status of statuses; track status) {
                  <div class="sd-split-row">
                    <div class="sd-split-name">
                      <span>{{ status }}</span>
                      <span class="tabular-nums sd-muted">{{ data.countsByStatus[status] ?? 0 }}</span>
                    </div>
                    <div class="sd-meter-track">
                      <div class="sd-meter-fill" [style.width.%]="statusPct(data, status)"></div>
                    </div>
                    <span class="sd-split-pct tabular-nums">{{ statusPct(data, status) }}%</span>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Event Status Distribution Bar -->
        <div class="sd-status-strip mb-5">
          <span class="sd-eyebrow me-2">Events by Status</span>
          <div class="d-flex flex-wrap gap-2">
            @for (status of statuses; track status) {
              <a
                [routerLink]="['/events']"
                [queryParams]="{ status }"
                class="sd-status-pill-link"
                (click)="haptic.tick()"
              >
                <app-status-badge [status]="status" />
                <span class="sd-status-pill-count tabular-nums">
                  {{ data.countsByStatus[status] ?? 0 }}
                </span>
              </a>
            }
          </div>
        </div>

        <!-- Horizontal Scroll-Snapped Upcoming Events Strip -->
        <div class="sd-panel mb-5">
          <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-4">
            <div>
              <div class="sd-eyebrow mb-1">Live Capacity</div>
              <h2 class="sd-section-title">Upcoming Events</h2>
            </div>
            <a routerLink="/events" class="sd-btn sd-btn-ghost sd-btn-sm" (click)="haptic.tick()">
              <span>View all events</span>
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_forward</span>
            </a>
          </div>

          @if (data.upcomingEvents.length === 0) {
            <app-empty-state
              icon="event_upcoming"
              title="No upcoming draft or published events"
              description="Events scheduled on or after today in DRAFT or PUBLISHED status appear here automatically."
              ctaLabel="Create Event"
              [ctaLink]="['/events/new']"
            />
          } @else {
            <div class="sd-snap-strip" aria-label="Upcoming events">
              @for (ev of data.upcomingEvents; track ev.eventId) {
                <article class="sd-editorial-card sd-snap-item">
                  <div class="sd-editorial-frame">
                    <div class="d-flex align-items-center justify-content-between gap-2">
                      <span class="sd-code-tag">{{ ev.eventCode }}</span>
                      <app-status-badge [status]="ev.eventStatus" />
                    </div>

                    <div class="sd-monogram">{{ ev.eventCode }}</div>

                    <div class="sd-card-capacity">
                      <div class="d-flex justify-content-between align-items-baseline small mb-1">
                        <span class="sd-muted">Active Seats</span>
                        <span class="fw-semibold tabular-nums">
                          {{ ev.registeredCount }} / {{ ev.eventCapacity }}
                        </span>
                      </div>
                      <div class="sd-meter-track">
                        <div
                          class="sd-meter-fill"
                          [class.sd-meter-fill--full]="ev.availableSeats <= 0"
                          [class.sd-meter-fill--warn]="
                            ev.availableSeats > 0 && capacityPct(ev) >= 80
                          "
                          [style.width.%]="capacityPct(ev)"
                        ></div>
                      </div>
                    </div>

                    <div class="sd-card-actions-overlay sd-glass">
                      <a
                        [routerLink]="['/events', ev.eventId]"
                        class="sd-btn sd-btn-primary sd-btn-xs flex-grow-1"
                        (click)="haptic.tick()"
                      >
                        View
                      </a>
                      <a
                        [routerLink]="['/events', ev.eventId, 'edit']"
                        class="sd-btn sd-btn-secondary sd-btn-xs"
                        (click)="haptic.tick()"
                      >
                        Edit
                      </a>
                      @if (ev.eventStatus === 'PUBLISHED' && ev.availableSeats > 0) {
                        <a
                          [routerLink]="['/registrations/new']"
                          [queryParams]="{ eventId: ev.eventId }"
                          class="sd-btn sd-btn-secondary sd-btn-xs"
                          (click)="haptic.tick()"
                        >
                          Register
                        </a>
                      }
                    </div>
                  </div>

                  <div class="sd-editorial-meta">
                    <span class="sd-eyebrow">{{ ev.eventType }}</span>
                    <a [routerLink]="['/events', ev.eventId]" class="sd-card-title-link">
                      {{ ev.eventName }}
                    </a>
                    <div class="d-flex justify-content-between align-items-center small sd-muted tabular-nums">
                      <span>{{ formatDateRange(ev.startDate, ev.endDate) }}</span>
                      <span>
                        @if (ev.availableSeats <= 0) {
                          <strong style="color: var(--sd-rose-ink)">Full</strong>
                        } @else {
                          {{ ev.availableSeats }} left
                        }
                      </span>
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </div>

        <!-- Quick-Glance Today & Upcoming Sessions -->
        <div class="sd-panel">
          <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-4">
            <div>
              <div class="sd-eyebrow mb-1">Schedule Pulse</div>
              <h2 class="sd-section-title">Upcoming Sessions</h2>
            </div>
            <div class="d-flex gap-2">
              <a routerLink="/sessions/new" class="sd-btn sd-btn-secondary sd-btn-sm" (click)="haptic.tick()">
                Schedule Session
              </a>
              <a routerLink="/sessions/timetable" class="sd-btn sd-btn-ghost sd-btn-sm" (click)="haptic.tick()">
                <span>Full timetable</span>
                <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_forward</span>
              </a>
            </div>
          </div>

          @if (upcomingSessions().length === 0) {
            <app-empty-state
              icon="calendar_clock"
              title="No upcoming sessions scheduled"
              description="Schedule a session for an active event to build your venue and speaker timetable."
              ctaLabel="Schedule Session"
              [ctaLink]="['/sessions/new']"
            />
          } @else {
            <div class="sd-table-wrap">
              <table class="sd-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Session</th>
                    <th>Event</th>
                    <th>Venue</th>
                    <th>Speaker</th>
                    <th class="text-end">Capacity</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of upcomingSessions().slice(0, 6); track s.sessionId) {
                    <tr>
                      <td class="tabular-nums text-nowrap">
                        <div class="fw-medium">{{ formatDisplayDate(extractLocalDate(s.startDateTime)) }}</div>
                        <div class="small sd-muted">{{ formatTimeSlot(s.startDateTime, s.endDateTime) }}</div>
                      </td>
                      <td>
                        <a [routerLink]="['/sessions', s.sessionId, 'edit']" class="fw-semibold text-decoration-none">
                          {{ s.sessionTitle }}
                        </a>
                      </td>
                      <td>
                        <a [routerLink]="['/events', s.eventId]" class="sd-muted text-decoration-none">
                          {{ s.eventName }}
                        </a>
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
                      <td class="text-end tabular-nums fw-medium">{{ s.sessionCapacity }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .sd-kpi-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 1.25rem 1.35rem;
        text-decoration: none;
        color: var(--sd-ink);
        height: 100%;
        min-height: 132px;
        transition:
          background-color 180ms var(--sd-ease),
          transform 160ms var(--sd-ease);
      }

      .sd-kpi-card:hover {
        background-color: var(--sd-surface-hover);
      }

      .sd-kpi-value {
        font-family: var(--sd-font-display);
        font-size: 2.15rem;
        font-weight: 700;
        letter-spacing: -0.04em;
        line-height: 1.1;
        margin-top: 0.7rem;
      }

      .sd-kpi-slash {
        color: var(--sd-ink-subtle);
        font-weight: 500;
        font-size: 1.45rem;
        margin-inline: 0.1rem;
      }

      .sd-kpi-sub {
        margin-top: 0.45rem;
        font-size: 0.8rem;
        color: var(--sd-ink-muted);
      }

      .sd-status-strip {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.75rem;
        padding-block: 0.85rem;
        border-top: 1px solid var(--sd-border);
        border-bottom: 1px solid var(--sd-border);
      }

      .sd-status-pill-link {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.25rem 0.65rem 0.25rem 0.3rem;
        border-radius: 9999px;
        border: 1px solid var(--sd-border);
        text-decoration: none;
        color: var(--sd-ink);
        transition: background-color 150ms var(--sd-ease);
      }

      .sd-status-pill-link:hover {
        background: var(--sd-surface);
      }

      .sd-status-pill-count {
        font-size: 0.8125rem;
        font-weight: 600;
      }

      .sd-chart-card {
        padding: 1.25rem 1.4rem;
        height: 100%;
      }
      .sd-chart-title {
        font-family: var(--sd-font-display);
        font-weight: 600;
        font-size: 1rem;
        letter-spacing: -0.02em;
      }
      .sd-chart-sub {
        font-size: 0.78rem;
        color: var(--sd-ink-muted);
      }
      .sd-chart-head {
        margin-bottom: 1rem;
      }
      .sd-chart-empty {
        padding: 2rem 0;
        text-align: center;
        color: var(--sd-ink-muted);
        font-size: 0.875rem;
      }
      .sd-bars {
        display: flex;
        align-items: flex-end;
        gap: 0.75rem;
        height: 190px;
      }
      .sd-bar-col {
        flex: 1;
        min-width: 0;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.35rem;
        text-decoration: none;
        color: var(--sd-ink);
      }
      .sd-bar-value {
        font-size: 0.72rem;
        color: var(--sd-ink-muted);
      }
      .sd-bar-track {
        flex: 1;
        width: 100%;
        display: flex;
        align-items: flex-end;
        background: #e9eff1;
        border-radius: 12px;
        overflow: hidden;
      }
      .sd-bar-fill {
        display: block;
        width: 100%;
        min-height: 4px;
        border-radius: 12px;
        background: linear-gradient(180deg, #2f7e96, #0a4a62);
        transition: height 320ms var(--sd-ease);
      }
      .sd-bar-col:hover .sd-bar-fill {
        background: repeating-linear-gradient(135deg, #0a4a62 0 3px, #2f7e96 3px 6px);
      }
      .sd-bar-label {
        font-size: 0.7rem;
        font-weight: 600;
        letter-spacing: 0.04em;
        color: var(--sd-ink-secondary);
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sd-split-list {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
      }
      .sd-split-row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 0.3rem 0.75rem;
        align-items: center;
      }
      .sd-split-name {
        display: flex;
        justify-content: space-between;
        gap: 0.5rem;
        font-size: 0.875rem;
        font-weight: 500;
        grid-column: 1 / -1;
      }
      .sd-split-pct {
        font-size: 0.78rem;
        color: var(--sd-ink-muted);
        min-width: 2.5rem;
        text-align: right;
      }

      .sd-code-tag {
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: var(--sd-ink-secondary);
        background: rgba(255, 255, 255, 0.85);
        border: 1px solid var(--sd-border);
        padding: 0.18rem 0.52rem;
        border-radius: 6px;
      }

      .sd-card-capacity {
        margin-top: auto;
      }

      .sd-card-title-link {
        font-family: var(--sd-font-display);
        font-size: 1.05rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--sd-ink);
        text-decoration: none;
      }

      .sd-card-title-link:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    `,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly venueService = inject(VenueService);
  private readonly sessionService = inject(SessionService);
  readonly haptic = inject(HapticService);

  readonly statuses = EVENT_STATUSES;
  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly summary = signal<DashboardResponse | null>(null);
  readonly venues = signal<VenueResponse[]>([]);
  readonly sessions = signal<SessionResponse[]>([]);

  readonly totalVenueCapacity = computed(() =>
    this.venues().reduce((sum, v) => sum + (v.capacity ?? 0), 0),
  );

  readonly upcomingSessions = computed(() => {
    const today = todayLocalIsoDate();
    const list = this.sessions();
    const upcoming = list.filter((s) => extractLocalDate(s.startDateTime) >= today);
    return upcoming.length > 0 ? upcoming : list;
  });

  statusPct(data: DashboardResponse, status: EventStatus): number {
    const total = data.totalEvents;
    return total > 0 ? Math.round(((data.countsByStatus[status] ?? 0) / total) * 100) : 0;
  }

  readonly formatDateRange = formatDateRange;
  readonly formatDisplayDate = formatDisplayDate;
  readonly formatTimeSlot = formatTimeSlot;
  readonly extractLocalDate = extractLocalDate;

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      summary: this.dashboardService.getSummary(),
      venues: this.venueService.getAll().pipe(catchError(() => of([] as VenueResponse[]))),
      sessions: this.sessionService.getAll().pipe(catchError(() => of([] as SessionResponse[]))),
    }).subscribe({
      next: ({ summary, venues, sessions }) => {
        this.summary.set(summary);
        this.venues.set(venues);
        this.sessions.set(sessions);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load dashboard summary.'));
        this.loading.set(false);
      },
    });
  }

  capacityPct(ev: EventResponse): number {
    if (!ev.eventCapacity || ev.eventCapacity <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((ev.registeredCount / ev.eventCapacity) * 100));
  }
}
