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
  selector: 'app-slide-over-drawer',
  standalone: true,
  template: `
    @if (open) {
      <div
        class="sd-frosted-backdrop"
        (click)="requestClose()"
        aria-hidden="true"
      ></div>
      <aside
        class="sd-drawer sd-glass-elevated"
        [style.max-width]="maxWidth"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title"
      >
        <div class="sd-drawer__header">
          <div>
            @if (eyebrow) {
              <div class="sd-eyebrow mb-1">{{ eyebrow }}</div>
            }
            <h2 class="sd-drawer__title">{{ title }}</h2>
          </div>
          <button
            type="button"
            class="sd-btn sd-btn-ghost sd-btn-sm"
            (click)="requestClose()"
            aria-label="Close drawer"
          >
            <span class="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        <div class="sd-drawer__body">
          <ng-content />
        </div>
      </aside>
    }
  `,
  styles: [
    `
      .sd-drawer {
        position: fixed;
        top: 12px;
        right: 12px;
        bottom: 12px;
        width: calc(100vw - 24px);
        max-width: 480px;
        z-index: 1050;
        border-radius: 18px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        animation: sdSlideInRight 240ms var(--sd-ease) both;
      }

      .sd-drawer__header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.25rem 1.35rem 1rem;
        border-bottom: 1px solid var(--sd-border);
      }

      .sd-drawer__title {
        font-size: 1.15rem;
        font-weight: 700;
        margin: 0;
        letter-spacing: -0.025em;
      }

      .sd-drawer__body {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 1.25rem 1.35rem 1.5rem;
      }
    `,
  ],
})
export class SlideOverDrawerComponent implements OnChanges {
  private readonly haptic = inject(HapticService);
  private previousActiveEl: HTMLElement | null = null;

  @Input() open = false;
  @Input() title = '';
  @Input() eyebrow = '';
  @Input() maxWidth = '480px';
  @Output() closed = new EventEmitter<void>();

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
    if (this.open) {
      this.requestClose();
    }
  }

  requestClose(): void {
    this.haptic.tick();
    this.closed.emit();
  }
}
