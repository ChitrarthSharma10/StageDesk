import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ParsedApiError, SessionResponse } from '../../core/models/api.models';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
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
  selector: 'app-session-list',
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
      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">Scheduling</div>
          <h1 class="sd-page-title">Sessions</h1>
          <p class="sd-page-subtitle">
            Complete chronological list of all scheduled sessions across venues and speakers.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/sessions/timetable" class="sd-btn sd-btn-secondary">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">calendar_view_day</span>
            <span>Timetable View</span>
          </a>
          <a routerLink="/sessions/new" class="sd-btn sd-btn-primary">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
            <span>Schedule Session</span>
          </a>
        </div>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="table" [count]="6" />
      } @else if (sessions().length === 0) {
        <app-empty-state
          icon="schedule"
          title="No sessions scheduled yet"
          description="Create a session by linking an event, venue, speaker, and time window."
          ctaLabel="Schedule your first session"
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
                  <td class="fw-semibold">{{ s.sessionTitle }}</td>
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
                  <td class="text-end text-nowrap">
                    <div class="d-inline-flex gap-1">
                      <a [routerLink]="['/sessions', s.sessionId, 'edit']" class="sd-btn sd-btn-secondary sd-btn-xs">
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
      }

      <app-confirm-dialog
        [open]="pendingDelete() !== null"
        [title]="'Delete session ' + (pendingDelete()?.sessionTitle ?? '') + '?'"
        message="This permanently removes the session and frees both the venue and speaker time slot."
        confirmLabel="Delete Session"
        [busy]="deleting()"
        (confirmed)="confirmDelete()"
        (cancelled)="pendingDelete.set(null)"
      />
    </section>
  `,
})
export class SessionListComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly sessions = signal<SessionResponse[]>([]);
  readonly pendingDelete = signal<SessionResponse | null>(null);
  readonly deleting = signal(false);

  readonly formatDisplayDate = formatDisplayDate;
  readonly formatTimeSlot = formatTimeSlot;
  readonly extractLocalDate = extractLocalDate;

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.loading.set(true);
    this.error.set(null);
    this.sessionService.getAll().subscribe({
      next: (list) => {
        this.sessions.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load sessions.'));
        this.loading.set(false);
      },
    });
  }

  confirmDelete(): void {
    const s = this.pendingDelete();
    if (!s) return;
    this.deleting.set(true);
    this.error.set(null);

    this.sessionService.delete(s.sessionId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.toast.success('Session deleted', `${s.sessionTitle} was removed.`);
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
}
