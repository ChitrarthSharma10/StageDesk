import { Component, ElementRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ParsedApiError, VenueRequest } from '../../core/models/api.models';
import { HapticService } from '../../core/services/haptic.service';
import { ToastService } from '../../core/services/toast.service';
import { VenueService } from '../../core/services/venue.service';
import {
  applyServerFieldErrors,
  focusFirstInvalidControl,
  parseApiError,
} from '../../core/utils/api-error.util';
import { toNullableString } from '../../core/utils/date-time.util';
import {
  getControlErrorMessage,
  nonBlankValidator,
  positiveIntegerValidator,
} from '../../core/utils/validators.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-venue-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ApiErrorBannerComponent, SkeletonLoaderComponent],
  template: `
    <section class="sd-container sd-page" style="max-width: 780px;">
      <div class="mb-3">
        <a
          [routerLink]="isEdit() ? ['/venues', venueId()] : ['/directory']"
          [queryParams]="isEdit() ? null : { tab: 'venues' }"
          class="sd-btn sd-btn-ghost sd-btn-xs"
        >
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>{{ isEdit() ? 'Back to Venue' : 'Back to Venues' }}</span>
        </a>
      </div>

      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">{{ isEdit() ? 'Edit Venue' : 'New Venue' }}</div>
          <h1 class="sd-page-title">{{ isEdit() ? 'Update Venue Details' : 'Add a Venue' }}</h1>
        </div>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="sd-hairline-box p-4 p-md-5">
          <div class="row g-4">
            <div class="col-md-4">
              <label class="sd-form-label" for="venueCode">
                Venue Code <span class="sd-form-required">*</span>
              </label>
              <input
                id="venueCode"
                type="text"
                formControlName="venueCode"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('venueCode', 'Venue code')"
                [attr.aria-invalid]="!!fieldError('venueCode', 'Venue code')"
                placeholder="e.g. LAB"
                maxlength="32"
              />
              @if (fieldError('venueCode', 'Venue code'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-8">
              <label class="sd-form-label" for="venueName">
                Venue Name <span class="sd-form-required">*</span>
              </label>
              <input
                id="venueName"
                type="text"
                formControlName="venueName"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('venueName', 'Venue name')"
                [attr.aria-invalid]="!!fieldError('venueName', 'Venue name')"
                placeholder="e.g. Maker Lab"
                maxlength="120"
              />
              @if (fieldError('venueName', 'Venue name'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-8">
              <label class="sd-form-label" for="address">
                Address <span class="sd-form-required">*</span>
              </label>
              <input
                id="address"
                type="text"
                formControlName="address"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('address', 'Address')"
                [attr.aria-invalid]="!!fieldError('address', 'Address')"
                placeholder="Street address or building wing"
                maxlength="255"
              />
              @if (fieldError('address', 'Address'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-4">
              <label class="sd-form-label" for="city">
                City <span class="sd-form-required">*</span>
              </label>
              <input
                id="city"
                type="text"
                formControlName="city"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('city', 'City')"
                [attr.aria-invalid]="!!fieldError('city', 'City')"
                placeholder="e.g. Pune"
                maxlength="100"
              />
              @if (fieldError('city', 'City'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-4">
              <label class="sd-form-label" for="capacity">
                Capacity <span class="sd-form-required">*</span>
              </label>
              <input
                id="capacity"
                type="number"
                min="1"
                step="1"
                formControlName="capacity"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="fieldError('capacity', 'Capacity')"
                [attr.aria-invalid]="!!fieldError('capacity', 'Capacity')"
                placeholder="24"
              />
              @if (fieldError('capacity', 'Capacity'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              } @else {
                <div class="sd-field-hint">Must cover every session scheduled here.</div>
              }
            </div>

            <div class="col-12">
              <label class="sd-form-label" for="facilities">Facilities (Optional)</label>
              <textarea
                id="facilities"
                rows="3"
                formControlName="facilities"
                class="sd-textarea"
                [class.sd-textarea--invalid]="fieldError('facilities', 'Facilities')"
                placeholder="Projector, PA system, workbenches, accessible entrance…"
                maxlength="16383"
              ></textarea>
              @if (fieldError('facilities', 'Facilities'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4 pt-4 border-top">
            <a
              [routerLink]="isEdit() ? ['/venues', venueId()] : ['/directory']"
              [queryParams]="isEdit() ? null : { tab: 'venues' }"
              class="sd-btn sd-btn-secondary"
            >
              Cancel
            </a>
            <button type="submit" class="sd-btn sd-btn-primary" [disabled]="saving()">
              @if (saving()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              }
              <span>{{ isEdit() ? 'Save Changes' : 'Create Venue' }}</span>
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class VenueFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly venueService = inject(VenueService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly venueId = signal<number | null>(null);
  readonly isEdit = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<ParsedApiError | null>(null);

  readonly form = this.fb.group({
    venueCode: ['', [nonBlankValidator(), Validators.maxLength(32)]],
    venueName: ['', [nonBlankValidator(), Validators.maxLength(120)]],
    address: ['', [nonBlankValidator(), Validators.maxLength(255)]],
    city: ['', [nonBlankValidator(), Validators.maxLength(100)]],
    capacity: [null as number | null, [Validators.required, positiveIntegerValidator()]],
    facilities: ['', [Validators.maxLength(16383)]],
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) {
        this.error.set(parseApiError(new Error('Invalid venue ID.')));
        return;
      }
      this.venueId.set(id);
      this.isEdit.set(true);
      this.loading.set(true);
      this.venueService.getById(id).subscribe({
        next: (v) => {
          this.form.patchValue({
            venueCode: v.venueCode,
            venueName: v.venueName,
            address: v.address,
            city: v.city,
            capacity: v.capacity,
            facilities: v.facilities ?? '',
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err, 'Failed to load venue.'));
          this.loading.set(false);
        },
      });
    }
  }

  fieldError(name: string, label: string): string | null {
    return getControlErrorMessage(this.form.get(name), label);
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
    const payload: VenueRequest = {
      venueCode: (raw.venueCode ?? '').trim(),
      venueName: (raw.venueName ?? '').trim(),
      address: (raw.address ?? '').trim(),
      city: (raw.city ?? '').trim(),
      capacity: Number(raw.capacity),
      facilities: toNullableString(raw.facilities),
    };

    this.saving.set(true);
    const id = this.venueId();
    const req$ =
      this.isEdit() && id !== null
        ? this.venueService.update(id, payload)
        : this.venueService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(
          this.isEdit() ? 'Venue updated' : 'Venue created',
          `${saved.venueName} (${saved.venueCode}) saved.`,
        );
        this.router.navigate(['/venues', saved.venueId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save venue.');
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
