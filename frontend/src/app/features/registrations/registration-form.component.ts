import { Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import {
  EventResponse,
  ParsedApiError,
  REGISTRATION_STATUSES,
  RegistrationRequest,
  RegistrationResponse,
  RegistrationStatus,
} from '../../core/models/api.models';
import { EventService } from '../../core/services/event.service';
import { HapticService } from '../../core/services/haptic.service';
import { RegistrationService } from '../../core/services/registration.service';
import { ToastService } from '../../core/services/toast.service';
import {
  applyServerFieldErrors,
  focusFirstInvalidControl,
  parseApiError,
} from '../../core/utils/api-error.util';
import { toNullableString, todayLocalIsoDate } from '../../core/utils/date-time.util';
import {
  getControlErrorMessage,
  nonBlankValidator,
  optionalPhoneValidator,
  positiveIntegerValidator,
} from '../../core/utils/validators.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-registration-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ApiErrorBannerComponent,
    ConfirmDialogComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <section class="sd-container sd-page" style="max-width: 780px;">
      <div class="mb-3">
        <a routerLink="/registrations" class="sd-btn sd-btn-ghost sd-btn-xs">
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>Back to Registrations</span>
        </a>
      </div>

      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">
            {{ isEdit() ? 'Edit Registration' : 'New Registration' }}
          </div>
          <h1 class="sd-page-title">
            {{ isEdit() ? 'Update Attendee Registration' : 'Register an Attendee' }}
          </h1>
          <p class="sd-page-subtitle">
            Only PUBLISHED events accept new signups. Cancelled registrations free their seat immediately.
          </p>
        </div>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else {
        @if (!isEdit() && events().length === 0) {
          <div class="sd-alert sd-alert--warning mb-4" role="status">
            <div>
              <strong>No published events available.</strong> Publish an event before registering attendees.
            </div>
            <a routerLink="/events" class="sd-btn sd-btn-secondary sd-btn-xs">View Events</a>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmitClick()" novalidate class="sd-hairline-box p-4 p-md-5">
          <div class="row g-4">
            <div class="col-12">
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
                    {{ ev.eventName }} ({{ ev.eventCode }}) · {{ ev.registeredCount }}/{{ ev.eventCapacity }} registered [{{ ev.eventStatus }}]
                  </option>
                }
              </select>
              @if (fieldError('eventId', 'Event'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              } @else if (isEdit()) {
                <div class="sd-field-hint">
                  Event assignment is immutable on existing registrations and preserved automatically on save.
                </div>
              }

              @if (selectedEvent(); as ev) {
                <div class="sd-stone-sm p-3 mt-3">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                    <div class="d-flex align-items-center gap-2">
                      <app-status-badge [status]="ev.eventStatus" />
                      <span class="small fw-semibold">{{ ev.eventName }}</span>
                    </div>
                    <span class="small tabular-nums fw-semibold">
                      @if (ev.availableSeats <= 0) {
                        <span style="color: var(--sd-rose-ink)">Full (0 of {{ ev.eventCapacity }} left)</span>
                      } @else {
                        {{ ev.availableSeats }} of {{ ev.eventCapacity }} seats remaining
                      }
                    </span>
                  </div>
                  <div class="sd-meter-track">
                    <div
                      class="sd-meter-fill"
                      [class.sd-meter-fill--full]="ev.availableSeats <= 0"
                      [style.width.%]="eventPct(ev)"
                    ></div>
                  </div>
                </div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="attendeeName">
                Attendee Name <span class="sd-form-required">*</span>
              </label>
              <input
                id="attendeeName"
                type="text"
                formControlName="attendeeName"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('attendeeName', 'Attendee name')"
                [attr.aria-invalid]="!!fieldError('attendeeName', 'Attendee name')"
                placeholder="e.g. Ana Roy"
                maxlength="120"
              />
              @if (fieldError('attendeeName', 'Attendee name'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="attendeeEmail">
                Attendee Email <span class="sd-form-required">*</span>
              </label>
              <input
                id="attendeeEmail"
                type="email"
                formControlName="attendeeEmail"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('attendeeEmail', 'Attendee email')"
                [attr.aria-invalid]="!!fieldError('attendeeEmail', 'Attendee email')"
                placeholder="ana@example.org"
                maxlength="254"
              />
              @if (fieldError('attendeeEmail', 'Attendee email'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-4">
              <label class="sd-form-label" for="phone">Phone (Optional)</label>
              <input
                id="phone"
                type="tel"
                formControlName="phone"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('phone', 'Phone')"
                [attr.aria-invalid]="!!fieldError('phone', 'Phone')"
                placeholder="+919876543210"
                maxlength="16"
              />
              @if (fieldError('phone', 'Phone'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-4">
              <label class="sd-form-label" for="registrationDate">
                Registration Date <span class="sd-form-required">*</span>
              </label>
              <input
                id="registrationDate"
                type="date"
                formControlName="registrationDate"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('registrationDate', 'Registration date')"
                [attr.aria-invalid]="!!fieldError('registrationDate', 'Registration date')"
              />
              @if (fieldError('registrationDate', 'Registration date'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-4">
              <label class="sd-form-label" for="registrationStatus">
                Status <span class="sd-form-required">*</span>
              </label>
              <select
                id="registrationStatus"
                formControlName="registrationStatus"
                class="sd-select"
                [class.sd-select--invalid]="fieldError('registrationStatus', 'Status')"
              >
                @for (st of statuses; track st) {
                  <option [value]="st">{{ st }}</option>
                }
              </select>
              @if (fieldError('registrationStatus', 'Status'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-12">
              <label class="sd-form-label" for="sessionSelection">
                Session Selection (Optional)
              </label>
              <textarea
                id="sessionSelection"
                rows="3"
                formControlName="sessionSelection"
                class="sd-textarea"
                [class.sd-textarea--invalid]="fieldError('sessionSelection', 'Session selection')"
                placeholder="Optional session preferences or notes…"
                maxlength="16383"
              ></textarea>
              @if (fieldError('sessionSelection', 'Session selection'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4 pt-4 border-top">
            <a routerLink="/registrations" class="sd-btn sd-btn-secondary">Cancel</a>
            <button type="submit" class="sd-btn sd-btn-primary" [disabled]="saving()">
              @if (saving()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              }
              <span>{{ isEdit() ? 'Save Changes' : 'Register Attendee' }}</span>
            </button>
          </div>
        </form>
      }

      <app-confirm-dialog
        [open]="confirmCancelOpen()"
        title="Confirm registration cancellation?"
        message="Changing this registration to CANCELLED will release its seat on the event."
        confirmLabel="Save as Cancelled"
        [busy]="saving()"
        (confirmed)="performSave()"
        (cancelled)="confirmCancelOpen.set(false)"
      />
    </section>
  `,
})
export class RegistrationFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly registrationService = inject(RegistrationService);
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly statuses = REGISTRATION_STATUSES;
  readonly registrationId = signal<number | null>(null);
  readonly isEdit = signal(false);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<ParsedApiError | null>(null);
  readonly confirmCancelOpen = signal(false);

  readonly events = signal<EventResponse[]>([]);
  readonly selectedEventIdSig = signal<number | null>(null);
  private originalStatus: RegistrationStatus = 'REGISTERED';

  readonly form = this.fb.group({
    eventId: [null as number | null, [Validators.required, positiveIntegerValidator()]],
    attendeeName: ['', [nonBlankValidator(), Validators.maxLength(120)]],
    attendeeEmail: ['', [nonBlankValidator(), Validators.email, Validators.maxLength(254)]],
    phone: ['', [Validators.maxLength(16), optionalPhoneValidator()]],
    registrationDate: [todayLocalIsoDate(), [Validators.required]],
    registrationStatus: ['REGISTERED' as RegistrationStatus, [Validators.required]],
    sessionSelection: ['', [Validators.maxLength(16383)]],
  });

  readonly selectedEvent = computed(() => {
    const id = this.selectedEventIdSig();
    return this.events().find((e) => e.eventId === id) ?? null;
  });

  ngOnInit(): void {
    this.form.controls.eventId.valueChanges.subscribe((v) => this.selectedEventIdSig.set(v));

    const idParam = this.route.snapshot.paramMap.get('id');
    const editId = idParam ? Number(idParam) : null;
    if (idParam && (!Number.isInteger(editId) || (editId ?? 0) <= 0)) {
      this.error.set(parseApiError(new Error('Invalid registration ID.')));
      this.loading.set(false);
      return;
    }

    if (editId) {
      this.registrationId.set(editId);
      this.isEdit.set(true);
    }

    forkJoin({
      events: editId
        ? this.eventService.getAll()
        : this.eventService.getAll({ status: 'PUBLISHED' }),
      registration: editId
        ? this.registrationService.getById(editId)
        : of(null as RegistrationResponse | null),
    }).subscribe({
      next: ({ events, registration }) => {
        this.events.set(events);
        if (registration) {
          this.originalStatus = registration.registrationStatus;
          this.form.patchValue({
            eventId: registration.eventId,
            attendeeName: registration.attendeeName,
            attendeeEmail: registration.attendeeEmail,
            phone: registration.phone ?? '',
            registrationDate: registration.registrationDate,
            registrationStatus: registration.registrationStatus,
            sessionSelection: registration.sessionSelection ?? '',
          });
          // Event is immutable on edit (getRawValue() preserves it in PUT)
          this.form.controls.eventId.disable();
        } else {
          const qEvId = Number(this.route.snapshot.queryParamMap.get('eventId'));
          if (
            Number.isInteger(qEvId) &&
            qEvId > 0 &&
            events.some((e) => e.eventId === qEvId)
          ) {
            this.form.controls.eventId.setValue(qEvId);
          }
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err, 'Failed to load registration form.'));
        this.loading.set(false);
      },
    });
  }

  eventPct(ev: EventResponse): number {
    if (!ev.eventCapacity) return 0;
    return Math.min(100, Math.round((ev.registeredCount / ev.eventCapacity) * 100));
  }

  fieldError(name: string, label: string): string | null {
    return getControlErrorMessage(this.form.get(name), label);
  }

  onSubmitClick(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.haptic.error();
      focusFirstInvalidControl(this.el.nativeElement);
      return;
    }

    const nextStatus = this.form.controls.registrationStatus.value;
    if (this.isEdit() && this.originalStatus === 'REGISTERED' && nextStatus === 'CANCELLED') {
      this.confirmCancelOpen.set(true);
      return;
    }
    this.performSave();
  }

  performSave(): void {
    const raw = this.form.getRawValue();
    const payload: RegistrationRequest = {
      eventId: Number(raw.eventId),
      attendeeName: (raw.attendeeName ?? '').trim(),
      attendeeEmail: (raw.attendeeEmail ?? '').trim(),
      phone: toNullableString(raw.phone),
      registrationDate: raw.registrationDate ?? todayLocalIsoDate(),
      registrationStatus: (raw.registrationStatus ?? 'REGISTERED') as RegistrationStatus,
      sessionSelection: toNullableString(raw.sessionSelection),
    };

    this.saving.set(true);
    this.confirmCancelOpen.set(false);

    const id = this.registrationId();
    const req$ =
      this.isEdit() && id !== null
        ? this.registrationService.update(id, payload)
        : this.registrationService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(
          this.isEdit() ? 'Registration updated' : 'Attendee registered',
          `${saved.attendeeName} (${saved.registrationStatus}) for ${saved.eventName}.`,
        );
        this.router.navigate(['/registrations'], {
          queryParams: { eventId: saved.eventId },
        });
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save registration.');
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
