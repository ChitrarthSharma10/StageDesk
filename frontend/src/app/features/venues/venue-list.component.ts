import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ParsedApiError, VenueResponse } from '../../core/models/api.models';
import { HapticService } from '../../core/services/haptic.service';
import { ToastService } from '../../core/services/toast.service';
import { VenueService } from '../../core/services/venue.service';
import { parseApiError } from '../../core/utils/api-error.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { FilterBarComponent } from '../../shared/components/filter-bar.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { SlideOverDrawerComponent } from '../../shared/components/slide-over-drawer.component';

@Component({
  selector: 'app-venue-list',
  standalone: true,
  imports: [
    RouterLink,
    FilterBarComponent,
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
          <div class="sd-eyebrow mb-2">
            <a routerLink="/directory" class="text-decoration-none sd-muted">Directory</a> / Venues
          </div>
          <h1 class="sd-page-title">Venues</h1>
          <p class="sd-page-subtitle">
            All physical rooms, halls, and labs available for event session scheduling.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/speakers" class="sd-btn sd-btn-secondary">Speakers</a>
          <a routerLink="/venues/new" class="sd-btn sd-btn-primary">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
            <span>Add Venue</span>
          </a>
        </div>
      </div>

      <app-filter-bar
        [searchValue]="search()"
        searchPlaceholder="Search by venue name or code…"
        [showFiltersButton]="true"
        [activeFilterCount]="activeFilterCount()"
        (searchChange)="onSearch($event)"
        (filtersClick)="drawerOpen.set(true)"
      >
        <select
          class="sd-select sd-select-inline"
          aria-label="Sort venues"
          [value]="sortBy()"
          (change)="sortBy.set($any($event.target).value)"
        >
          <option value="name">Sort: Name</option>
          <option value="capacityDesc">Sort: Capacity (High–Low)</option>
          <option value="capacityAsc">Sort: Capacity (Low–High)</option>
          <option value="city">Sort: City</option>
        </select>
      </app-filter-bar>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="table" [count]="5" />
      } @else if (filteredVenues().length === 0) {
        <app-empty-state
          icon="apartment"
          [title]="hasFilters() ? 'No matching venues' : 'No venues yet'"
          [description]="
            hasFilters()
              ? 'No venues match the current search or filter criteria.'
              : 'Add your first venue to start scheduling event sessions.'
          "
          [ctaLabel]="hasFilters() ? 'Reset Filters' : 'Add your first venue'"
          [ctaIcon]="hasFilters() ? 'restart_alt' : 'add'"
          [ctaLink]="hasFilters() ? null : ['/venues/new']"
          (ctaClick)="resetFilters()"
        />
      } @else {
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Venue</th>
                <th>Location</th>
                <th class="text-end">Capacity</th>
                <th>Facilities</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (v of filteredVenues(); track v.venueId) {
                <tr>
                  <td><span class="sd-code-inline">{{ v.venueCode }}</span></td>
                  <td>
                    <a [routerLink]="['/venues', v.venueId]" class="fw-semibold text-decoration-none">
                      {{ v.venueName }}
                    </a>
                  </td>
                  <td>
                    <div>{{ v.city }}</div>
                    <div class="small sd-muted">{{ v.address }}</div>
                  </td>
                  <td class="text-end tabular-nums fw-semibold">{{ v.capacity }}</td>
                  <td class="sd-muted small" style="max-width: 260px;">
                    {{ v.facilities || '—' }}
                  </td>
                  <td class="text-end text-nowrap">
                    <div class="d-inline-flex gap-1">
                      <a [routerLink]="['/venues', v.venueId]" class="sd-btn sd-btn-ghost sd-btn-xs">View</a>
                      <a [routerLink]="['/venues', v.venueId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">Edit</a>
                      <button
                        type="button"
                        class="sd-btn sd-btn-danger-outline sd-btn-xs"
                        (click)="pendingDelete.set(v)"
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

      <app-slide-over-drawer
        [open]="drawerOpen()"
        eyebrow="Venue Filters"
        title="Filter Venues"
        (closed)="drawerOpen.set(false)"
      >
        <div class="d-flex flex-column gap-3">
          <div>
            <label class="sd-form-label" for="vl-city">City</label>
            <select
              id="vl-city"
              class="sd-select"
              [value]="cityFilter()"
              (change)="cityFilter.set($any($event.target).value)"
            >
              <option value="">All cities</option>
              @for (city of cities(); track city) {
                <option [value]="city">{{ city }}</option>
              }
            </select>
          </div>
          <div>
            <label class="sd-form-label" for="vl-cap">Minimum Capacity</label>
            <input
              id="vl-cap"
              type="number"
              min="1"
              class="sd-input tabular-nums"
              placeholder="e.g. 25"
              [value]="minCapacity() ?? ''"
              (input)="onMinCapacity($event)"
            />
          </div>
          <div class="d-flex gap-2 pt-2">
            <button type="button" class="sd-btn sd-btn-secondary flex-grow-1" (click)="resetFilters()">
              Reset
            </button>
            <button type="button" class="sd-btn sd-btn-primary flex-grow-1" (click)="drawerOpen.set(false)">
              Apply
            </button>
          </div>
        </div>
      </app-slide-over-drawer>

      <app-confirm-dialog
        [open]="pendingDelete() !== null"
        [title]="'Delete ' + (pendingDelete()?.venueName ?? 'venue') + '?'"
        message="This permanently removes the venue record. Venues assigned to existing sessions will be blocked by the server."
        confirmLabel="Delete Venue"
        [busy]="deleting()"
        (confirmed)="confirmDelete()"
        (cancelled)="pendingDelete.set(null)"
      />
    </section>
  `,
  styles: [
    `
      .sd-select-inline {
        width: auto;
        padding: 0.4rem 0.75rem;
        font-size: 0.8125rem;
      }

      .sd-code-inline {
        font-size: 0.76rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        padding: 0.2rem 0.5rem;
        border-radius: 6px;
        background: var(--sd-surface);
        color: var(--sd-ink-secondary);
      }
    `,
  ],
})
export class VenueListComponent implements OnInit {
  private readonly venueService = inject(VenueService);
  private readonly toast = inject(ToastService);
  readonly haptic = inject(HapticService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly venues = signal<VenueResponse[]>([]);

  readonly search = signal('');
  readonly cityFilter = signal('');
  readonly minCapacity = signal<number | null>(null);
  readonly sortBy = signal<'name' | 'capacityDesc' | 'capacityAsc' | 'city'>('name');
  readonly drawerOpen = signal(false);

  readonly pendingDelete = signal<VenueResponse | null>(null);
  readonly deleting = signal(false);

  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly cities = computed(() =>
    Array.from(new Set(this.venues().map((v) => v.city).filter(Boolean))).sort(),
  );

  readonly activeFilterCount = computed(
    () => (this.cityFilter() ? 1 : 0) + (this.minCapacity() !== null ? 1 : 0),
  );

  readonly filteredVenues = computed(() => {
    const city = this.cityFilter().toLowerCase();
    const minCap = this.minCapacity();
    const list = this.venues().filter((v) => {
      if (city && v.city.toLowerCase() !== city) return false;
      if (minCap !== null && v.capacity < minCap) return false;
      return true;
    });

    const sort = this.sortBy();
    return [...list].sort((a, b) => {
      if (sort === 'capacityDesc') return b.capacity - a.capacity;
      if (sort === 'capacityAsc') return a.capacity - b.capacity;
      if (sort === 'city') return a.city.localeCompare(b.city);
      return a.venueName.localeCompare(b.venueName);
    });
  });

  ngOnInit(): void {
    this.loadVenues();
  }

  loadVenues(): void {
    this.loading.set(true);
    this.error.set(null);
    this.venueService.getAll(this.search()).subscribe({
      next: (list) => {
        this.venues.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load venues.'));
        this.loading.set(false);
      },
    });
  }

  onSearch(val: string): void {
    this.search.set(val);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.loadVenues(), 220);
  }

  onMinCapacity(event: Event): void {
    const raw = (event.target as HTMLInputElement).value.trim();
    const n = Number(raw);
    this.minCapacity.set(raw && Number.isFinite(n) && n > 0 ? Math.floor(n) : null);
  }

  hasFilters(): boolean {
    return Boolean(this.search().trim() || this.cityFilter() || this.minCapacity() !== null);
  }

  resetFilters(): void {
    this.search.set('');
    this.cityFilter.set('');
    this.minCapacity.set(null);
    this.drawerOpen.set(false);
    this.loadVenues();
  }

  confirmDelete(): void {
    const v = this.pendingDelete();
    if (!v) return;
    this.deleting.set(true);
    this.error.set(null);

    this.venueService.delete(v.venueId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.toast.success('Venue deleted', `${v.venueName} was removed.`);
        this.loadVenues();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to delete venue.');
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.error.set(parsed);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
      },
    });
  }
}
