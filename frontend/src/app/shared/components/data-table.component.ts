import { Component, Input } from '@angular/core';

/**
 * Reusable structured hairline table container with optional caption/meta bar
 * for consistent responsive horizontal scrolling across StageDesk lists.
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  template: `
    @if (caption || count !== null) {
      <div class="d-flex align-items-center justify-content-between mb-2">
        @if (caption) {
          <span class="sd-eyebrow">{{ caption }}</span>
        }
        @if (count !== null) {
          <span class="small sd-muted tabular-nums">
            {{ count }} {{ count === 1 ? 'record' : 'records' }}
          </span>
        }
      </div>
    }
    <div class="sd-table-wrap">
      <ng-content />
    </div>
  `,
})
export class DataTableComponent {
  @Input() caption = '';
  @Input() count: number | null = null;
}
