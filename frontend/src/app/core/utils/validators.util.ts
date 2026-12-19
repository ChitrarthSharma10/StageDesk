import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const PHONE_PATTERN = /^[+]?[0-9]{10,15}$/;

export function nonBlankValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (val === null || val === undefined) {
      return { required: true };
    }
    if (typeof val === 'string' && val.trim().length === 0) {
      return { required: true };
    }
    return null;
  };
}

export function positiveIntegerValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null; // Let required validator handle emptiness
    }
    const num = Number(raw);
    if (!Number.isInteger(num) || num <= 0 || num > 2147483647) {
      return { positiveInteger: true };
    }
    return null;
  };
}

export function optionalPhoneValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || String(raw).trim() === '') {
      return null;
    }
    const trimmed = String(raw).trim();
    if (!PHONE_PATTERN.test(trimmed)) {
      return { phoneFormat: true };
    }
    return null;
  };
}

export function dateRangeValidator(startKey: string, endKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start = group.get(startKey)?.value as string | null;
    const end = group.get(endKey)?.value as string | null;
    if (!start || !end) {
      return null;
    }
    if (end < start) {
      return { dateRangeInvalid: true };
    }
    return null;
  };
}

export function dateTimeRangeValidator(startKey: string, endKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start = group.get(startKey)?.value as string | null;
    const end = group.get(endKey)?.value as string | null;
    if (!start || !end) {
      return null;
    }
    if (end <= start) {
      return { dateTimeRangeInvalid: true };
    }
    return null;
  };
}

export function getControlErrorMessage(
  control: AbstractControl | null,
  label: string,
): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty)) {
    return null;
  }
  const errors = control.errors;
  if (errors['server']) {
    return String(errors['server']);
  }
  if (errors['required']) {
    return `${label} is required.`;
  }
  if (errors['email']) {
    return `Enter a valid email address.`;
  }
  if (errors['maxlength']) {
    const req = errors['maxlength'].requiredLength;
    return `${label} must be ${req} characters or fewer.`;
  }
  if (errors['min']) {
    return `${label} must be at least ${errors['min'].min}.`;
  }
  if (errors['positiveInteger']) {
    return `${label} must be a positive whole number.`;
  }
  if (errors['phoneFormat']) {
    return `Phone must be 10–15 digits with an optional leading + (e.g. +919876543210).`;
  }
  return `Invalid value for ${label.toLowerCase()}.`;
}
