import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="sd-empty-state sd-stone">
      <div class="sd-empty-state__icon" aria-hidden="true">
        <span class="material-symbols-outlined sd-icon-lg">{{ icon }}</span>
      </div>
      <h3 class="sd-empty-state__title">{{ title }}</h3>
      @if (description) {
        <p class="sd-empty-state__desc">{{ description }}</p>
      }
      @if (ctaLabel && ctaLink) {
        <a
          [routerLink]="ctaLink"
          [queryParams]="ctaQueryParams"
          class="sd-btn sd-btn-primary sd-btn-pill mt-3"
        >
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">{{ ctaIcon }}</span>
          <span>{{ ctaLabel }}</span>
        </a>
      } @else if (ctaLabel) {
        <button
          type="button"
          class="sd-btn sd-btn-primary sd-btn-pill mt-3"
          (click)="ctaClick.emit()"
        >
          <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">{{ ctaIcon }}</span>
          <span>{{ ctaLabel }}</span>
        </button>
      }
    </div>
  `,
  styles: [
    `
      .sd-empty-state {
        padding: 3rem 1.5rem;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .sd-empty-state__icon {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        background: #ffffff;
        border: 1px solid var(--sd-border);
        color: var(--sd-ink-secondary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 1rem;
      }

      .sd-empty-state__title {
        font-size: 1.05rem;
        font-weight: 700;
        margin: 0 0 0.35rem;
        color: var(--sd-ink);
      }

      .sd-empty-state__desc {
        margin: 0;
        color: var(--sd-ink-muted);
        font-size: 0.875rem;
        max-width: 44ch;
      }
    `,
  ],
})
export class EmptyStateComponent {
  @Input() icon = 'inbox';
  @Input({ required: true }) title!: string;
  @Input() description = '';
  @Input() ctaLabel = '';
  @Input() ctaIcon = 'add';
  @Input() ctaLink: string | any[] | null = null;
  @Input() ctaQueryParams: Record<string, any> | null = null;
  @Output() ctaClick = new EventEmitter<void>();
}
