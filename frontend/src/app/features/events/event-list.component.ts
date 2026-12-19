import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  EVENT_STATUSES,
  EventResponse,
  EventStatus,
  ParsedApiError,
} from '../../core/models/api.models';
import { EventService } from '../../core/services/event.service';
import { HapticService } from '../../core/services/haptic.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/utils/api-error.util';
import { formatDateRange } from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import {
  FilterBarComponent,
  FilterChipOption,
} from '../../shared/components/filter-bar.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-event-list',
  standalone: true,
  imports: [
    RouterLink,
    FilterBarComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ApiErrorBannerComponent,
  ],
  template: `
    <section class="sd-container sd-page">
      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">Programming</div>
          <h1 class="sd-page-title">Events</h1>
          <p class="sd-page-subtitle">
            Plan multi-day conferences, workshops, and showcases with live seat capacity tracking.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <div class="sd-view-toggle" role="group" aria-label="Layout view">
            <button
              type="button"
              class="sd-view-btn"
              [class.sd-view-btn--active]="viewMode() === 'cards'"
              (click)="setView('cards')"
              aria-label="Card grid view"
            >
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">grid_view</span>
            </button>
            <button
              type="button"
              class="sd-view-btn"
              [class.sd-view-btn--active]="viewMode() === 'table'"
              (click)="setView('table')"
              aria-label="Table view"
            >
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">table_rows</span>
            </button>
          </div>
          <a routerLink="/events/new" class="sd-btn sd-btn-primary">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
            <span>Create Event</span>
          </a>
        </div>
      </div>

      <app-filter-bar
        [searchValue]="search()"
        searchPlaceholder="Search events by name or code…"
        [chips]="statusChips"
        [activeChip]="statusFilter()"
        (searchChange)="onSearch($event)"
        (chipChange)="onStatusChange($event)"
      >
        <select
          class="sd-select sd-select-inline"
          aria-label="Sort events"
          [value]="sortBy()"
          (change)="sortBy.set($any($event.target).value)"
        >
          <option value="dateAsc">Sort: Start Date ↑</option>
          <option value="dateDesc">Sort: Start Date ↓</option>
          <option value="name">Sort: Name</option>
          <option value="occupancy">Sort: Occupancy</option>
        </select>
      </app-filter-bar>

      <app-api-error-banner
        [error]="error()"
        [actionLabel]="conflictEventToCancel() ? 'Cancel Event Instead' : ''"
        (actionClick)="triggerCancelFromConflict()"
        (dismiss)="clearError()"
      />

      @if (loading()) {
        <app-skeleton-loader [variant]="viewMode() === 'cards' ? 'cards' : 'table'" [count]="6" />
      } @else if (sortedEvents().length === 0) {
        <app-empty-state
          icon="event"
          [title]="hasFilters() ? 'No matching events' : 'No events yet'"
          [description]="
            hasFilters()
              ? 'Adjust your search query or status filter to view other events.'
              : 'Create your first event to start scheduling sessions and accepting attendee registrations.'
          "
          [ctaLabel]="hasFilters() ? 'Clear Filters' : 'Create your first event'"
          [ctaIcon]="hasFilters() ? 'restart_alt' : 'add'"
          [ctaLink]="hasFilters() ? null : ['/events/new']"
          (ctaClick)="resetFilters()"
        />
      } @else if (viewMode() === 'cards') {
        <div class="sd-card-grid">
          @for (ev of sortedEvents(); track ev.eventId) {
            <article class="sd-editorial-card">
              <div class="sd-editorial-frame">
                <div class="d-flex align-items-center justify-content-between gap-2">
                  <span class="sd-code-pill">{{ ev.eventCode }}</span>
                  <app-status-badge [status]="ev.eventStatus" />
                </div>

                <div class="sd-monogram">{{ ev.eventCode }}</div>

                <div>
                  <div class="d-flex justify-content-between small mb-1 tabular-nums">
                    <span class="sd-muted">Active Seats</span>
                    <span class="fw-semibold">{{ ev.registeredCount }} / {{ ev.eventCapacity }}</span>
                  </div>
                  <div class="sd-meter-track">
                    <div
                      class="sd-meter-fill"
                      [class.sd-meter-fill--full]="ev.availableSeats <= 0"
                      [class.sd-meter-fill--warn]="ev.availableSeats > 0 && occupancyPct(ev) >= 80"
                      [style.width.%]="occupancyPct(ev)"
                    ></div>
                  </div>
                </div>

                <div class="sd-card-actions-overlay sd-glass">
                  <a [routerLink]="['/events', ev.eventId]" class="sd-btn sd-btn-primary sd-btn-xs flex-grow-1">
                    View
                  </a>
                  <a [routerLink]="['/events', ev.eventId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">
                    Edit
                  </a>
                  @if (ev.eventStatus === 'PUBLISHED' && ev.availableSeats > 0) {
                    <a
                      [routerLink]="['/registrations/new']"
                      [queryParams]="{ eventId: ev.eventId }"
                      class="sd-btn sd-btn-secondary sd-btn-xs"
                    >
                      Register
                    </a>
                  }
                  <button
                    type="button"
                    class="sd-btn sd-btn-danger-outline sd-btn-xs"
                    (click)="requestDelete(ev)"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div class="sd-editorial-meta">
                <span class="sd-eyebrow">{{ ev.eventType }}</span>
                <a [routerLink]="['/events', ev.eventId]" class="sd-card-title">
                  {{ ev.eventName }}
                </a>
                <div class="d-flex justify-content-between align-items-center small sd-muted tabular-nums">
                  <span>{{ formatDateRange(ev.startDate, ev.endDate) }}</span>
                  <span>
                    @if (ev.availableSeats <= 0) {
                      <strong style="color: var(--sd-rose-ink)">Full</strong>
                    } @else {
                      {{ ev.availableSeats }} available
                    }
                  </span>
                </div>
              </div>
            </article>
          }
        </div>
      } @else {
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Event</th>
                <th>Dates</th>
                <th>Status</th>
                <th>Capacity</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (ev of sortedEvents(); track ev.eventId) {
                <tr>
                  <td><span class="sd-code-inline">{{ ev.eventCode }}</span></td>
                  <td>
                    <a [routerLink]="['/events', ev.eventId]" class="fw-semibold text-decoration-none">
                      {{ ev.eventName }}
                    </a>
                    <div class="small sd-muted">{{ ev.eventType }}</div>
                  </td>
                  <td class="tabular-nums text-nowrap">{{ formatDateRange(ev.startDate, ev.endDate) }}</td>
                  <td><app-status-badge [status]="ev.eventStatus" /></td>
                  <td class="tabular-nums" style="min-width: 150px;">
                    <div class="d-flex justify-content-between small mb-1">
                      <span class="fw-medium">{{ ev.registeredCount }} / {{ ev.eventCapacity }}</span>
                      <span class="sd-muted">{{ ev.availableSeats }} left</span>
                    </div>
                    <div class="sd-meter-track">
                      <div
                        class="sd-meter-fill"
                        [class.sd-meter-fill--full]="ev.availableSeats <= 0"
                        [class.sd-meter-fill--warn]="ev.availableSeats > 0 && occupancyPct(ev) >= 80"
                        [style.width.%]="occupancyPct(ev)"
                      ></div>
                    </div>
                  </td>
                  <td class="text-end text-nowrap">
                    <div class="d-inline-flex gap-1">
                      <a [routerLink]="['/events', ev.eventId]" class="sd-btn sd-btn-ghost sd-btn-xs">View</a>
                      <a [routerLink]="['/events', ev.eventId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">Edit</a>
                      @if (ev.eventStatus !== 'CANCELLED') {
                        <button
                          type="button"
                          class="sd-btn sd-btn-ghost sd-btn-xs"
                          (click)="requestCancel(ev)"
                        >
                          Cancel
                        </button>
                      }
                      <button
                        type="button"
                        class="sd-btn sd-btn-danger-outline sd-btn-xs"
                        (click)="requestDelete(ev)"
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

      <app-confirm-dialog
        [open]="pendingAction() !== null"
        [title]="pendingAction()?.title ?? ''"
        [message]="pendingAction()?.message ?? ''"
        [confirmLabel]="pendingAction()?.confirmLabel ?? 'Confirm'"
        [busy]="mutating()"
        (confirmed)="executePendingAction()"
        (cancelled)="pendingAction.set(null)"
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
        border: none;
        background: transparent;
        color: var(--sd-ink-muted);
        padding: 0.35rem 0.55rem;
        border-radius: 8px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
      }

      .sd-view-btn--active {
        background: #ffffff;
        color: var(--sd-ink);
        box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
      }

      .sd-select-inline {
        width: auto;
        padding: 0.4rem 0.75rem;
        font-size: 0.8125rem;
      }

      .sd-code-pill,
      .sd-code-inline {
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: var(--sd-ink-secondary);
        background: rgba(255, 255, 255, 0.88);
        border: 1px solid var(--sd-border);
        padding: 0.18rem 0.52rem;
        border-radius: 6px;
      }

      .sd-code-inline {
        background: var(--sd-surface);
        border: none;
      }

      .sd-card-title {
        font-family: var(--sd-font-display);
        font-size: 1.08rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--sd-ink);
        text-decoration: none;
      }

      .sd-card-title:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    `,
  ],
})
export class EventListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly events = signal<EventResponse[]>([]);

  readonly search = signal('');
  readonly statusFilter = signal<EventStatus | ''>('');
  readonly sortBy = signal<'dateAsc' | 'dateDesc' | 'name' | 'occupancy'>('dateAsc');
  readonly viewMode = signal<'cards' | 'table'>('cards');

  readonly conflictEventToCancel = signal<EventResponse | null>(null);
  readonly mutating = signal(false);
  readonly pendingAction = signal<{
    kind: 'delete' | 'cancel';
    event: EventResponse;
    title: string;
    message: string;
    confirmLabel: string;
  } | null>(null);

  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly statusChips: readonly FilterChipOption[] = [
    { value: '', label: 'All' },
    ...EVENT_STATUSES.map((s) => ({
      value: s,
      label: s.charAt(0) + s.slice(1).toLowerCase(),
    })),
  ];

  readonly formatDateRange = formatDateRange;

  readonly sortedEvents = computed(() => {
    const sort = this.sortBy();
    return [...this.events()].sort((a, b) => {
      if (sort === 'dateDesc') return b.startDate.localeCompare(a.startDate);
      if (sort === 'name') return a.eventName.localeCompare(b.eventName);
      if (sort === 'occupancy') return this.occupancyPct(b) - this.occupancyPct(a);
      return a.startDate.localeCompare(b.startDate) || a.eventId - b.eventId;
    });
  });

  ngOnInit(): void {
    const qStatus = this.route.snapshot.queryParamMap.get('status')?.toUpperCase() as
      | EventStatus
      | undefined;
    if (qStatus && EVENT_STATUSES.includes(qStatus)) {
      this.statusFilter.set(qStatus);
    }
    this.loadEvents();
  }

  setView(mode: 'cards' | 'table'): void {
    this.haptic.tick();
    this.viewMode.set(mode);
  }

  loadEvents(): void {
    this.loading.set(true);
    this.error.set(null);
    this.eventService
      .getAll({
        search: this.search(),
        status: this.statusFilter(),
      })
      .subscribe({
        next: (list) => {
          this.events.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err, 'Failed to load events.'));
          this.loading.set(false);
        },
      });
  }

  onSearch(val: string): void {
    this.search.set(val);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.loadEvents(), 220);
  }

  onStatusChange(status: string): void {
    const typed = (EVENT_STATUSES.includes(status as EventStatus) ? status : '') as
      | EventStatus
      | '';
    this.statusFilter.set(typed);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: typed || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    this.loadEvents();
  }

  hasFilters(): boolean {
    return Boolean(this.search().trim() || this.statusFilter());
  }

  resetFilters(): void {
    this.search.set('');
    this.onStatusChange('');
  }

  occupancyPct(ev: EventResponse): number {
    if (!ev.eventCapacity || ev.eventCapacity <= 0) return 0;
    return Math.min(100, Math.round((ev.registeredCount / ev.eventCapacity) * 100));
  }

  requestDelete(ev: EventResponse): void {
    this.pendingAction.set({
      kind: 'delete',
      event: ev,
      title: `Delete event "${ev.eventName}"?`,
      message:
        'Permanent deletion is only allowed when an event has no sessions or registrations. Otherwise cancel the event instead.',
      confirmLabel: 'Delete Event',
    });
  }

  requestCancel(ev: EventResponse): void {
    this.pendingAction.set({
      kind: 'cancel',
      event: ev,
      title: `Cancel event "${ev.eventName}"?`,
      message:
        'Sets event status to CANCELLED. New sessions and new registrations will be blocked, while existing history is preserved.',
      confirmLabel: 'Cancel Event',
    });
  }

  triggerCancelFromConflict(): void {
    const ev = this.conflictEventToCancel();
    if (ev) {
      this.requestCancel(ev);
    }
  }

  clearError(): void {
    this.error.set(null);
    this.conflictEventToCancel.set(null);
  }

  executePendingAction(): void {
    const action = this.pendingAction();
    if (!action) return;

    this.mutating.set(true);
    this.clearError();

    if (action.kind === 'cancel') {
      this.eventService.cancel(action.event).subscribe({
        next: (updated) => {
          this.mutating.set(false);
          this.pendingAction.set(null);
          this.toast.success('Event cancelled', `${updated.eventName} is now CANCELLED.`);
          this.loadEvents();
        },
        error: (err) => {
          const parsed = parseApiError(err, 'Failed to cancel event.');
          this.mutating.set(false);
          this.pendingAction.set(null);
          this.error.set(parsed);
          this.toast.error(parsed.message, parsed.guidance ?? undefined);
        },
      });
    } else {
      this.eventService.delete(action.event.eventId).subscribe({
        next: () => {
          this.mutating.set(false);
          this.pendingAction.set(null);
          this.toast.success('Event deleted', `${action.event.eventName} was removed.`);
          this.loadEvents();
        },
        error: (err) => {
          const parsed = parseApiError(err, 'Failed to delete event.');
          this.mutating.set(false);
          this.pendingAction.set(null);
          this.error.set(parsed);
          if (parsed.isConflict && action.event.eventStatus !== 'CANCELLED') {
            this.conflictEventToCancel.set(action.event);
          }
          this.toast.error(parsed.message, parsed.guidance ?? undefined);
        },
      });
    }
  }
}
