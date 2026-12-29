import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, switchMap, tap } from 'rxjs/operators';
import { SessionResponse } from '../../core/models/api.models';
import { HapticService } from '../../core/services/haptic.service';
import { SessionService } from '../../core/services/session.service';
import { formatDisplayDate } from '../../core/utils/date-time.util';
import {
  SuggestedSlot,
  computeSessionConflicts,
  findNextOpenSlot,
} from '../../core/utils/session-availability';

interface AvailabilityQuery {
  date: string;
  venueId: number | null;
  speakerId: number | null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

@Component({
  selector: 'app-session-availability-panel',
  standalone: true,
  template: `
    @if (activeQuery(); as q) {
      <div
        class="sd-avail-panel"
        [class.sd-avail-panel--conflict]="summary().hasConflict"
        [class.sd-avail-panel--clear]="!loading() && !loadFailed() && !summary().hasConflict"
        aria-live="polite"
      >
        <div class="sd-avail-head">
          <div class="d-flex align-items-center gap-2">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">
              {{ summary().hasConflict ? 'event_busy' : 'event_available' }}
            </span>
            <div>
              <div class="sd-eyebrow">Booked Slots on {{ formatDisplayDate(q.date) }}</div>
              <div class="small sd-muted">{{ resourceLabel() }}</div>
            </div>
          </div>

          @if (loading()) {
            <span class="small sd-muted d-inline-flex align-items-center gap-2">
              <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              Checking…
            </span>
          } @else if (nextSlot(); as slot) {
            @if (summary().hasConflict || !hasValidSelection()) {
              <button
                type="button"
                class="sd-btn sd-btn-primary sd-btn-xs sd-btn-pill tabular-nums"
                (click)="useSuggestedSlot(slot)"
              >
                <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">auto_schedule</span>
                <span>Next Open Slot ({{ slot.label }})</span>
              </button>
            }
          }
        </div>

        @if (loadFailed()) {
          <div class="small sd-muted mt-2">
            Live schedule preview unavailable right now. The server will still validate overlaps when you save.
          </div>
        } @else if (!loading()) {
          @if (summary().hasConflict) {
            <div class="sd-avail-warning mt-2" role="status">
              <strong>Overlap detected:</strong> {{ conflictSentence() }}
              <span class="d-block mt-1 opacity-75">
                Click <strong>Next Open Slot</strong> to pick a back-to-back window, or submit anyway to verify backend 409 conflict enforcement.
              </span>
            </div>
          } @else if (summary().occupiedSlots.length === 0) {
            <div class="small sd-avail-clear-text mt-2">
              No sessions booked for {{ resourceLabel() }} on {{ formatDisplayDate(q.date) }} — the day is completely open.
            </div>
          } @else if (hasValidSelection()) {
            <div class="small sd-avail-clear-text mt-2">
              Selected time window has no venue or speaker conflicts.
            </div>
          }

          @if (summary().occupiedSlots.length > 0) {
            <div class="sd-slot-strip mt-2" role="list" aria-label="Booked sessions on this day">
              @for (item of summary().occupiedSlots; track item.session.sessionId) {
                <div
                  class="sd-slot-pill"
                  [class.sd-slot-pill--conflict]="item.conflictsWithSelection"
                  role="listitem"
                >
                  <span class="fw-semibold tabular-nums">{{ item.timeLabel }}</span>
                  <span class="sd-slot-sep" aria-hidden="true">·</span>
                  <span class="text-truncate" style="max-width: 180px;">{{ item.session.sessionTitle }}</span>
                  <span class="sd-slot-tag">
                    @switch (item.resource) {
                      @case ('both') { Venue &amp; Speaker }
                      @case ('venue') { {{ item.session.venueName }} }
                      @case ('speaker') { {{ item.session.speakerName }} }
                    }
                  </span>
                </div>
              }
            </div>
          }

          @if (summary().hasConflict && !nextSlot()) {
            <div class="small mt-2 fw-medium" style="color: var(--sd-rose-ink);">
              No conflict-free slot of this duration remains on {{ formatDisplayDate(q.date) }}. Try another date, venue, or speaker.
            </div>
          }
        }
      </div>
    }
  `,
  styles: [
    `
      .sd-avail-panel {
        border-radius: 12px;
        padding: 0.9rem 1rem;
        background: var(--sd-surface-subtle);
        border: 1px solid var(--sd-border);
        transition:
          border-color 180ms var(--sd-ease),
          background-color 180ms var(--sd-ease);
      }

      .sd-avail-panel--conflict {
        background: #fff8f9;
        border-color: var(--sd-rose-border);
      }

      .sd-avail-panel--clear {
        background: #f8fcfb;
        border-color: var(--sd-brand-border, var(--sd-border));
      }

      .sd-avail-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }

      .sd-avail-warning {
        font-size: 0.82rem;
        color: var(--sd-rose-ink);
        background: var(--sd-rose-bg);
        border: 1px solid var(--sd-rose-border);
        border-radius: 9px;
        padding: 0.6rem 0.8rem;
      }

      .sd-avail-clear-text {
        color: var(--sd-emerald-ink);
      }

      .sd-slot-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
      }

      .sd-slot-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.3rem 0.62rem;
        border-radius: 8px;
        font-size: 0.78rem;
        background: #ffffff;
        border: 1px solid var(--sd-border);
        color: var(--sd-ink);
      }

      .sd-slot-pill--conflict {
        background: var(--sd-rose-bg);
        border-color: var(--sd-rose-border);
        color: var(--sd-rose-ink);
      }

      .sd-slot-sep {
        opacity: 0.45;
      }

      .sd-slot-tag {
        font-size: 0.7rem;
        font-weight: 600;
        padding: 0.08rem 0.4rem;
        border-radius: 9999px;
        background: var(--sd-surface);
        color: var(--sd-ink-secondary);
      }

      .sd-slot-pill--conflict .sd-slot-tag {
        background: rgba(159, 18, 57, 0.12);
        color: var(--sd-rose-ink);
      }
    `,
  ],
})
export class SessionAvailabilityPanelComponent {
  private readonly sessionService = inject(SessionService);
  private readonly haptic = inject(HapticService);
  private readonly destroyRef = inject(DestroyRef);

