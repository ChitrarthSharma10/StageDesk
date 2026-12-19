import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { HapticService } from '../../core/services/haptic.service';

export interface FilterChipOption {
  value: string;
  label: string;
  count?: number;
}

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  template: `
    <div class="sd-filter-bar sd-glass" role="search">
      <div class="sd-filter-bar__row">
        @if (showSearch) {
          <div class="sd-search-wrap">
            <span class="material-symbols-outlined sd-search-icon" aria-hidden="true">search</span>
            <input
              type="search"
              class="sd-search-input"
              [value]="searchValue"
              [placeholder]="searchPlaceholder"
              [attr.aria-label]="searchPlaceholder"
              (input)="onSearchInput($event)"
            />
            @if (searchValue) {
              <button
                type="button"
                class="sd-search-clear"
                (click)="clearSearch()"
                aria-label="Clear search"
              >
                <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">close</span>
              </button>
            }
          </div>
        }

        @if (chips.length > 0) {
          <div class="sd-chip-row" role="group" aria-label="Quick filters">
            @for (chip of chips; track chip.value) {
              <button
                type="button"
                class="sd-chip"
                [class.sd-chip--active]="activeChip === chip.value"
                (click)="selectChip(chip.value)"
              >
                <span>{{ chip.label }}</span>
                @if (chip.count !== undefined) {
                  <span class="sd-chip__count tabular-nums">{{ chip.count }}</span>
                }
              </button>
            }
          </div>
        }

        <div class="sd-filter-bar__end">
          <ng-content />

          @if (showFiltersButton) {
            <button
              type="button"
              class="sd-btn sd-btn-secondary sd-btn-sm"
              (click)="openFilters()"
            >
              <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">tune</span>
              <span>Filters</span>
              @if (activeFilterCount > 0) {
                <span class="sd-filter-count tabular-nums">{{ activeFilterCount }}</span>
              }
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .sd-filter-bar {
        position: sticky;
        top: calc(var(--sd-nav-height-scrolled) + 10px);
        z-index: 1010;
        border-radius: 14px;
        padding: 0.65rem 0.85rem;
        margin-bottom: 1.75rem;
      }

      .sd-filter-bar__row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.75rem;
      }

      .sd-search-wrap {
        position: relative;
        flex: 1 1 240px;
        min-width: 200px;
      }

      .sd-search-icon {
        position: absolute;
        left: 0.75rem;
        top: 50%;
        transform: translateY(-50%);
        color: var(--sd-ink-muted);
        pointer-events: none;
        font-size: 1.08rem;
      }

      .sd-search-input {
        width: 100%;
        border: 1px solid var(--sd-border);
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.92);
        color: var(--sd-ink);
        padding: 0.48rem 2rem 0.48rem 2.25rem;
        font-size: 0.875rem;
        transition:
          border-color 160ms var(--sd-ease),
          box-shadow 160ms var(--sd-ease);
      }

      .sd-search-input:focus {
        outline: none;
        border-color: var(--sd-ink);
        box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
      }

      .sd-search-clear {
        position: absolute;
        right: 0.45rem;
        top: 50%;
        transform: translateY(-50%);
        border: none;
        background: transparent;
        color: var(--sd-ink-muted);
        padding: 0.15rem;
        border-radius: 6px;
        cursor: pointer;
        display: inline-flex;
      }

      .sd-search-clear:hover {
        color: var(--sd-ink);
        background: var(--sd-surface);
      }

      .sd-chip-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.4rem;
      }

      .sd-chip__count {
        font-size: 0.72rem;
        opacity: 0.75;
      }

      .sd-filter-bar__end {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin-left: auto;
      }

      .sd-filter-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 9999px;
        background: var(--sd-ink);
        color: #ffffff;
        font-size: 0.7rem;
        font-weight: 600;
      }
    `,
  ],
})
export class FilterBarComponent {
  private readonly haptic = inject(HapticService);

  @Input() showSearch = true;
  @Input() searchValue = '';
  @Input() searchPlaceholder = 'Search…';
  @Input() chips: readonly FilterChipOption[] = [];
  @Input() activeChip = '';
  @Input() showFiltersButton = false;
  @Input() activeFilterCount = 0;

  @Output() searchChange = new EventEmitter<string>();
  @Output() chipChange = new EventEmitter<string>();
  @Output() filtersClick = new EventEmitter<void>();

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchChange.emit(value);
  }

  clearSearch(): void {
    this.haptic.tick();
    this.searchChange.emit('');
  }

  selectChip(value: string): void {
    this.haptic.tick();
    this.chipChange.emit(value);
  }

  openFilters(): void {
    this.haptic.impact();
    this.filtersClick.emit();
  }
}
