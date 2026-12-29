import { AddToCalendarComponent } from '../../shared/components/add-to-calendar.component';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  EventResponse,
  ParsedApiError,
  SessionResponse,
  SpeakerResponse,
  VenueResponse,
} from '../../core/models/api.models';
import { EventService } from '../../core/services/event.service';
import { HapticService } from '../../core/services/haptic.service';
import { SessionService } from '../../core/services/session.service';
import { SpeakerService } from '../../core/services/speaker.service';
import { ToastService } from '../../core/services/toast.service';
import { VenueService } from '../../core/services/venue.service';
import { parseApiError } from '../../core/utils/api-error.util';
import {
  extractLocalDate,
  formatDisplayDate,
  formatDisplayDayHeader,
  formatTimeSlot,
} from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { SlideOverDrawerComponent } from '../../shared/components/slide-over-drawer.component';

interface VenueGroup {
  venueId: number;
  venueName: string;
  sessions: SessionResponse[];
}

interface DateGroup {
  date: string;
  label: string;
  totalSessions: number;
  venues: VenueGroup[];
}

@Component({
  selector: 'app-session-timetable',
  standalone: true,
  imports: [
    AddToCalendarComponent,
    RouterLink,
    SlideOverDrawerComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ApiErrorBannerComponent,
  ],
  template: `
    <section class="sd-container sd-page">
      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">Scheduling</div>
          <h1 class="sd-page-title">Session Timetable</h1>
          <p class="sd-page-subtitle">
            Grouped chronologically by start date and venue, ordered by ascending start time.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <div class="sd-view-toggle" role="group" aria-label="Timetable display mode">
            <button
              type="button"
              class="sd-view-btn"
              [class.sd-view-btn--active]="viewMode() === 'grouped'"
              (click)="setView('grouped')"
            >
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">table_rows</span>
              <span>Grouped Table</span>
            </button>
            <button
              type="button"
              class="sd-view-btn"
              [class.sd-view-btn--active]="viewMode() === 'columns'"
              (click)="setView('columns')"
            >
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">view_week</span>
              <span>Day Columns</span>
            </button>
          </div>

          <a routerLink="/sessions" class="sd-btn sd-btn-secondary">All Sessions</a>
          <a
            routerLink="/sessions/new"
            [queryParams]="selectedEventId() ? { eventId: selectedEventId() } : null"
            class="sd-btn sd-btn-primary"
          >
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
            <span>Schedule Session</span>
          </a>
        </div>
      </div>

      <!-- Sticky Glass Timetable Filter Bar -->
      <div class="sd-tt-filter sd-glass mb-4" role="search">
        <div class="row g-2 align-items-center">
          <div class="col-12 col-sm-6 col-lg-3">
            <label class="visually-hidden" for="tt-event">Filter by Event</label>
            <select
              id="tt-event"
              class="sd-select sd-select-sm"
              [value]="selectedEventId() ?? ''"
              (change)="onEventChange($event)"
            >
              <option value="" [selected]="selectedEventId() === null">All Events</option>
              @for (ev of events(); track ev.eventId) {
                <option [value]="ev.eventId" [selected]="selectedEventId() === ev.eventId">
                  {{ ev.eventName }} ({{ ev.eventCode }})
                </option>
              }
            </select>
          </div>

          <div class="col-12 col-sm-6 col-lg-3">
            <label class="visually-hidden" for="tt-venue">Filter by Venue</label>
            <select
              id="tt-venue"
              class="sd-select sd-select-sm"
              [value]="selectedVenueId() ?? ''"
              (change)="onVenueChange($event)"
            >
              <option value="" [selected]="selectedVenueId() === null">All Venues</option>
              @for (v of venues(); track v.venueId) {
                <option [value]="v.venueId" [selected]="selectedVenueId() === v.venueId">
                  {{ v.venueName }} ({{ v.venueCode }})
                </option>
              }
            </select>
          </div>

          <div class="col-12 col-sm-6 col-lg-3">
            <label class="visually-hidden" for="tt-speaker">Filter by Speaker</label>
            <select
              id="tt-speaker"
              class="sd-select sd-select-sm"
              [value]="selectedSpeakerId() ?? ''"
              (change)="onSpeakerChange($event)"
            >
              <option value="" [selected]="selectedSpeakerId() === null">All Speakers</option>
              @for (sp of speakers(); track sp.speakerId) {
                <option [value]="sp.speakerId" [selected]="selectedSpeakerId() === sp.speakerId">
                  {{ sp.speakerName }}
                </option>
              }
            </select>
          </div>

          <div class="col-12 col-sm-6 col-lg-3 d-flex gap-2">
            <label class="visually-hidden" for="tt-date">Filter by Date</label>
            <input
              id="tt-date"
              type="date"
              class="sd-input sd-select-sm tabular-nums"
              [value]="selectedDate()"
              (change)="onDateChange($event)"
            />
            @if (hasFilters()) {
              <button
                type="button"
                class="sd-btn sd-btn-ghost sd-btn-xs"
                (click)="resetFilters()"
                title="Clear filters"
              >
                Reset
              </button>
            }
          </div>
        </div>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="table" [count]="6" />
      } @else if (groupedByDate().length === 0) {
        <app-empty-state
          icon="calendar_view_day"
          [title]="hasFilters() ? 'No matching scheduled sessions' : 'No sessions scheduled yet'"
          [description]="
            hasFilters()
              ? 'No sessions match the selected event, venue, speaker, or date filter.'
              : 'Schedule your first session to populate the timetable.'
          "
          [ctaLabel]="hasFilters() ? 'Clear Filters' : 'Schedule Session'"
          [ctaIcon]="hasFilters() ? 'restart_alt' : 'add'"
          [ctaLink]="hasFilters() ? null : ['/sessions/new']"
          (ctaClick)="resetFilters()"
        />
      } @else if (viewMode() === 'grouped') {
        <!-- Grouped Table View: Date -> Venue -> Ascending Start Time -->
        <div class="d-flex flex-column gap-5">
          @for (day of groupedByDate(); track day.date) {
            <section class="sd-day-group">
              <div class="sd-day-header">
                <div class="d-flex align-items-baseline gap-3">
                  <h2 class="sd-section-title tabular-nums">{{ day.label }}</h2>
                  <span class="sd-eyebrow tabular-nums">
                    {{ day.totalSessions }} {{ day.totalSessions === 1 ? 'session' : 'sessions' }}
                  </span>
                </div>
              </div>

              <div class="d-flex flex-column gap-4 mt-3">
                @for (vg of day.venues; track vg.venueId) {
                  <div class="sd-venue-group">
                    <div class="sd-venue-subheader">
                      <span class="material-symbols-outlined sd-icon-sm sd-muted" aria-hidden="true">
                        apartment
                      </span>
                      <a [routerLink]="['/venues', vg.venueId]" class="fw-semibold text-decoration-none">
                        {{ vg.venueName }}
                      </a>
                      <span class="small sd-muted tabular-nums">
                        · {{ vg.sessions.length }} {{ vg.sessions.length === 1 ? 'slot' : 'slots' }}
                      </span>
                    </div>

                    <div class="sd-table-wrap">
                      <table class="sd-table">
                        <thead>
                          <tr>
                            <th style="width: 150px;">Time</th>
                            <th>Session</th>
                            <th>Event</th>
                            <th>Speaker</th>
                            <th class="text-end" style="width: 100px;">Capacity</th>
                            <th class="text-end" style="width: 170px;">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (s of vg.sessions; track s.sessionId) {
                            <tr>
                              <td class="tabular-nums fw-semibold text-nowrap">
                                {{ formatTimeSlot(s.startDateTime, s.endDateTime) }}
                              </td>
                              <td>
                                <button
                                  type="button"
                                  class="sd-link-btn fw-semibold"
                                  (click)="inspectSession(s)"
                                >
                                  {{ s.sessionTitle }}
                                </button>
                                <app-add-to-calendar [session]="s" [status]="eventStatuses().get(s.eventId)" [address]="venueAddresses().get(s.venueId)" />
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
                              <td class="text-end tabular-nums fw-medium">{{ s.sessionCapacity }}</td>
                              <td class="text-end text-nowrap">
                                <div class="d-inline-flex gap-1">
                                  <button
                                    type="button"
                                    class="sd-btn sd-btn-ghost sd-btn-xs"
                                    (click)="inspectSession(s)"
                                  >
                                    Inspect
                                  </button>
                                  <a
                                    [routerLink]="['/sessions', s.sessionId, 'edit']"
                                    class="sd-btn sd-btn-secondary sd-btn-xs"
                                  >
                                    Edit
                                  </a>
                                  <button
                                    type="button"
                                    class="sd-btn sd-btn-danger-outline sd-btn-xs"
                                    (click)="pendingDelete.set(s)"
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
                  </div>
                }
              </div>
            </section>
          }
        </div>
      } @else {
        <!-- Horizontal Scroll-Snap Day Columns -->
        <div class="sd-snap-strip sd-snap-strip--columns" aria-label="Timetable day columns">
          @for (day of groupedByDate(); track day.date) {
            <div class="sd-day-col sd-stone sd-snap-item">
              <div class="sd-day-col__head">
                <div class="sd-eyebrow tabular-nums">{{ day.totalSessions }} sessions</div>
                <h2 class="sd-section-title tabular-nums mt-1">{{ day.label }}</h2>
              </div>

              <div class="d-flex flex-column gap-3 mt-3">
                @for (vg of day.venues; track vg.venueId) {
                  <div>
                    <div class="small fw-semibold sd-muted mb-2">{{ vg.venueName }}</div>
                    <div class="d-flex flex-column gap-2">
                      @for (s of vg.sessions; track s.sessionId) {
                        <button
                          type="button"
                          class="sd-slot-card text-start"
                          (click)="inspectSession(s)"
                        >
                          <div class="d-flex justify-content-between align-items-center small tabular-nums">
                            <span class="fw-semibold">{{ formatTimeSlot(s.startDateTime, s.endDateTime) }}</span>
                            <span class="sd-muted">{{ s.sessionCapacity }} seats</span>
                          </div>
                          <div class="fw-semibold mt-1">{{ s.sessionTitle }}</div>
                          <div class="small sd-muted mt-1">
                            {{ s.speakerName }} · {{ s.eventName }}
                          </div>
                        </button>
                        <app-add-to-calendar [session]="s" [status]="eventStatuses().get(s.eventId)" [address]="venueAddresses().get(s.venueId)" />
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- Glassmorphic Quick-Inspect Session Drawer -->
      <app-slide-over-drawer
        [open]="inspectedSession() !== null"
        eyebrow="Session Details"
        [title]="inspectedSession()?.sessionTitle ?? ''"
        (closed)="inspectedSession.set(null)"
      >
        @if (inspectedSession(); as s) {
          <div class="d-flex flex-column gap-4">
            <div class="sd-stone-sm p-3">
              <div class="sd-eyebrow mb-1">Time Slot</div>
              <div class="fw-semibold tabular-nums">
                {{ formatDisplayDate(extractLocalDate(s.startDateTime)) }}
              </div>
              <div class="small sd-muted tabular-nums">
                {{ formatTimeSlot(s.startDateTime, s.endDateTime) }}
              </div>
            </div>

            <dl class="row g-3 mb-0 small">
              <dt class="col-4 sd-muted">Event</dt>
              <dd class="col-8 mb-0">
                <a [routerLink]="['/events', s.eventId]" class="fw-semibold text-decoration-none">
                  {{ s.eventName }}
                </a>
              </dd>

              <dt class="col-4 sd-muted">Venue</dt>
              <dd class="col-8 mb-0">
                <a [routerLink]="['/venues', s.venueId]" class="fw-semibold text-decoration-none">
                  {{ s.venueName }}
                </a>
              </dd>

              <dt class="col-4 sd-muted">Speaker</dt>
              <dd class="col-8 mb-0">
                <a [routerLink]="['/speakers', s.speakerId]" class="fw-semibold text-decoration-none">
                  {{ s.speakerName }}
                </a>
              </dd>

              <dt class="col-4 sd-muted">Session Capacity</dt>
              <dd class="col-8 mb-0 tabular-nums fw-semibold">{{ s.sessionCapacity }} seats</dd>
            </dl>

            <div class="d-flex gap-2 pt-3 border-top">
              <a
                [routerLink]="['/sessions', s.sessionId, 'edit']"
                class="sd-btn sd-btn-primary flex-grow-1"
              >
                Edit Session
              </a>
              <button
                type="button"
                class="sd-btn sd-btn-danger-outline"
                (click)="pendingDelete.set(s)"
              >
                Delete
              </button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <app-confirm-dialog
        [open]="pendingDelete() !== null"
        [title]="'Delete session ' + (pendingDelete()?.sessionTitle ?? '') + '?'"
        message="This permanently removes the session and frees its venue and speaker time slot."
        confirmLabel="Delete Session"
        [busy]="deleting()"
        (confirmed)="confirmDelete()"
        (cancelled)="pendingDelete.set(null)"
      />
    </section>
  `,
  styles: [
    `
      .sd-view-toggle {
        display: inline-flex;
        padding: 3px;
        background: var(--sd-surface);
        border-radius: 10px;
        gap: 2px;
      }

      .sd-view-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        border: none;
        background: transparent;
        color: var(--sd-ink-muted);
        padding: 0.36rem 0.7rem;
        border-radius: 8px;
        font-size: 0.8125rem;
        font-weight: 500;
        cursor: pointer;
      }

      .sd-view-btn--active {
        background: #ffffff;
        color: var(--sd-ink);
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
      }

      .sd-tt-filter {
        position: sticky;
        top: calc(var(--sd-nav-height-scrolled) + 10px);
        z-index: 1010;
        border-radius: 14px;
        padding: 0.7rem 0.85rem;
      }

      .sd-select-sm {
        padding: 0.45rem 0.75rem;
        font-size: 0.84rem;
      }

      .sd-day-header {
        padding-bottom: 0.65rem;
        border-bottom: 1px solid var(--sd-border);
      }

      .sd-venue-subheader {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        margin-bottom: 0.55rem;
        font-size: 0.875rem;
      }

      .sd-link-btn {
        border: none;
        background: transparent;
        padding: 0;
        color: var(--sd-ink);
        text-align: left;
        cursor: pointer;
      }

      .sd-link-btn:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      .sd-day-col {
        padding: 1.15rem;
        min-height: 280px;
      }

      .sd-day-col__head {
        padding-bottom: 0.75rem;
        border-bottom: 1px solid var(--sd-border);
      }

      .sd-slot-card {
        width: 100%;
        background: #ffffff;
        border: 1px solid var(--sd-border);
        border-radius: 12px;
        padding: 0.85rem;
        cursor: pointer;
        transition:
          border-color 150ms var(--sd-ease),
          transform 140ms var(--sd-ease);
      }

      .sd-slot-card:hover {
        border-color: var(--sd-ink);
      }

      .sd-slot-card:active {
        transform: scale(0.985);
      }
    `,
  ],
})
export class SessionTimetableComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);
  private readonly eventService = inject(EventService);
  private readonly venueService = inject(VenueService);
  private readonly speakerService = inject(SpeakerService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);

  readonly sessions = signal<SessionResponse[]>([]);
  readonly events = signal<EventResponse[]>([]);
  readonly venues = signal<VenueResponse[]>([]);
  readonly speakers = signal<SpeakerResponse[]>([]);

  readonly eventStatuses = computed(() => new Map(this.events().map(e => [e.eventId, e.eventStatus])));
  readonly venueAddresses = computed(() => new Map(this.venues().map(v => [v.venueId, v.address])));

  readonly selectedEventId = signal<number | null>(null);
  readonly selectedVenueId = signal<number | null>(null);
  readonly selectedSpeakerId = signal<number | null>(null);
  readonly selectedDate = signal('');

  readonly viewMode = signal<'grouped' | 'columns'>('grouped');
  readonly inspectedSession = signal<SessionResponse | null>(null);
  readonly pendingDelete = signal<SessionResponse | null>(null);
  readonly deleting = signal(false);

  readonly formatDisplayDate = formatDisplayDate;
  readonly formatTimeSlot = formatTimeSlot;
  readonly extractLocalDate = extractLocalDate;

  readonly groupedByDate = computed<DateGroup[]>(() => {
    const sorted = [...this.sessions()].sort((a, b) =>
      a.startDateTime.localeCompare(b.startDateTime),
    );
    const dateMap = new Map<string, Map<number, VenueGroup>>();

    for (const s of sorted) {
      const dateKey = extractLocalDate(s.startDateTime);
      let venueMap = dateMap.get(dateKey);
      if (!venueMap) {
        venueMap = new Map<number, VenueGroup>();
        dateMap.set(dateKey, venueMap);
      }
      let vg = venueMap.get(s.venueId);
      if (!vg) {
        vg = { venueId: s.venueId, venueName: s.venueName, sessions: [] };
        venueMap.set(s.venueId, vg);
      }
      vg.sessions.push(s);
    }

    return Array.from(dateMap.entries())
      .sort(([d1], [d2]) => d1.localeCompare(d2))
      .map(([date, venueMap]) => {
        const venues = Array.from(venueMap.values()).sort((a, b) =>
          a.venueName.localeCompare(b.venueName),
        );
        const totalSessions = venues.reduce((sum, v) => sum + v.sessions.length, 0);
        return {
          date,
          label: formatDisplayDayHeader(date),
          totalSessions,
          venues,
        };
      });
  });

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.selectedEventId.set(this.parseOptionalId(q.get('eventId')));
    this.selectedVenueId.set(this.parseOptionalId(q.get('venueId')));
    this.selectedSpeakerId.set(this.parseOptionalId(q.get('speakerId')));
    this.selectedDate.set(q.get('date') ?? '');

    forkJoin({
      events: this.eventService.getAll().pipe(catchError(() => of([]))),
      venues: this.venueService.getAll().pipe(catchError(() => of([]))),
      speakers: this.speakerService.getAll().pipe(catchError(() => of([]))),
    }).subscribe(({ events, venues, speakers }) => {
      this.events.set(events);
      this.venues.set(venues);
      this.speakers.set(speakers);
    });

    this.loadSessions();
  }

  setView(mode: 'grouped' | 'columns'): void {
    this.haptic.tick();
    this.viewMode.set(mode);
  }

  onEventChange(event: Event): void {
    this.selectedEventId.set(this.parseOptionalId((event.target as HTMLSelectElement).value));
    this.syncQueryAndLoad();
  }

  onVenueChange(event: Event): void {
    this.selectedVenueId.set(this.parseOptionalId((event.target as HTMLSelectElement).value));
    this.syncQueryAndLoad();
  }

  onSpeakerChange(event: Event): void {
    this.selectedSpeakerId.set(this.parseOptionalId((event.target as HTMLSelectElement).value));
    this.syncQueryAndLoad();
  }

  onDateChange(event: Event): void {
    this.selectedDate.set((event.target as HTMLInputElement).value);
    this.syncQueryAndLoad();
  }

  hasFilters(): boolean {
    return Boolean(
      this.selectedEventId() ||
        this.selectedVenueId() ||
        this.selectedSpeakerId() ||
        this.selectedDate(),
    );
  }

  resetFilters(): void {
    this.haptic.tick();
    this.selectedEventId.set(null);
    this.selectedVenueId.set(null);
    this.selectedSpeakerId.set(null);
    this.selectedDate.set('');
    this.syncQueryAndLoad();
  }

  inspectSession(session: SessionResponse): void {
    this.haptic.impact();
    this.inspectedSession.set(session);
  }

  loadSessions(): void {
    this.loading.set(true);
    this.error.set(null);
    this.sessionService
      .getAll({
        eventId: this.selectedEventId(),
        venueId: this.selectedVenueId(),
        speakerId: this.selectedSpeakerId(),
        date: this.selectedDate() || null,
      })
      .subscribe({
        next: (list) => {
          this.sessions.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err, 'Failed to load timetable sessions.'));
          this.loading.set(false);
        },
      });
  }

  confirmDelete(): void {
    const target = this.pendingDelete();
    if (!target) return;
    this.deleting.set(true);
    this.error.set(null);

    this.sessionService.delete(target.sessionId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        if (this.inspectedSession()?.sessionId === target.sessionId) {
          this.inspectedSession.set(null);
        }
        this.toast.success('Session deleted', `${target.sessionTitle} was removed.`);
        this.loadSessions();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to delete session.');
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.error.set(parsed);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
      },
    });
  }

  private syncQueryAndLoad(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        eventId: this.selectedEventId() ?? null,
        venueId: this.selectedVenueId() ?? null,
        speakerId: this.selectedSpeakerId() ?? null,
        date: this.selectedDate() || null,
      },
      replaceUrl: true,
    });
    this.loadSessions();
  }

  private parseOptionalId(val: string | null): number | null {
    if (!val) return null;
    const n = Number(val);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
}
