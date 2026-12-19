import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-notification',
  standalone: true,
  template: `
    <div class="sd-toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="sd-toast sd-glass-elevated"
          [class]="'sd-toast sd-glass-elevated sd-toast--' + toast.variant"
          role="status"
        >
          <span class="material-symbols-outlined sd-toast__icon" aria-hidden="true">
            @switch (toast.variant) {
              @case ('success') { check_circle }
              @case ('error') { error }
              @case ('warning') { warning }
              @default { info }
            }
          </span>
          <div class="sd-toast__content">
            <div class="sd-toast__title">{{ toast.title }}</div>
            @if (toast.detail) {
              <div class="sd-toast__detail">{{ toast.detail }}</div>
            }
          </div>
          <button
            type="button"
            class="sd-toast__close"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Dismiss notification"
          >
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">close</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .sd-toast-stack {
        position: fixed;
        right: 1.25rem;
        bottom: 1.25rem;
        z-index: 1080;
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
        width: min(420px, calc(100vw - 2.5rem));
        pointer-events: none;
      }

      .sd-toast {
        pointer-events: auto;
        border-radius: 14px;
        padding: 0.85rem 1rem;
        display: flex;
        align-items: flex-start;
        gap: 0.7rem;
        animation: sdPopIn 200ms var(--sd-ease) both;
      }

      .sd-toast__icon {
        margin-top: 1px;
        flex-shrink: 0;
      }

      .sd-toast--success .sd-toast__icon {
        color: var(--sd-emerald-ink);
      }

      .sd-toast--error {
        border-color: var(--sd-rose-border);
      }

      .sd-toast--error .sd-toast__icon {
        color: var(--sd-rose-ink);
      }

      .sd-toast--warning {
        border-color: var(--sd-amber-border);
      }

      .sd-toast--warning .sd-toast__icon {
        color: var(--sd-amber-ink);
      }

      .sd-toast--info .sd-toast__icon {
        color: var(--sd-ink);
      }

      .sd-toast__content {
        flex: 1 1 auto;
        min-width: 0;
      }

      .sd-toast__title {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--sd-ink);
        line-height: 1.35;
      }

      .sd-toast__detail {
        margin-top: 0.2rem;
        font-size: 0.79rem;
        color: var(--sd-ink-secondary);
        line-height: 1.4;
        word-break: break-word;
      }

      .sd-toast__close {
        border: none;
        background: transparent;
        color: var(--sd-ink-muted);
        padding: 0.15rem;
        border-radius: 6px;
        cursor: pointer;
        display: inline-flex;
      }

      .sd-toast__close:hover {
        color: var(--sd-ink);
        background: var(--sd-surface);
      }
    `,
  ],
})
export class ToastNotificationComponent {
  readonly toastService = inject(ToastService);
}
