import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';
import { ApiErrorBody, ParsedApiError } from '../models/api.models';

/**
 * Provides clear operational guidance alongside the exact Spring Boot error message.
 * The original server message is always preserved verbatim.
 */
function inferGuidance(status: number, message: string): string | null {
  if (status === 0) {
    return 'Ensure the Spring Boot backend is running on http://localhost:8080 with MySQL connected.';
  }
  if (status === 404) {
    return 'The requested record or referenced entity may have been removed. Refresh the list or dropdown options.';
  }
  if (status === 400) {
    if (message === 'Validation failed') {
      return 'Review the highlighted fields below and correct any invalid inputs.';
    }
    return 'Check date formats, numeric IDs, and status values before retrying.';
  }
  if (status === 409) {
    if (message.startsWith('Duplicate venueCode')) {
      return 'Choose a unique venue code that is not already in use.';
    }
    if (message.startsWith('Duplicate eventCode')) {
      return 'Choose a unique event code that is not already in use.';
    }
    if (message.startsWith('Duplicate email')) {
      return 'Another speaker already uses this email address.';
    }
    if (message.includes('Capacity below an existing session')) {
      return 'Increase the venue capacity or lower the capacity of existing sessions booked here first.';
    }
    if (message.includes('Event ends before it starts')) {
      return 'Choose an end date on or after the start date.';
    }
    if (message.includes('Capacity below active registrations')) {
      return 'Keep event capacity at or above the current number of active registrations.';
    }
    if (message.startsWith('Sessions outside new dates:')) {
      return 'Keep every listed session inside the new date range, or reschedule those sessions first.';
    }
    if (
      message.includes('Use whole seconds') ||
      message.includes('Session end must follow start') ||
      message.includes('Session outside event dates')
    ) {
      return 'Ensure both local times fall within the event dates and the end time is strictly after the start time.';
    }
    if (message.includes('Cannot schedule in a closed event')) {
      return 'Select a DRAFT or PUBLISHED event to schedule a session.';
    }
    if (message.includes('Session exceeds venue capacity')) {
      return 'Lower the session capacity or pick a venue with a larger capacity.';
    }
    if (message.includes('Venue already booked')) {
      return 'This venue has an overlapping session across events. Choose a different time slot or venue.';
    }
    if (message.includes('Speaker already booked')) {
      return 'This speaker has an overlapping session across events. Choose a different time slot or speaker.';
    }
    if (message.includes('Cannot change registration event')) {
      return 'Keep the original event on existing registrations. Create a new registration for another event.';
    }
    if (message.includes('Registration requires a published event')) {
      return 'Only PUBLISHED events accept new or reactivated registrations.';
    }
    if (message.includes('Event is full')) {
      return 'Refresh seat availability or cancel an existing registration before adding a new attendee.';
    }
    if (message.includes('Email already registered for this event')) {
      return 'An active registration with this email already exists for this event.';
    }
    if (message.includes('Venue has sessions') || message.includes('Speaker has sessions')) {
      return 'Reassign or delete all linked sessions before deleting this record.';
    }
    if (message.includes('Event has sessions or registrations')) {
      return 'Events with sessions or registrations cannot be deleted. Cancel the event by updating its status to CANCELLED.';
    }
    if (message.includes('Cancel registration before deletion')) {
      return 'Cancel this active registration first; only CANCELLED registrations may be deleted.';
    }
    return 'Check unique codes, references, and scheduling or capacity rules, then try again.';
  }
  return null;
}

export function parseApiError(error: unknown, fallback = 'An unexpected error occurred.'): ParsedApiError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return {
        status: 0,
        message: 'Unable to reach StageDesk API server (http://localhost:8080/api).',
        guidance: inferGuidance(0, ''),
        fieldErrors: {},
        isConflict: false,
        isNotFound: false,
        isNetworkError: true,
      };
    }

    const body = (error.error && typeof error.error === 'object' ? error.error : {}) as ApiErrorBody;
    const message =
      (typeof body.message === 'string' && body.message.trim().length > 0
        ? body.message
        : typeof error.error === 'string' && error.error.trim().length > 0
          ? error.error
          : error.message) || fallback;

    const fieldErrors: Record<string, string> =
      body.fieldErrors && typeof body.fieldErrors === 'object' ? { ...body.fieldErrors } : {};

    return {
      status: error.status,
      message,
      guidance: inferGuidance(error.status, message),
      fieldErrors,
      isConflict: error.status === 409,
      isNotFound: error.status === 404,
      isNetworkError: false,
    };
  }

  return {
    status: 500,
    message: error instanceof Error ? error.message : fallback,
    guidance: null,
    fieldErrors: {},
    isConflict: false,
    isNotFound: false,
    isNetworkError: false,
  };
}

/**
 * Applies Spring Boot `fieldErrors` map directly onto matching Reactive Form controls.
 */
export function applyServerFieldErrors(
  form: FormGroup,
  fieldErrors: Record<string, string>,
): void {
  Object.entries(fieldErrors).forEach(([field, msg]) => {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: msg });
      control.markAsTouched();
    }
  });
}

/**
 * Focuses the first invalid form control inside the given root element for accessibility.
 */
export function focusFirstInvalidControl(root?: HTMLElement | null): void {
  const scope = root ?? document;
  queueMicrotask(() => {
    const el = scope.querySelector<HTMLElement>(
      '.sd-input--invalid, .sd-select--invalid, .sd-textarea--invalid, [aria-invalid="true"]',
    );
    el?.focus();
  });
}
