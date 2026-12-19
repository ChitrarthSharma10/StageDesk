import { Component, Input } from '@angular/core';

/**
 * Reusable form field wrapper providing consistent accessible label,
 * required marker, projected control slot, helper hint, and field-level error output.
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  template: `
    <div class="sd-form-field">
      <label class="sd-form-label" [attr.for]="forId">
        {{ label }}
        @if (required) {
          <span class="sd-form-required" aria-hidden="true">*</span>
        }
      </label>
      <ng-content />
      @if (error) {
        <div class="sd-field-error" role="alert">{{ error }}</div>
      } @else if (hint) {
        <div class="sd-field-hint">{{ hint }}</div>
      }
    </div>
  `,
})
export class FormFieldComponent {
  @Input({ required: true }) label!: string;
  @Input() forId = '';
  @Input() required = false;
  @Input() error: string | null = null;
  @Input() hint = '';
}