  readonly date = input<string>('');
  readonly venueId = input<number | null>(null);
  readonly venueName = input<string>('');
  readonly speakerId = input<number | null>(null);
  readonly speakerName = input<string>('');
  readonly startDateTime = input<string>('');
  readonly endDateTime = input<string>('');
  readonly excludeSessionId = input<number | null>(null);

  readonly applySlot = output<{ startDateTime: string; endDateTime: string }>();

  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  readonly venueSessions = signal<SessionResponse[]>([]);
  readonly speakerSessions = signal<SessionResponse[]>([]);

  readonly formatDisplayDate = formatDisplayDate;

  readonly activeQuery = computed<AvailabilityQuery | null>(() => {
    const d = this.date().trim();
    const v = this.venueId();
    const s = this.speakerId();
    if (!ISO_DATE_RE.test(d) || (!v && !s)) {
      return null;
    }
    return { date: d, venueId: v, speakerId: s };
  });

  readonly resourceLabel = computed(() => {
    const parts: string[] = [];
    if (this.venueId()) parts.push(this.venueName() || `Venue #${this.venueId()}`);
    if (this.speakerId()) parts.push(this.speakerName() || `Speaker #${this.speakerId()}`);
    return parts.join(' & ');
  });

  readonly hasValidSelection = computed(() => {
    const s = this.startDateTime();
    const e = this.endDateTime();
    return Boolean(s && e && e > s);
  });

  readonly summary = computed(() =>
    computeSessionConflicts({
      startDateTime: this.startDateTime(),
      endDateTime: this.endDateTime(),
      excludeSessionId: this.excludeSessionId(),
      venueSessions: this.venueSessions(),
      speakerSessions: this.speakerSessions(),
    }),
  );

  readonly nextSlot = computed<SuggestedSlot | null>(() => {
    const q = this.activeQuery();
    if (!q) return null;
    return findNextOpenSlot({
      date: q.date,
      desiredStart: this.startDateTime(),
      desiredEnd: this.endDateTime(),
      excludeSessionId: this.excludeSessionId(),
      venueSessions: this.venueSessions(),
      speakerSessions: this.speakerSessions(),
    });
  });

  readonly conflictSentence = computed(() => {
    const { venueConflicts, speakerConflicts } = this.summary();
    const parts: string[] = [];
    if (venueConflicts.length > 0) {
      const label = this.venueName() || venueConflicts[0].venueName;
      parts.push(`${label} is booked (${venueConflicts.map((c) => c.sessionTitle).join(', ')})`);
    }
    if (speakerConflicts.length > 0) {
      const label = this.speakerName() || speakerConflicts[0].speakerName;
      parts.push(`${label} is booked (${speakerConflicts.map((c) => c.sessionTitle).join(', ')})`);
    }
    return parts.join('; ') + '.';
  });

  constructor() {
    toObservable(this.activeQuery)
      .pipe(
        debounceTime(180),
        distinctUntilChanged(
          (a, b) =>
            a?.date === b?.date && a?.venueId === b?.venueId && a?.speakerId === b?.speakerId,
        ),
        switchMap((query) => {
          if (!query) {
            this.loading.set(false);
            this.loadFailed.set(false);
            this.venueSessions.set([]);
            this.speakerSessions.set([]);
            return of(null);
          }

          this.loading.set(true);
          this.loadFailed.set(false);
          let hadError = false;

          const venue$ = query.venueId
            ? this.sessionService.getAll({ venueId: query.venueId, date: query.date }).pipe(
                catchError(() => {
                  hadError = true;
                  return of([] as SessionResponse[]);
                }),
              )
            : of([] as SessionResponse[]);

          const speaker$ = query.speakerId
            ? this.sessionService.getAll({ speakerId: query.speakerId, date: query.date }).pipe(
                catchError(() => {
                  hadError = true;
                  return of([] as SessionResponse[]);
                }),
              )
            : of([] as SessionResponse[]);

          return forkJoin({ venueSessions: venue$, speakerSessions: speaker$ }).pipe(
            tap(({ venueSessions, speakerSessions }) => {
              this.venueSessions.set(venueSessions);
              this.speakerSessions.set(speakerSessions);
              this.loadFailed.set(hadError);
              this.loading.set(false);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  useSuggestedSlot(slot: SuggestedSlot): void {
    this.haptic.confirm();
    this.applySlot.emit({
      startDateTime: slot.startDateTime,
      endDateTime: slot.endDateTime,
    });
  }
}
