import { Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import {
  EventResponse,
  ParsedApiError,
  SessionRequest,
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
import {
  applyServerFieldErrors,
  focusFirstInvalidControl,
  parseApiError,
} from '../../core/utils/api-error.util';
import {
  extractLocalDate,
  formatDateRange,
  normalizeLocalDateTime,
  toDateTimeInputValue,
} from '../../core/utils/date-time.util';
import {
  dateTimeRangeValidator,
  getControlErrorMessage,
  nonBlankValidator,
  positiveIntegerValidator,
} from '../../core/utils/validators.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { SessionAvailabilityPanelComponent } from '../../shared/components/session-availability-panel.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-session-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ApiErrorBannerComponent,
    SessionAvailabilityPanelComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <section class="sd-container sd-page" style="max-width: 840px;">
      <div class="mb-3">
        <a routerLink="/sessions/timetable" class="sd-btn sd-btn-ghost sd-btn-xs">
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>Back to Timetable</span>
        </a>
      </div>

      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">{{ isEdit() ? 'Edit Session' : 'New Session' }}</div>
          <h1 class="sd-page-title">{{ isEdit() ? 'Reschedule or Update Session' : 'Schedule a Session' }}</h1>
          <p class="sd-page-subtitle">
            Assign an event, venue, speaker, and wall-clock time window. Back-to-back slots are allowed; venue and speaker overlaps are rejected.
          </p>
        </div>
      </div>

      <!-- Unmistakable Conflict & Error Banner -->
      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else {
        @if (missingReferencesMessage(); as warn) {
          <div class="sd-alert sd-alert--warning mb-4" role="status">
            <div>
              <strong>Missing reference data:</strong> {{ warn }}
            </div>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="sd-hairline-box p-4 p-md-5">
          <div class="row g-4">
            <div class="col-12">
              <label class="sd-form-label" for="sessionTitle">
                Session Title <span class="sd-form-required">*</span>
              </label>
              <input
                id="sessionTitle"
                type="text"
                formControlName="sessionTitle"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('sessionTitle', 'Session title')"
                [attr.aria-invalid]="!!fieldError('sessionTitle', 'Session title')"
                placeholder="e.g. Sensor Wiring & Calibration"
                maxlength="160"
              />
              @if (fieldError('sessionTitle', 'Session title'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-12">
              <label class="sd-form-label" for="eventId">
                Event <span class="sd-form-required">*</span>
              </label>
              <select
                id="eventId"
                formControlName="eventId"
                class="sd-select"
                [class.sd-select--invalid]="fieldError('eventId', 'Event')"
                [attr.aria-invalid]="!!fieldError('eventId', 'Event')"
              >
                <option [ngValue]="null">Select an event…</option>
                @for (ev of events(); track ev.eventId) {
                  <option [ngValue]="ev.eventId">
                    {{ ev.eventName }} ({{ ev.eventCode }}) · {{ ev.startDate }} to {{ ev.endDate }} [{{ ev.eventStatus }}]
                  </option>
                }
              </select>
              @if (fieldError('eventId', 'Event'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
              @if (selectedEvent(); as ev) {
                <div class="d-flex flex-wrap align-items-center gap-2 mt-2 small">
                  <app-status-badge [status]="ev.eventStatus" />
                  <span class="sd-muted tabular-nums">
                    Valid dates: {{ formatDateRange(ev.startDate, ev.endDate) }}
                  </span>
                </div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="venueId">
                Venue <span class="sd-form-required">*</span>
              </label>
              <select
                id="venueId"
                formControlName="venueId"
                class="sd-select"
                [class.sd-select--invalid]="fieldError('venueId', 'Venue')"
                [attr.aria-invalid]="!!fieldError('venueId', 'Venue')"
              >
                <option [ngValue]="null">Select a venue…</option>
                @for (v of venues(); track v.venueId) {
                  <option [ngValue]="v.venueId">
                    {{ v.venueName }} ({{ v.venueCode }}) · Max {{ v.capacity }} seats
                  </option>
                }
              </select>
              @if (fieldError('venueId', 'Venue'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
              @if (selectedVenue(); as v) {
                <div class="sd-field-hint tabular-nums">
                  Venue capacity limit: <strong>{{ v.capacity }}</strong> seats ({{ v.city }}).
                </div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="speakerId">
                Speaker <span class="sd-form-required">*</span>
              </label>
              <select
                id="speakerId"
                formControlName="speakerId"
                class="sd-select"
                [class.sd-select--invalid]="fieldError('speakerId', 'Speaker')"
                [attr.aria-invalid]="!!fieldError('speakerId', 'Speaker')"
              >
                <option [ngValue]="null">Select a speaker…</option>
                @for (sp of speakers(); track sp.speakerId) {
                  <option [ngValue]="sp.speakerId">
                    {{ sp.speakerName }} {{ sp.organisation ? '· ' + sp.organisation : '' }}
                  </option>
                }
              </select>
              @if (fieldError('speakerId', 'Speaker'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-5">
              <label class="sd-form-label" for="startDateTime">
                Start Date & Time <span class="sd-form-required">*</span>
              </label>
              <input
                id="startDateTime"
                type="datetime-local"
                step="60"
                formControlName="startDateTime"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('startDateTime', 'Start time') || outsideEventDatesError()"
                [attr.aria-invalid]="!!(fieldError('startDateTime', 'Start time') || outsideEventDatesError())"
              />
              @if (fieldError('startDateTime', 'Start time'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-5">
              <label class="sd-form-label" for="endDateTime">
                End Date & Time <span class="sd-form-required">*</span>
              </label>
              <input
                id="endDateTime"
                type="datetime-local"
                step="60"
                formControlName="endDateTime"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="
                  fieldError('endDateTime', 'End time') || timeRangeError() || outsideEventDatesError()
                "
                [attr.aria-invalid]="
                  !!(fieldError('endDateTime', 'End time') || timeRangeError() || outsideEventDatesError())
                "
              />
              @if (fieldError('endDateTime', 'End time'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              } @else if (timeRangeError()) {
                <div class="sd-field-error">End date & time must be strictly after start date & time.</div>
              }
            </div>

            <div class="col-md-2">
              <label class="sd-form-label" for="sessionCapacity">
                Capacity <span class="sd-form-required">*</span>
              </label>
              <input
                id="sessionCapacity"
                type="number"
                min="1"
                step="1"
                formControlName="sessionCapacity"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('sessionCapacity', 'Session capacity')"
                [attr.aria-invalid]="!!fieldError('sessionCapacity', 'Session capacity')"
                placeholder="10"
              />
              @if (fieldError('sessionCapacity', 'Session capacity'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            @if (outsideEventDatesError()) {
              <div class="col-12">
                <div class="sd-alert sd-alert--warning py-2 px-3">
                  <span class="small">
                    Session start and end dates must fall within the selected event's inclusive date range
                    ({{ selectedEvent()?.startDate }} to {{ selectedEvent()?.endDate }}).
                  </span>
                </div>
              </div>
            }

            <div class="col-12">
              <app-session-availability-panel
                [date]="previewDate()"
                [venueId]="selectedVenueIdSig()"
                [venueName]="selectedVenue()?.venueName ?? ''"
                [speakerId]="selectedSpeakerIdSig()"
                [speakerName]="selectedSpeaker()?.speakerName ?? ''"
                [startDateTime]="startValSig()"
                [endDateTime]="endValSig()"
                [excludeSessionId]="sessionId()"
                (applySlot)="applySuggestedSlot($event)"
              />
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4 pt-4 border-top">
            <a routerLink="/sessions/timetable" class="sd-btn sd-btn-secondary">Cancel</a>
            <button type="submit" class="sd-btn sd-btn-primary" [disabled]="saving()">
              @if (saving()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              }
              <span>{{ isEdit() ? 'Save Session' : 'Schedule Session' }}</span>
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class SessionFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly sessionService = inject(SessionService);
  private readonly eventService = inject(EventService);
  private readonly venueService = inject(VenueService);
  private readonly speakerService = inject(SpeakerService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly sessionId = signal<number | null>(null);
  readonly isEdit = signal(false);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<ParsedApiError | null>(null);

  readonly events = signal<EventResponse[]>([]);
  readonly venues = signal<VenueResponse[]>([]);
  readonly speakers = signal<SpeakerResponse[]>([]);

  readonly selectedEventIdSig = signal<number | null>(null);
  readonly selectedVenueIdSig = signal<number | null>(null);
  readonly selectedSpeakerIdSig = signal<number | null>(null);
  readonly startValSig = signal('');
  readonly endValSig = signal('');

  readonly formatDateRange = formatDateRange;

  readonly form = this.fb.group(
    {
      eventId: [null as number | null, [Validators.required, positiveIntegerValidator()]],
      venueId: [null as number | null, [Validators.required, positiveIntegerValidator()]],
      speakerId: [null as number | null, [Validators.required, positiveIntegerValidator()]],
      sessionTitle: ['', [nonBlankValidator(), Validators.maxLength(160)]],
      startDateTime: ['', [Validators.required]],
      endDateTime: ['', [Validators.required]],
      sessionCapacity: [null as number | null, [Validators.required, positiveIntegerValidator()]],
    },
    { validators: [dateTimeRangeValidator('startDateTime', 'endDateTime')] },
  );

  readonly selectedEvent = computed(() => {
    const id = this.selectedEventIdSig();
    return this.events().find((e) => e.eventId === id) ?? null;
  });

  readonly selectedVenue = computed(() => {
    const id = this.selectedVenueIdSig();
    return this.venues().find((v) => v.venueId === id) ?? null;
  });

  readonly selectedSpeaker = computed(() => {
    const id = this.selectedSpeakerIdSig();
    return this.speakers().find((s) => s.speakerId === id) ?? null;
  });

  readonly previewDate = computed(() => {
    const start = this.startValSig();
    if (start && start.length >= 10) {
      return extractLocalDate(start);
    }
    return this.selectedEvent()?.startDate ?? '';
  });

  readonly missingReferencesMessage = computed(() => {
    const missing: string[] = [];
    if (this.events().length === 0) missing.push('events');
    if (this.venues().length === 0) missing.push('venues');
    if (this.speakers().length === 0) missing.push('speakers');
    if (missing.length === 0) return null;
    return `Create at least one record in ${missing.join(', ')} before scheduling a session.`;
  });

  ngOnInit(): void {
    this.form.controls.eventId.valueChanges.subscribe((v) => this.selectedEventIdSig.set(v));
    this.form.controls.venueId.valueChanges.subscribe((v) => this.selectedVenueIdSig.set(v));
    this.form.controls.speakerId.valueChanges.subscribe((v) => this.selectedSpeakerIdSig.set(v));
    this.form.controls.startDateTime.valueChanges.subscribe((v) => this.startValSig.set(v ?? ''));
    this.form.controls.endDateTime.valueChanges.subscribe((v) => this.endValSig.set(v ?? ''));

    const idParam = this.route.snapshot.paramMap.get('id');
    const editId = idParam ? Number(idParam) : null;
    if (idParam && (!Number.isInteger(editId) || (editId ?? 0) <= 0)) {
      this.error.set(parseApiError(new Error('Invalid session ID.')));
      this.loading.set(false);
      return;
    }

    if (editId) {
      this.sessionId.set(editId);
      this.isEdit.set(true);
    }

    forkJoin({
      events: this.eventService.getAll(),
      venues: this.venueService.getAll(),
      speakers: this.speakerService.getAll(),
      session: editId ? this.sessionService.getById(editId) : of(null as SessionResponse | null),
    }).subscribe({
      next: ({ events, venues, speakers, session }) => {
        this.events.set(events);
        this.venues.set(venues);
        this.speakers.set(speakers);

        if (session) {
          this.form.patchValue({
            eventId: session.eventId,
            venueId: session.venueId,
            speakerId: session.speakerId,
            sessionTitle: session.sessionTitle,
            startDateTime: toDateTimeInputValue(session.startDateTime),
            endDateTime: toDateTimeInputValue(session.endDateTime),
            sessionCapacity: session.sessionCapacity,
          });
        } else {
          const q = this.route.snapshot.queryParamMap;
          const qEvent = Number(q.get('eventId'));
          const qVenue = Number(q.get('venueId'));
          const qSpeaker = Number(q.get('speakerId'));
          if (Number.isInteger(qEvent) && qEvent > 0) {
            this.form.controls.eventId.setValue(qEvent);
            const ev = events.find((e) => e.eventId === qEvent);
            if (ev) {
              this.form.patchValue({
                startDateTime: `${ev.startDate}T10:00`,
                endDateTime: `${ev.startDate}T11:00`,
              });
            }
          }
          if (Number.isInteger(qVenue) && qVenue > 0) {
            this.form.controls.venueId.setValue(qVenue);
          }
          if (Number.isInteger(qSpeaker) && qSpeaker > 0) {
            this.form.controls.speakerId.setValue(qSpeaker);
          }
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load session form dependencies.'));
        this.loading.set(false);
      },
    });
  }

  fieldError(name: string, label: string): string | null {
    return getControlErrorMessage(this.form.get(name), label);
  }

  timeRangeError(): boolean {
    const endCtrl = this.form.get('endDateTime');
    return Boolean(
      this.form.errors?.['dateTimeRangeInvalid'] && (endCtrl?.touched || endCtrl?.dirty),
    );
  }

  isOutsideEventDates(): boolean {
    const ev = this.selectedEvent();
    const start = this.startValSig();
    const end = this.endValSig();
    if (!ev || !start || !end) return false;
    const sDate = extractLocalDate(start);
    const eDate = extractLocalDate(end);
    return sDate < ev.startDate || eDate > ev.endDate;
  }

  outsideEventDatesError(): boolean {
    const touched =
      this.form.controls.startDateTime.touched ||
      this.form.controls.endDateTime.touched ||
      this.form.controls.startDateTime.dirty ||
      this.form.controls.endDateTime.dirty;
    return touched && this.isOutsideEventDates();
  }

  applySuggestedSlot(slot: { startDateTime: string; endDateTime: string }): void {
    this.error.set(null);
    this.form.patchValue({
      startDateTime: slot.startDateTime,
      endDateTime: slot.endDateTime,
    });
    this.form.controls.startDateTime.markAsDirty();
    this.form.controls.endDateTime.markAsDirty();
  }

  submit(): void {
    this.error.set(null);
    if (this.form.invalid || this.isOutsideEventDates()) {
      this.form.markAllAsTouched();
      this.haptic.error();
      focusFirstInvalidControl(this.el.nativeElement);
      return;
    }

    const raw = this.form.getRawValue();
    const payload: SessionRequest = {
      eventId: Number(raw.eventId),
      venueId: Number(raw.venueId),
      speakerId: Number(raw.speakerId),
      sessionTitle: (raw.sessionTitle ?? '').trim(),
      startDateTime: normalizeLocalDateTime(raw.startDateTime ?? ''),
      endDateTime: normalizeLocalDateTime(raw.endDateTime ?? ''),
      sessionCapacity: Number(raw.sessionCapacity),
    };

    this.saving.set(true);
    const id = this.sessionId();
    const req$ =
      this.isEdit() && id !== null
        ? this.sessionService.update(id, payload)
        : this.sessionService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(
          this.isEdit() ? 'Session updated' : 'Session scheduled',
          `${saved.sessionTitle} saved at ${saved.venueName}.`,
        );
        this.router.navigate(['/sessions/timetable'], {
          queryParams: { eventId: saved.eventId },
        });
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to schedule session.');
        this.saving.set(false);
        this.error.set(parsed);
        applyServerFieldErrors(this.form, parsed.fieldErrors);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
        if (Object.keys(parsed.fieldErrors).length > 0) {
          focusFirstInvalidControl(this.el.nativeElement);
        }
      },
    });
  }
}
