import { Component, ElementRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ParsedApiError, SpeakerRequest } from '../../core/models/api.models';
import { HapticService } from '../../core/services/haptic.service';
import { SpeakerService } from '../../core/services/speaker.service';
import { ToastService } from '../../core/services/toast.service';
import {
  applyServerFieldErrors,
  focusFirstInvalidControl,
  parseApiError,
} from '../../core/utils/api-error.util';
import { toNullableString } from '../../core/utils/date-time.util';
import {
  getControlErrorMessage,
  nonBlankValidator,
  optionalPhoneValidator,
} from '../../core/utils/validators.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';

@Component({
  selector: 'app-speaker-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ApiErrorBannerComponent, SkeletonLoaderComponent],
  template: `
    <section class="sd-container sd-page" style="max-width: 780px;">
      <div class="mb-3">
        <a
          [routerLink]="isEdit() ? ['/speakers', speakerId()] : ['/directory']"
          [queryParams]="isEdit() ? null : { tab: 'speakers' }"
          class="sd-btn sd-btn-ghost sd-btn-xs"
        >
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">arrow_back</span>
          <span>{{ isEdit() ? 'Back to Speaker' : 'Back to Speakers' }}</span>
        </a>
      </div>

      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">{{ isEdit() ? 'Edit Speaker' : 'New Speaker' }}</div>
          <h1 class="sd-page-title">{{ isEdit() ? 'Update Speaker Profile' : 'Add a Speaker' }}</h1>
        </div>
      </div>

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="detail" />
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="sd-hairline-box p-4 p-md-5">
          <div class="row g-4">
            <div class="col-md-6">
              <label class="sd-form-label" for="speakerName">
                Speaker Name <span class="sd-form-required">*</span>
              </label>
              <input
                id="speakerName"
                type="text"
                formControlName="speakerName"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('speakerName', 'Speaker name')"
                [attr.aria-invalid]="!!fieldError('speakerName', 'Speaker name')"
                placeholder="e.g. Maya Rao"
                maxlength="120"
              />
              @if (fieldError('speakerName', 'Speaker name'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="organisation">Organisation (Optional)</label>
              <input
                id="organisation"
                type="text"
                formControlName="organisation"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('organisation', 'Organisation')"
                placeholder="e.g. Circuit Works"
                maxlength="150"
              />
              @if (fieldError('organisation', 'Organisation'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>

            <div class="col-md-6">
              <label class="sd-form-label" for="email">
                Email <span class="sd-form-required">*</span>
              </label>
              <input
                id="email"
                type="email"
                formControlName="email"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('email', 'Email')"
                [attr.aria-invalid]="!!fieldError('email', 'Email')"
                placeholder="maya@example.org"
                maxlength="254"
              />
              @if (fieldError('email', 'Email'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              } @else {
                <div class="sd-field-hint">Must be unique across all speakers.</div>
              }
            </div>

            <div class="col-md-6">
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
              } @else {
                <div class="sd-field-hint">10–15 digits, optional leading +. Leave blank if none.</div>
              }
            </div>

            <div class="col-12">
              <label class="sd-form-label" for="expertise">Expertise (Optional)</label>
              <input
                id="expertise"
                type="text"
                formControlName="expertise"
                class="sd-input"
                [class.sd-input--invalid]="fieldError('expertise', 'Expertise')"
                placeholder="e.g. Embedded Systems, Sensors, Architecture"
                maxlength="255"
              />
              @if (fieldError('expertise', 'Expertise'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4 pt-4 border-top">
            <a
              [routerLink]="isEdit() ? ['/speakers', speakerId()] : ['/directory']"
              [queryParams]="isEdit() ? null : { tab: 'speakers' }"
              class="sd-btn sd-btn-secondary"
            >
              Cancel
            </a>
            <button type="submit" class="sd-btn sd-btn-primary" [disabled]="saving()">
              @if (saving()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              }
              <span>{{ isEdit() ? 'Save Changes' : 'Create Speaker' }}</span>
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class SpeakerFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly speakerService = inject(SpeakerService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly speakerId = signal<number | null>(null);
  readonly isEdit = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<ParsedApiError | null>(null);

  readonly form = this.fb.group({
    speakerName: ['', [nonBlankValidator(), Validators.maxLength(120)]],
    organisation: ['', [Validators.maxLength(150)]],
    email: ['', [nonBlankValidator(), Validators.email, Validators.maxLength(254)]],
    phone: ['', [Validators.maxLength(16), optionalPhoneValidator()]],
    expertise: ['', [Validators.maxLength(255)]],
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) {
        this.error.set(parseApiError(new Error('Invalid speaker ID.')));
        return;
      }
      this.speakerId.set(id);
      this.isEdit.set(true);
      this.loading.set(true);
      this.speakerService.getById(id).subscribe({
        next: (sp) => {
          this.form.patchValue({
            speakerName: sp.speakerName,
            organisation: sp.organisation ?? '',
            email: sp.email,
            phone: sp.phone ?? '',
            expertise: sp.expertise ?? '',
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err, 'Failed to load speaker.'));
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
    const payload: SpeakerRequest = {
      speakerName: (raw.speakerName ?? '').trim(),
      organisation: toNullableString(raw.organisation),
      email: (raw.email ?? '').trim(),
      phone: toNullableString(raw.phone),
      expertise: toNullableString(raw.expertise),
    };

    this.saving.set(true);
    const id = this.speakerId();
    const req$ =
      this.isEdit() && id !== null
        ? this.speakerService.update(id, payload)
        : this.speakerService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(
          this.isEdit() ? 'Speaker updated' : 'Speaker created',
          `${saved.speakerName} saved.`,
        );
        this.router.navigate(['/speakers', saved.speakerId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save speaker.');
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
