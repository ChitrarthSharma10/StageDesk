import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  template: `
    <div aria-busy="true" aria-label="Loading content">
      @switch (variant) {
        @case ('kpis') {
          <div class="row g-3">
            @for (item of items; track item) {
              <div class="col-6 col-lg-3">
                <div class="sd-skeleton" style="height: 112px; border-radius: 16px;"></div>
              </div>
            }
          </div>
        }
        @case ('cards') {
          <div class="sd-card-grid">
            @for (item of items; track item) {
              <div>
                <div class="sd-skeleton" style="aspect-ratio: 4 / 3; border-radius: 16px;"></div>
                <div class="sd-skeleton mt-3" style="height: 14px; width: 42%;"></div>
                <div class="sd-skeleton mt-2" style="height: 20px; width: 76%;"></div>
                <div class="sd-skeleton mt-2" style="height: 14px; width: 58%;"></div>
              </div>
            }
          </div>
        }
        @case ('detail') {
          <div class="sd-skeleton" style="height: 36px; width: 45%; margin-bottom: 1rem;"></div>
          <div class="sd-skeleton" style="height: 160px; border-radius: 16px; margin-bottom: 1.5rem;"></div>
          <div class="sd-skeleton" style="height: 220px; border-radius: 16px;"></div>
        }
        @default {
          <div class="d-flex flex-column gap-2">
            @for (item of items; track item) {
              <div class="sd-skeleton" style="height: 52px; border-radius: 10px;"></div>
            }
          </div>
        }
      }
    </div>
  `,
})
export class SkeletonLoaderComponent {
  @Input() variant: 'kpis' | 'cards' | 'table' | 'detail' = 'table';
  @Input() count = 4;

  get items(): number[] {
    return Array.from({ length: this.count }, (_, i) => i);
  }
}
