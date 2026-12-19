import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ParsedApiError } from '../../core/models/api.models';

@Component({
  selector: 'app-api-error-banner',
  standalone: true,
  template: `
    @if (error) {
      <div class="sd-alert sd-alert--error mb-4" role="alert">
        <div class="d-flex align-items-start gap-3">
          <span class="material-symbols-outlined mt-1" aria-hidden="true">error</span>
          <div>
            <div class="fw-semibold">
              @if (error.status) {
                <span class="tabular-nums me-1">{{ error.status }}</span>
              }
              {{ error.message }}
            </div>
            @if (error.guidance) {
              <div class="small mt-1" style="opacity: 0.9;">{{ error.guidance }}</div>
            }
            @if (actionLabel) {
              <button
                type="button"
                class="sd-btn sd-btn-danger-outline sd-btn-xs mt-2"
                (click)="actionClick.emit()"
              >
                {{ actionLabel }}
              </button>
            }
          </div>
        </div>
        @if (dismissible) {
          <button
            type="button"
            class="sd-btn sd-btn-ghost sd-btn-xs"
            (click)="dismiss.emit()"
            aria-label="Dismiss error"
          >
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">close</span>
          </button>
        }
      </div>
    }
  `,
})
export class ApiErrorBannerComponent {
  @Input() error: ParsedApiError | null = null;
  @Input() dismissible = true;
  @Input() actionLabel = '';
  @Output() dismiss = new EventEmitter<void>();
  @Output() actionClick = new EventEmitter<void>();
}
