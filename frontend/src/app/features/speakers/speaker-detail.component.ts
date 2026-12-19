import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ParsedApiError, SessionResponse, SpeakerResponse } from '../../core/models/api.models';
import { SessionService } from '../../core/services/session.service';
import { SpeakerService } from '../../core/services/speaker.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/utils/api-error.util';
import {
  extractLocalDate,
  formatDisplayDate,
  formatTimeSlot,
  makeMonogram,
} from '../../core/utils/date-time.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-speaker-detail',
  standalone: true,
  imports: [
    RouterLink,
    ConfirmDialogComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ApiErrorBannerComponent,
  ],
  template: `
    <section class="sd-container sd-page">
      <div class="mb-3">
        <a routerLink="/directory" [queryParams]="{ tab: 'speakers' }" class="sd-btn sd-btn-ghost sd-btn-xs">
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>Back to Speakers</span>
        </a>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else if (speaker(); as sp) {
        <div class="sd-page-header">
          <div class="d-flex align-items-center gap-3">
            <div class="sd-detail-monogram sd-stone" aria-hidden="true">
              {{ makeMonogram(sp.speakerName) }}
            </div>
            <div>
              <div class="sd-eyebrow mb-1">{{ sp.organisation || 'Independent Speaker' }}</div>
              <h1 class="sd-page-title">{{ sp.speakerName }}</h1>
              <p class="sd-page-subtitle">{{ sp.expertise || 'No expertise listed' }}</p>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <a [routerLink]="['/sessions/new']" [queryParams]="{ speakerId: sp.speakerId }" class="sd-btn sd-btn-secondary">
              Assign to Session
            </a>
            <a [routerLink]="['/speakers', sp.speakerId, 'edit']" class="sd-btn sd-btn-primary">
              Edit Speaker
            </a>
            <button type="button" class="sd-btn sd-btn-danger-outline" (click)="confirmOpen.set(true)">
              Delete
            </button>
          </div>
        </div>

        <div class="row g-4 mb-5">
          <div class="col-md-4">
            <div class="sd-stone p-4 h-100">
              <div class="sd-eyebrow mb-2">Email</div>
              <div class="fw-semibold text-break">{{ sp.email }}</div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="sd-stone p-4 h-100">
              <div class="sd-eyebrow mb-2">Phone</div>
              <div class="fw-semibold tabular-nums">{{ sp.phone || 'Not provided' }}</div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="sd-stone p-4 h-100">
              <div class="sd-eyebrow mb-2">Expertise</div>
              <div>{{ sp.expertise || 'Not specified' }}</div>
            </div>
          </div>
        </div>

        <div class="sd-panel">
          <div class="mb-3">
            <div class="sd-eyebrow mb-1">Speaking Schedule</div>
            <h2 class="sd-section-title">Assigned Sessions ({{ sessions().length }})</h2>
          </div>

          @if (sessions().length === 0) {
            <app-empty-state
              icon="event_note"
              title="No sessions assigned"
              description="Assign this speaker to a session in any draft or published event."
              ctaLabel="Schedule Session"
              [ctaLink]="['/sessions/new']"
              [ctaQueryParams]="{ speakerId: sp.speakerId }"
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
                    <th class="text-end">Capacity</th>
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
                      <td class="text-end tabular-nums">{{ s.sessionCapacity }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <app-confirm-dialog
          [open]="confirmOpen()"
          [title]="'Delete speaker ' + sp.speakerName + '?'"
          message="Are you sure you want to delete this speaker? Speakers assigned to existing sessions will be rejected with a 409 conflict."
          confirmLabel="Delete Speaker"
          [busy]="deleting()"
          (confirmed)="deleteSpeaker(sp)"
          (cancelled)="confirmOpen.set(false)"
        />
      }
    </section>
  `,
  styles: [
    `
      .sd-detail-monogram {
        width: 64px;
        height: 64px;
        border-radius: 16px;
        font-family: var(--sd-font-display);
        font-weight: 700;
        font-size: 1.35rem;
        color: var(--sd-ink-secondary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
    `,
  ],
})
export class SpeakerDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly speakerService = inject(SpeakerService);
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly speaker = signal<SpeakerResponse | null>(null);
  readonly sessions = signal<SessionResponse[]>([]);
  readonly confirmOpen = signal(false);
  readonly deleting = signal(false);

  readonly makeMonogram = makeMonogram;
  readonly formatDisplayDate = formatDisplayDate;
  readonly formatTimeSlot = formatTimeSlot;
  readonly extractLocalDate = extractLocalDate;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isInteger(id) || id <= 0) {
        this.error.set(parseApiError(new Error('Invalid speaker ID.')));
        this.loading.set(false);
        return;
      }

      this.loading.set(true);
      this.error.set(null);
      forkJoin({
        speaker: this.speakerService.getById(id),
        sessions: this.sessionService.getAll({ speakerId: id }).pipe(catchError(() => of([]))),
      }).subscribe({
        next: ({ speaker, sessions }) => {
          this.speaker.set(speaker);
          this.sessions.set(sessions);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err, 'Failed to load speaker.'));
          this.loading.set(false);
        },
      });
    });
  }

  deleteSpeaker(sp: SpeakerResponse): void {
    this.deleting.set(true);
    this.error.set(null);

    this.speakerService.delete(sp.speakerId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.toast.success('Speaker deleted', `${sp.speakerName} was removed.`);
        this.router.navigate(['/directory'], { queryParams: { tab: 'speakers' } });
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Unable to delete speaker.');
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.error.set(parsed);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
      },
    });
  }
}
