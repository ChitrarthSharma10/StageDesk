import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { HapticService } from '../../core/services/haptic.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open) {
      <div
        class="sd-frosted-backdrop"
        (click)="onBackdropClick()"
        aria-hidden="true"
      ></div>

      <div
        class="modal d-block sd-confirm-modal"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
      >
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content sd-glass-elevated sd-confirm-card">
            <div class="sd-confirm-card__header">
              <div class="sd-confirm-icon" [class.sd-confirm-icon--danger]="destructive">
                <span class="material-symbols-outlined" aria-hidden="true">
                  {{ destructive ? 'warning' : 'help' }}
                </span>
              </div>
              <div>
                <h2 class="sd-confirm-card__title" [id]="titleId">{{ title }}</h2>
                <p class="sd-confirm-card__message">{{ message }}</p>
              </div>
            </div>

            @if (detail) {
              <div class="sd-confirm-card__detail">{{ detail }}</div>
            }

            <div class="sd-confirm-card__actions">
              <button
                type="button"
                class="sd-btn sd-btn-secondary"
                [disabled]="busy"
                (click)="onCancel()"
              >
                {{ cancelLabel }}
              </button>
              <button
                type="button"
                class="sd-btn"
                [class.sd-btn-danger]="destructive"
                [class.sd-btn-primary]="!destructive"
                [disabled]="busy"
                (click)="onConfirm()"
              >
                @if (busy) {
                  <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                }
                <span>{{ confirmLabel }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .sd-confirm-modal {
        z-index: 1060;
      }

      .sd-confirm-card {
        border-radius: 18px;
        padding: 1.5rem;
        animation: sdPopIn 200ms var(--sd-ease) both;
      }

      .sd-confirm-card__header {
        display: flex;
        align-items: flex-start;
        gap: 0.9rem;
      }

      .sd-confirm-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: var(--sd-surface);
        color: var(--sd-ink);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .sd-confirm-icon--danger {
        background: var(--sd-rose-bg);
        color: var(--sd-rose-ink);
        border: 1px solid var(--sd-rose-border);
      }

      .sd-confirm-card__title {
        font-size: 1.05rem;
        font-weight: 700;
        margin: 0 0 0.35rem;
      }

      .sd-confirm-card__message {
        margin: 0;
        color: var(--sd-ink-secondary);
        font-size: 0.875rem;
        line-height: 1.5;
      }

      .sd-confirm-card__detail {
        margin-top: 0.95rem;
        padding: 0.7rem 0.9rem;
        border-radius: 10px;
        background: var(--sd-surface);
        color: var(--sd-ink-secondary);
        font-size: 0.8125rem;
      }

      .sd-confirm-card__actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
        margin-top: 1.35rem;
      }
    `,
  ],
})
export class ConfirmDialogComponent implements OnChanges {
  private readonly haptic = inject(HapticService);
  private previousActiveEl: HTMLElement | null = null;

  @Input() open = false;
  @Input() title = 'Confirm action';
  @Input() message = 'Are you sure you want to continue?';
  @Input() detail = '';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Cancel';
  @Input() destructive = true;
  @Input() busy = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  readonly titleId = `sd-confirm-title-${Math.random().toString(36).slice(2, 8)}`;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        this.previousActiveEl = document.activeElement as HTMLElement | null;
        this.haptic.impact();
      } else if (this.previousActiveEl) {
        queueMicrotask(() => this.previousActiveEl?.focus());
        this.previousActiveEl = null;
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && !this.busy) {
      this.onCancel();
    }
  }

  onBackdropClick(): void {
    if (!this.busy) {
      this.onCancel();
    }
  }

  onCancel(): void {
    this.haptic.tick();
    this.cancelled.emit();
  }

  onConfirm(): void {
    this.haptic.confirm();
    this.confirmed.emit();
  }
}
