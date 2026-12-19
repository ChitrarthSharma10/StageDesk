import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ParsedApiError, SpeakerResponse } from '../../core/models/api.models';
import { SpeakerService } from '../../core/services/speaker.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/utils/api-error.util';
import { makeMonogram } from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { FilterBarComponent } from '../../shared/components/filter-bar.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { SlideOverDrawerComponent } from '../../shared/components/slide-over-drawer.component';

@Component({
  selector: 'app-speaker-list',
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
            <a routerLink="/directory" [queryParams]="{ tab: 'speakers' }" class="text-decoration-none sd-muted">
              Directory
            </a>
            / Speakers
          </div>
          <h1 class="sd-page-title">Speakers</h1>
          <p class="sd-page-subtitle">
            Roster of presenters, workshop leads, and subject-matter experts.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/venues" class="sd-btn sd-btn-secondary">Venues</a>
          <a routerLink="/speakers/new" class="sd-btn sd-btn-primary">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
            <span>Add Speaker</span>
          </a>
        </div>
      </div>

      <app-filter-bar
        [searchValue]="search()"
        searchPlaceholder="Search speakers by name or email…"
        [showFiltersButton]="true"
        [activeFilterCount]="expertiseFilter().trim() ? 1 : 0"
        (searchChange)="onSearch($event)"
        (filtersClick)="drawerOpen.set(true)"
      />

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="table" [count]="5" />
      } @else if (filteredSpeakers().length === 0) {
        <app-empty-state
          icon="mic"
          [title]="hasFilters() ? 'No matching speakers' : 'No speakers yet'"
          [description]="
            hasFilters()
              ? 'No speakers match your search or expertise filter.'
              : 'Add your first speaker to assign them to upcoming sessions.'
          "
          [ctaLabel]="hasFilters() ? 'Reset Filters' : 'Add your first speaker'"
          [ctaIcon]="hasFilters() ? 'restart_alt' : 'add'"
          [ctaLink]="hasFilters() ? null : ['/speakers/new']"
          (ctaClick)="resetFilters()"
        />
      } @else {
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Speaker</th>
                <th>Organisation</th>
                <th>Contact</th>
                <th>Expertise</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (sp of filteredSpeakers(); track sp.speakerId) {
                <tr>
                  <td>
                    <div class="d-flex align-items-center gap-3">
                      <span class="sd-avatar-mono" aria-hidden="true">{{ makeMonogram(sp.speakerName) }}</span>
                      <a [routerLink]="['/speakers', sp.speakerId]" class="fw-semibold text-decoration-none">
                        {{ sp.speakerName }}
                      </a>
                    </div>
                  </td>
                  <td class="sd-muted">{{ sp.organisation || '—' }}</td>
                  <td>
                    <div>{{ sp.email }}</div>
                    @if (sp.phone) {
                      <div class="small sd-muted tabular-nums">{{ sp.phone }}</div>
                    }
                  </td>
                  <td class="sd-muted small">{{ sp.expertise || '—' }}</td>
                  <td class="text-end text-nowrap">
                    <div class="d-inline-flex gap-1">
                      <a [routerLink]="['/speakers', sp.speakerId]" class="sd-btn sd-btn-ghost sd-btn-xs">View</a>
                      <a [routerLink]="['/speakers', sp.speakerId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">
                        Edit
                      </a>
                      <button
                        type="button"
                        class="sd-btn sd-btn-danger-outline sd-btn-xs"
                        (click)="pendingDelete.set(sp)"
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
        eyebrow="Speaker Filters"
        title="Filter Speakers"
        (closed)="drawerOpen.set(false)"
      >
        <div class="d-flex flex-column gap-3">
          <div>
            <label class="sd-form-label" for="sl-exp">Organisation or Expertise</label>
            <input
              id="sl-exp"
              type="text"
              class="sd-input"
              placeholder="e.g. Sensors, Robotics…"
              [value]="expertiseFilter()"
              (input)="expertiseFilter.set($any($event.target).value)"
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
        [title]="'Delete ' + (pendingDelete()?.speakerName ?? 'speaker') + '?'"
        message="This permanently removes the speaker. Speakers assigned to existing sessions will be blocked by the server."
        confirmLabel="Delete Speaker"
        [busy]="deleting()"
        (confirmed)="confirmDelete()"
        (cancelled)="pendingDelete.set(null)"
      />
    </section>
  `,
  styles: [
    `
      .sd-avatar-mono {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: var(--sd-surface);
        color: var(--sd-ink-secondary);
        font-family: var(--sd-font-display);
        font-weight: 700;
        font-size: 0.78rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
    `,
  ],
})
export class SpeakerListComponent implements OnInit {
  private readonly speakerService = inject(SpeakerService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly speakers = signal<SpeakerResponse[]>([]);
  readonly search = signal('');
  readonly expertiseFilter = signal('');
  readonly drawerOpen = signal(false);

  readonly pendingDelete = signal<SpeakerResponse | null>(null);
  readonly deleting = signal(false);

  private timer: ReturnType<typeof setTimeout> | null = null;
  readonly makeMonogram = makeMonogram;

  readonly filteredSpeakers = computed(() => {
    const q = this.expertiseFilter().trim().toLowerCase();
    if (!q) return this.speakers();
    return this.speakers().filter(
      (s) =>
        (s.expertise ?? '').toLowerCase().includes(q) ||
        (s.organisation ?? '').toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    this.loadSpeakers();
  }

  loadSpeakers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.speakerService.getAll(this.search()).subscribe({
      next: (list) => {
        this.speakers.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load speakers.'));
        this.loading.set(false);
      },
    });
  }

  onSearch(val: string): void {
    this.search.set(val);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.loadSpeakers(), 220);
  }

  hasFilters(): boolean {
    return Boolean(this.search().trim() || this.expertiseFilter().trim());
  }

  resetFilters(): void {
    this.search.set('');
    this.expertiseFilter.set('');
    this.drawerOpen.set(false);
    this.loadSpeakers();
  }

  confirmDelete(): void {
    const sp = this.pendingDelete();
    if (!sp) return;
    this.deleting.set(true);
    this.error.set(null);

    this.speakerService.delete(sp.speakerId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.toast.success('Speaker deleted', `${sp.speakerName} was removed.`);
        this.loadSpeakers();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to delete speaker.');
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.error.set(parsed);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
      },
    });
  }
}
