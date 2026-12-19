import { Component, ElementRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  EVENT_STATUSES,
  EventRequest,
  EventStatus,
  ParsedApiError,
} from '../../core/models/api.models';
import { EventService } from '../../core/services/event.service';
import { HapticService } from '../../core/services/haptic.service';
import { ToastService } from '../../core/services/toast.service';
import {
  applyServerFieldErrors,
  focusFirstInvalidControl,
  parseApiError,
} from '../../core/utils/api-error.util';
import { toNullableString, todayLocalIsoDate } from '../../core/utils/date-time.util';
import {
  dateRangeValidator,
  getControlErrorMessage,
  nonBlankValidator,
  positiveIntegerValidator,
} from '../../core/utils/validators.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ApiErrorBannerComponent, SkeletonLoaderComponent],
  template: `
    <section class="sd-container sd-page" style="max-width: 820px;">
      <div class="mb-3">
        <a
          [routerLink]="isEdit() ? ['/events', eventId()] : ['/events']"
          class="sd-btn sd-btn-ghost sd-btn-xs"
        >
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>{{ isEdit() ? 'Back to Event' : 'Back to Events' }}</span>
        </a>
      </div>

      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">{{ isEdit() ? 'Edit Event' : 'New Event' }}</div>
          <h1 class="sd-page-title">{{ isEdit() ? 'Update Event' : 'Create an Event' }}</h1>
        </div>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="sd-hairline-box p-4 p-md-5">
          <div class="row g-4">
            <div class="col-md-4">
              <label class="sd-form-label" for="eventCode">
                Event Code <span class="sd-form-required">*</span>
              </label>
              <input
                id="eventCode"
                type="text"
                formControlName="eventCode"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('eventCode', 'Event code')"
                [attr.aria-invalid]="!!fieldError('eventCode', 'Event code')"
                placeholder="e.g. IOT"
                maxlength="32"
              />
              @if (fieldError('eventCode', 'Event code'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-8">
              <label class="sd-form-label" for="eventName">
                Event Name <span class="sd-form-required">*</span>
              </label>
              <input
                id="eventName"
                type="text"
                formControlName="eventName"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('eventName', 'Event name')"
                [attr.aria-invalid]="!!fieldError('eventName', 'Event name')"
                placeholder="e.g. Sensor Lab"
                maxlength="120"
              />
              @if (fieldError('eventName', 'Event name'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="eventType">
                Event Type <span class="sd-form-required">*</span>
              </label>
              <input
                id="eventType"
                type="text"
                formControlName="eventType"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('eventType', 'Event type')"
                [attr.aria-invalid]="!!fieldError('eventType', 'Event type')"
                placeholder="Workshop, Conference, Festival…"
                maxlength="60"
              />
              @if (fieldError('eventType', 'Event type'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-3">
              <label class="sd-form-label" for="eventCapacity">
                Event Capacity <span class="sd-form-required">*</span>
              </label>
              <input
                id="eventCapacity"
                type="number"
                min="1"
                step="1"
                formControlName="eventCapacity"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('eventCapacity', 'Event capacity')"
                [attr.aria-invalid]="!!fieldError('eventCapacity', 'Event capacity')"
                placeholder="50"
              />
              @if (fieldError('eventCapacity', 'Event capacity'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-3">
              <label class="sd-form-label" for="eventStatus">
                Status <span class="sd-form-required">*</span>
              </label>
              <select
                id="eventStatus"
                formControlName="eventStatus"
                class="sd-select"
                [class.sd-select--invalid]="fieldError('eventStatus', 'Status')"
                [attr.aria-invalid]="!!fieldError('eventStatus', 'Status')"
              >
                @for (s of statuses; track s) {
                  <option [value]="s">{{ s }}</option>
                }
              </select>
              @if (fieldError('eventStatus', 'Status'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="startDate">
                Start Date <span class="sd-form-required">*</span>
              </label>
              <input
                id="startDate"
                type="date"
                formControlName="startDate"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('startDate', 'Start date')"
                [attr.aria-invalid]="!!fieldError('startDate', 'Start date')"
              />
              @if (fieldError('startDate', 'Start date'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="endDate">
                End Date <span class="sd-form-required">*</span>
              </label>
              <input
                id="endDate"
                type="date"
                formControlName="endDate"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('endDate', 'End date') || dateRangeError()"
                [attr.aria-invalid]="!!(fieldError('endDate', 'End date') || dateRangeError())"
              />
              @if (fieldError('endDate', 'End date'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              } @else if (dateRangeError()) {
                <div class="sd-field-error">End date must be on or after the start date.</div>
              } @else {
                <div class="sd-field-hint">Same-day events are allowed. Must cover all scheduled sessions.</div>
              }
            </div>

            <div class="col-12">
              <label class="sd-form-label" for="description">Description (Optional)</label>
              <textarea
                id="description"
                rows="4"
                formControlName="description"
                class="sd-textarea"
                [class.sd-textarea--invalid]="fieldError('description', 'Description')"
                placeholder="Overview, audience notes, or operational remarks…"
                maxlength="16383"
              ></textarea>
              @if (fieldError('description', 'Description'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4 pt-4 border-top">
            <a
              [routerLink]="isEdit() ? ['/events', eventId()] : ['/events']"
              class="sd-btn sd-btn-secondary"
            >
              Cancel
            </a>
            <button type="submit" class="sd-btn sd-btn-primary" [disabled]="saving()">
              @if (saving()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              }
              <span>{{ isEdit() ? 'Save Changes' : 'Create Event' }}</span>
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class EventFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly statuses = EVENT_STATUSES;
  readonly eventId = signal<number | null>(null);
  readonly isEdit = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<ParsedApiError | null>(null);

  readonly form = this.fb.group(
    {
      eventCode: ['', [nonBlankValidator(), Validators.maxLength(32)]],
      eventName: ['', [nonBlankValidator(), Validators.maxLength(120)]],
      eventType: ['', [nonBlankValidator(), Validators.maxLength(60)]],
      startDate: [todayLocalIsoDate(), [Validators.required]],
      endDate: [todayLocalIsoDate(), [Validators.required]],
      eventCapacity: [null as number | null, [Validators.required, positiveIntegerValidator()]],
      eventStatus: ['DRAFT' as EventStatus, [Validators.required]],
      description: ['', [Validators.maxLength(16383)]],
    },
    { validators: [dateRangeValidator('startDate', 'endDate')] },
  );

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) {
        this.error.set(parseApiError(new Error('Invalid event ID.')));
        return;
      }
      this.eventId.set(id);
      this.isEdit.set(true);
      this.loading.set(true);
      this.eventService.getById(id).subscribe({
        next: (ev) => {
          this.form.patchValue({
            eventCode: ev.eventCode,
            eventName: ev.eventName,
            eventType: ev.eventType,
            startDate: ev.startDate,
            endDate: ev.endDate,
            eventCapacity: ev.eventCapacity,
            eventStatus: ev.eventStatus,
            description: ev.description ?? '',
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err, 'Failed to load event.'));
          this.loading.set(false);
        },
      });
    }
  }

  fieldError(name: string, label: string): string | null {
    return getControlErrorMessage(this.form.get(name), label);
  }

  dateRangeError(): boolean {
    const endCtrl = this.form.get('endDate');
    return Boolean(
      this.form.errors?.['dateRangeInvalid'] && (endCtrl?.touched || endCtrl?.dirty),
    );
  }

  submit(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.haptic.error();
      focusFirstInvalidControl(this.el.nativeElement);
      return;
    }

    const raw = this.form.getRawValue();
    const payload: EventRequest = {
      eventCode: (raw.eventCode ?? '').trim(),
      eventName: (raw.eventName ?? '').trim(),
      eventType: (raw.eventType ?? '').trim(),
      startDate: raw.startDate ?? '',
      endDate: raw.endDate ?? '',
      description: toNullableString(raw.description),
      eventCapacity: Number(raw.eventCapacity),
      eventStatus: (raw.eventStatus ?? 'DRAFT') as EventStatus,
    };

    this.saving.set(true);
    const id = this.eventId();
    const req$ =
      this.isEdit() && id !== null
        ? this.eventService.update(id, payload)
        : this.eventService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(
          this.isEdit() ? 'Event updated' : 'Event created',
          `${saved.eventName} (${saved.eventCode}) saved.`,
        );
        this.router.navigate(['/events', saved.eventId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save event.');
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
