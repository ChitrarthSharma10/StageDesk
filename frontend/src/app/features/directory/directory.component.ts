import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ParsedApiError,
  SpeakerResponse,
  VenueResponse,
} from '../../core/models/api.models';
import { HapticService } from '../../core/services/haptic.service';
import { SpeakerService } from '../../core/services/speaker.service';
import { ToastService } from '../../core/services/toast.service';
import { VenueService } from '../../core/services/venue.service';
import { parseApiError } from '../../core/utils/api-error.util';
import { makeMonogram } from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { FilterBarComponent } from '../../shared/components/filter-bar.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { SlideOverDrawerComponent } from '../../shared/components/slide-over-drawer.component';

type DirectoryTab = 'venues' | 'speakers';

@Component({
  selector: 'app-directory',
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
          <div class="sd-eyebrow mb-2">Resources</div>
          <h1 class="sd-page-title">Venues & Speakers</h1>
          <p class="sd-page-subtitle">
            Manage physical spaces, room capacities, and keynote or workshop speakers across StageDesk.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          @if (activeTab() === 'venues') {
            <a routerLink="/venues" class="sd-btn sd-btn-secondary">Full Venue Table</a>
            <a routerLink="/venues/new" class="sd-btn sd-btn-primary">
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
              <span>Add Venue</span>
            </a>
          } @else {
            <a routerLink="/speakers" class="sd-btn sd-btn-secondary">Full Speaker Table</a>
            <a routerLink="/speakers/new" class="sd-btn sd-btn-primary">
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
              <span>Add Speaker</span>
            </a>
          }
        </div>
      </div>

      <!-- Segmented Tab Switcher -->
      <div class="sd-tab-bar mb-4" role="tablist" aria-label="Directory sections">
        <button
          type="button"
          role="tab"
          class="sd-tab-btn"
          [class.sd-tab-btn--active]="activeTab() === 'venues'"
          [attr.aria-selected]="activeTab() === 'venues'"
          (click)="switchTab('venues')"
        >
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">apartment</span>
          <span>Venues</span>
          @if (venuesLoaded()) {
            <span class="sd-tab-count tabular-nums">{{ venues().length }}</span>
          }
        </button>
        <button
          type="button"
          role="tab"
          class="sd-tab-btn"
          [class.sd-tab-btn--active]="activeTab() === 'speakers'"
          [attr.aria-selected]="activeTab() === 'speakers'"
          (click)="switchTab('speakers')"
        >
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">mic</span>
          <span>Speakers</span>
          @if (speakersLoaded()) {
            <span class="sd-tab-count tabular-nums">{{ speakers().length }}</span>
          }
        </button>
      </div>

      <app-filter-bar
        [searchValue]="activeTab() === 'venues' ? venueSearch() : speakerSearch()"
        [searchPlaceholder]="
          activeTab() === 'venues'
            ? 'Search venues by name or code…'
            : 'Search speakers by name or email…'
        "
        [showFiltersButton]="true"
        [activeFilterCount]="activeFilterCount()"
        (searchChange)="onSearchChange($event)"
        (filtersClick)="drawerOpen.set(true)"
      />

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (activeTab() === 'venues') {
        @if (venueLoading()) {
          <app-skeleton-loader variant="cards" [count]="6" />
        } @else if (filteredVenues().length === 0) {
          <app-empty-state
            icon="apartment"
            [title]="hasVenueFilter() ? 'No matching venues' : 'No venues yet'"
            [description]="
              hasVenueFilter()
                ? 'Try clearing your search query or adjusting city and capacity filters.'
                : 'Add your first venue to start scheduling event sessions.'
            "
            [ctaLabel]="hasVenueFilter() ? 'Reset Filters' : 'Add your first venue'"
            [ctaIcon]="hasVenueFilter() ? 'restart_alt' : 'add'"
            [ctaLink]="hasVenueFilter() ? null : ['/venues/new']"
            (ctaClick)="resetVenueFilters()"
          />
        } @else {
          <div class="sd-card-grid">
            @for (v of filteredVenues(); track v.venueId) {
              <article class="sd-editorial-card">
                <div class="sd-editorial-frame venue-art" [attr.data-palette]="v.venueId % 5">
                  <img class="sd-art" [src]="venueArt[(v.venueId - 1) % venueArt.length]" alt="" />
                  <div class="d-flex align-items-center justify-content-between">
                    <span class="sd-code-pill">{{ v.venueCode }}</span>
                    <span class="sd-cap-pill tabular-nums">{{ v.capacity }} seats</span>
                  </div>
                  <div class="sd-card-actions-overlay sd-glass">
                    <a [routerLink]="['/venues', v.venueId]" class="sd-btn sd-btn-primary sd-btn-xs flex-grow-1">
                      View
                    </a>
                    <a [routerLink]="['/venues', v.venueId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">
                      Edit
                    </a>
                    <button
                      type="button"
                      class="sd-btn sd-btn-danger-outline sd-btn-xs"
                      (click)="requestDeleteVenue(v)"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div class="sd-editorial-meta">
                  <span class="sd-eyebrow d-flex align-items-center gap-1">
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
                    </svg>{{ v.city }}
                  </span>
                  <a [routerLink]="['/venues', v.venueId]" class="sd-card-title">
                    {{ v.venueName }}
                  </a>
                  <span class="small sd-muted text-truncate">{{ v.address }}</span>
                  <div class="d-flex gap-1 flex-wrap mt-1">
                    @for (facility of facilityTags(v.facilities); track $index) {
                      <span class="sd-info-chip text-truncate">{{ facility }}</span>
                    }
                  </div>
                </div>
              </article>
            }
          </div>
        }
      } @else {
        @if (speakerLoading()) {
          <app-skeleton-loader variant="cards" [count]="6" />
        } @else if (filteredSpeakers().length === 0) {
          <app-empty-state
            icon="mic"
            [title]="hasSpeakerFilter() ? 'No matching speakers' : 'No speakers yet'"
            [description]="
              hasSpeakerFilter()
                ? 'Try clearing your search or expertise filter.'
                : 'Add your first speaker so they can be assigned to event sessions.'
            "
            [ctaLabel]="hasSpeakerFilter() ? 'Reset Filters' : 'Add your first speaker'"
            [ctaIcon]="hasSpeakerFilter() ? 'restart_alt' : 'add'"
            [ctaLink]="hasSpeakerFilter() ? null : ['/speakers/new']"
            (ctaClick)="resetSpeakerFilters()"
          />
        } @else {
          <div class="sd-card-grid">
            @for (sp of filteredSpeakers(); track sp.speakerId) {
              <article class="sd-editorial-card">
                <div class="sd-editorial-frame speaker-art" [attr.data-palette]="sp.speakerId % 5">
                  <div class="speaker-avatar" aria-hidden="true">{{ makeMonogram(sp.speakerName) }}</div>
                  <div class="sd-card-actions-overlay sd-glass">
                    <a [routerLink]="['/speakers', sp.speakerId]" class="sd-btn sd-btn-primary sd-btn-xs flex-grow-1">
                      View
                    </a>
                    <a [routerLink]="['/speakers', sp.speakerId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">
                      Edit
                    </a>
                    <button
                      type="button"
                      class="sd-btn sd-btn-danger-outline sd-btn-xs"
                      (click)="requestDeleteSpeaker(sp)"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div class="sd-editorial-meta align-items-center text-center">
                  <a [routerLink]="['/speakers', sp.speakerId]" class="sd-card-title">{{ sp.speakerName }}</a>
                  @if (sp.organisation) { <span class="small sd-muted">{{ sp.organisation }}</span> }
                  @if (sp.expertise) { <span class="sd-info-chip text-truncate">{{ sp.expertise }}</span> }
                  <a class="speaker-email small" [href]="'mailto:' + sp.email">{{ sp.email }}</a>
                  @if (sp.phone) { <span class="small sd-muted">{{ sp.phone }}</span> }
                </div>
              </article>
            }
          </div>
        }
      }

      <!-- Slide-Over Filter Drawer -->
      <app-slide-over-drawer
        [open]="drawerOpen()"
        [eyebrow]="activeTab() === 'venues' ? 'Venue Filters' : 'Speaker Filters'"
        [title]="activeTab() === 'venues' ? 'Refine Venues' : 'Refine Speakers'"
        (closed)="drawerOpen.set(false)"
      >
        @if (activeTab() === 'venues') {
          <div class="d-flex flex-column gap-3">
            <div>
              <label class="sd-form-label" for="dir-city">City</label>
              <select
                id="dir-city"
                class="sd-select"
                [value]="cityFilter()"
                (change)="cityFilter.set($any($event.target).value)"
              >
                <option value="">All cities</option>
                @for (city of availableCities(); track city) {
                  <option [value]="city">{{ city }}</option>
                }
              </select>
            </div>
            <div>
              <label class="sd-form-label" for="dir-mincap">Minimum Capacity</label>
              <input
                id="dir-mincap"
                type="number"
                min="1"
                class="sd-input tabular-nums"
                placeholder="e.g. 20"
                [value]="minCapacity() ?? ''"
                (input)="onMinCapacityInput($event)"
              />
            </div>
            <div class="d-flex gap-2 pt-2">
              <button type="button" class="sd-btn sd-btn-secondary flex-grow-1" (click)="resetVenueFilters()">
                Reset
              </button>
              <button type="button" class="sd-btn sd-btn-primary flex-grow-1" (click)="drawerOpen.set(false)">
                Apply
              </button>
            </div>
          </div>
        } @else {
          <div class="d-flex flex-column gap-3">
            <div>
              <label class="sd-form-label" for="dir-expertise">Expertise or Organisation contains</label>
              <input
                id="dir-expertise"
                type="text"
                class="sd-input"
                placeholder="e.g. Sensors, Circuit Works…"
                [value]="expertiseFilter()"
                (input)="expertiseFilter.set($any($event.target).value)"
              />
            </div>
            <div class="d-flex gap-2 pt-2">
              <button type="button" class="sd-btn sd-btn-secondary flex-grow-1" (click)="resetSpeakerFilters()">
                Reset
              </button>
              <button type="button" class="sd-btn sd-btn-primary flex-grow-1" (click)="drawerOpen.set(false)">
                Apply
              </button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <app-confirm-dialog
        [open]="pendingDelete() !== null"
        [title]="pendingDelete()?.title ?? ''"
        [message]="pendingDelete()?.message ?? ''"
        confirmLabel="Delete"
        [busy]="deleting()"
        (confirmed)="confirmDelete()"
        (cancelled)="pendingDelete.set(null)"
      />
    </section>
  `,
  styles: [
    `
      .sd-tab-bar {
        display: inline-flex;
        padding: 4px;
        background: var(--sd-surface);
        border-radius: 12px;
        gap: 4px;
      }

      .sd-tab-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.5rem 1rem;
        border-radius: 9px;
        border: none;
        background: transparent;
        color: var(--sd-ink-muted);
        font-weight: 600;
        font-size: 0.875rem;
        cursor: pointer;
        transition:
          background-color 160ms var(--sd-ease),
          color 160ms var(--sd-ease);
      }

      .sd-tab-btn--active {
        background: #ffffff;
        color: var(--sd-ink);
        box-shadow: 0 1px 3px rgba(24, 24, 27, 0.08);
      }

      .sd-tab-count {
        font-size: 0.75rem;
        padding: 0.1rem 0.45rem;
        border-radius: 9999px;
        background: var(--sd-surface);
        color: var(--sd-ink-secondary);
      }

      .venue-art { background: linear-gradient(#94d1d7,#ffedc6); }
      .venue-art .sd-art { object-fit:cover; object-position:center 62%; }
      [data-palette="2"] { --tone: 20deg; --portrait: #354680; }
      [data-palette="3"] { --tone: -15deg; --portrait: #93422f; }
      [data-palette="4"] { --tone: 164deg; --portrait: #774077; }
      [data-palette="0"] { --tone: 207deg; --portrait: #376646; }
      .venue-art::before { content:''; position:absolute; inset:0; background:inherit; z-index:-2; }
      .venue-art::before, .venue-art img { filter:hue-rotate(var(--tone,0deg)); }
      .speaker-art {
        --accent: var(--portrait,#075b65);
        align-items:center;
        justify-content:center;
        background: repeating-radial-gradient(ellipse at 0% 120%,transparent 0 8px,#ffffff30 9px 10px,transparent 11px 14px),
          linear-gradient(120deg,var(--accent), color-mix(in srgb,var(--accent),white 42%));
      }
      @media (hover: hover) and (min-width: 601px) {
        .sd-editorial-card:is(:hover,:focus-within) .speaker-avatar {
          transform:translateY(-1.25rem) scale(.78);
        }
      }
      .speaker-avatar {
        border-radius:50%; width:5.5rem; aspect-ratio:1; display:grid; place-items:center;
        color:var(--accent); background:white; font:700 2rem var(--sd-font-display);
        box-shadow:0 0 0 6px #ffffff45,0 0 0 14px #ffffff20,0 10px 24px #0002;
      }
      .speaker-email { color:var(--sd-brand); text-decoration:none; }
      .speaker-email:hover { text-decoration:underline; }
      .sd-info-chip {
        border-radius:999px; background:#e6f2f3; color:#145464;
        padding:.16rem .6rem; font-size:.76rem; font-weight:600; max-width:100%;
      }
    `,
  ],
})
export class DirectoryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly venueService = inject(VenueService);
  private readonly speakerService = inject(SpeakerService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly venueArt = ['art/venue.svg', 'art/hall.svg', 'art/loft.svg'];
  readonly activeTab = signal<DirectoryTab>('venues');
  readonly drawerOpen = signal(false);
  readonly error = signal<ParsedApiError | null>(null);

  readonly venues = signal<VenueResponse[]>([]);
  readonly venuesLoaded = signal(false);
  readonly venueLoading = signal(false);
  readonly venueSearch = signal('');
  readonly cityFilter = signal('');
  readonly minCapacity = signal<number | null>(null);

  readonly speakers = signal<SpeakerResponse[]>([]);
  readonly speakersLoaded = signal(false);
  readonly speakerLoading = signal(false);
  readonly speakerSearch = signal('');
  readonly expertiseFilter = signal('');

  readonly deleting = signal(false);
  readonly pendingDelete = signal<{
    kind: DirectoryTab;
    id: number;
    title: string;
    message: string;
  } | null>(null);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly makeMonogram = makeMonogram;

  readonly availableCities = computed(() =>
    Array.from(new Set(this.venues().map((v) => v.city).filter(Boolean))).sort(),
  );

  readonly filteredVenues = computed(() => {
    const city = this.cityFilter().toLowerCase();
    const minCap = this.minCapacity();
    return this.venues().filter((v) => {
      if (city && v.city.toLowerCase() !== city) {
        return false;
      }
      if (minCap !== null && v.capacity < minCap) {
        return false;
      }
      return true;
    });
  });

  readonly filteredSpeakers = computed(() => {
    const q = this.expertiseFilter().trim().toLowerCase();
    if (!q) {
      return this.speakers();
    }
    return this.speakers().filter(
      (s) =>
        (s.expertise ?? '').toLowerCase().includes(q) ||
        (s.organisation ?? '').toLowerCase().includes(q),
    );
  });

  readonly activeFilterCount = computed(() => {
    if (this.activeTab() === 'venues') {
      return (this.cityFilter() ? 1 : 0) + (this.minCapacity() !== null ? 1 : 0);
    }
    return this.expertiseFilter().trim() ? 1 : 0;
  });

  facilityTags(value: string | null): string[] {
    return value?.split(/[,;\n]/).map(tag => tag.trim()).filter(Boolean).slice(0, 3) ?? [];
  }

  ngOnInit(): void {
    const initialTab = this.route.snapshot.queryParamMap.get('tab');
    if (initialTab === 'speakers') {
      this.activeTab.set('speakers');
      this.loadSpeakers();
    } else {
      this.activeTab.set('venues');
      this.loadVenues();
    }
  }

  switchTab(tab: DirectoryTab): void {
    if (this.activeTab() === tab) {
      return;
    }
    this.haptic.tick();
    this.activeTab.set(tab);
    this.error.set(null);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    if (tab === 'venues') {
      this.loadVenues();
    } else {
      this.loadSpeakers();
    }
  }

  onSearchChange(value: string): void {
    if (this.activeTab() === 'venues') {
      this.venueSearch.set(value);
    } else {
      this.speakerSearch.set(value);
    }
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      if (this.activeTab() === 'venues') {
        this.loadVenues();
      } else {
        this.loadSpeakers();
      }
    }, 220);
  }

  onMinCapacityInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value.trim();
    const num = Number(raw);
    this.minCapacity.set(raw && Number.isFinite(num) && num > 0 ? Math.floor(num) : null);
  }

  hasVenueFilter(): boolean {
    return Boolean(this.venueSearch().trim() || this.cityFilter() || this.minCapacity() !== null);
  }

  hasSpeakerFilter(): boolean {
    return Boolean(this.speakerSearch().trim() || this.expertiseFilter().trim());
  }

  resetVenueFilters(): void {
    this.venueSearch.set('');
    this.cityFilter.set('');
    this.minCapacity.set(null);
    this.drawerOpen.set(false);
    this.loadVenues();
  }

  resetSpeakerFilters(): void {
    this.speakerSearch.set('');
    this.expertiseFilter.set('');
    this.drawerOpen.set(false);
    this.loadSpeakers();
  }

  loadVenues(): void {
    this.venueLoading.set(true);
    this.error.set(null);
    this.venueService.getAll(this.venueSearch()).subscribe({
      next: (list) => {
        this.venues.set(list);
        this.venuesLoaded.set(true);
        this.venueLoading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load venues.'));
        this.venueLoading.set(false);
      },
    });
  }

  loadSpeakers(): void {
    this.speakerLoading.set(true);
    this.error.set(null);
    this.speakerService.getAll(this.speakerSearch()).subscribe({
      next: (list) => {
        this.speakers.set(list);
        this.speakersLoaded.set(true);
        this.speakerLoading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load speakers.'));
        this.speakerLoading.set(false);
      },
    });
  }

  requestDeleteVenue(venue: VenueResponse): void {
    this.pendingDelete.set({
      kind: 'venues',
      id: venue.venueId,
      title: `Delete venue "${venue.venueName}"?`,
      message: `Code ${venue.venueCode} in ${venue.city}. Venues with linked sessions cannot be deleted.`,
    });
  }

  requestDeleteSpeaker(speaker: SpeakerResponse): void {
    this.pendingDelete.set({
      kind: 'speakers',
      id: speaker.speakerId,
      title: `Delete speaker "${speaker.speakerName}"?`,
      message: `${speaker.email}. Speakers with linked sessions cannot be deleted.`,
    });
  }

  confirmDelete(): void {
    const target = this.pendingDelete();
    if (!target) {
      return;
    }
    this.deleting.set(true);
    this.error.set(null);

    const req$ =
      target.kind === 'venues'
        ? this.venueService.delete(target.id)
        : this.speakerService.delete(target.id);

    req$.subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.toast.success(
          target.kind === 'venues' ? 'Venue deleted' : 'Speaker deleted',
        );
        if (target.kind === 'venues') {
          this.loadVenues();
        } else {
          this.loadSpeakers();
        }
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Unable to delete record.');
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.error.set(parsed);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
      },
    });
  }
}
