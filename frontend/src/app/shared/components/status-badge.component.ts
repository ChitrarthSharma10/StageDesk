import { Component, Input } from '@angular/core';

export type BadgeTone = 'emerald' | 'amber' | 'rose' | 'slate';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="sd-badge" [class]="'sd-badge sd-badge--' + resolvedTone">
      <span class="sd-badge__dot" aria-hidden="true"></span>
      <span>{{ displayLabel }}</span>
    </span>
  `,
  styles: [
    `
      .sd-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.38rem;
        padding: 0.22rem 0.62rem;
        border-radius: 9999px;
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        border: 1px solid transparent;
        white-space: nowrap;
      }

      .sd-badge__dot {
        width: 6px;
        height: 6px;
        border-radius: 9999px;
        background: currentColor;
        opacity: 0.8;
      }

      .sd-badge--emerald {
        background: var(--sd-emerald-bg);
        color: var(--sd-emerald-ink);
        border-color: var(--sd-emerald-border);
      }

      .sd-badge--amber {
        background: var(--sd-amber-bg);
        color: var(--sd-amber-ink);
        border-color: var(--sd-amber-border);
      }

      .sd-badge--rose {
        background: var(--sd-rose-bg);
        color: var(--sd-rose-ink);
        border-color: var(--sd-rose-border);
      }

      .sd-badge--slate {
        background: var(--sd-slate-bg);
        color: var(--sd-slate-ink);
        border-color: var(--sd-slate-border);
      }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: string;
  @Input() tone?: BadgeTone;
  @Input() label?: string;

  get resolvedTone(): BadgeTone {
    if (this.tone) {
      return this.tone;
    }
    switch (this.status.toUpperCase()) {
      case 'PUBLISHED':
      case 'REGISTERED':
      case 'ACTIVE':
        return 'emerald';
      case 'DRAFT':
      case 'UPCOMING':
        return 'amber';
      case 'CANCELLED':
      case 'FULL':
        return 'rose';
      case 'COMPLETED':
      default:
        return 'slate';
    }
  }

  get displayLabel(): string {
    if (this.label) {
      return this.label;
    }
    const raw = this.status.toUpperCase();
    return raw.charAt(0) + raw.slice(1).toLowerCase();
  }
}
