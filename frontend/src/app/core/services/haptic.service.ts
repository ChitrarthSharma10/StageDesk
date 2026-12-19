import { Injectable } from '@angular/core';

/**
 * Progressive native haptic feedback service.
 * Uses feature-detected `navigator.vibrate()` with 6–10ms micro-pulses
 * and safely no-ops on unsupported desktop browsers or reduced-motion settings.
 */
@Injectable({ providedIn: 'root' })
export class HapticService {
  private readonly reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  private canVibrate(): boolean {
    if (this.reducedMotionQuery?.matches) {
      return false;
    }
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  /** Subtle 6ms detent tick for chip toggles and scroll-snap boundaries. */
  tick(): void {
    if (this.canVibrate()) {
      try {
        navigator.vibrate(6);
      } catch {
        // Safely ignore browsers that block vibration without user gesture
      }
    }
  }

  /** Tactile 8ms pulse for drawer/modal open/close transitions. */
  impact(): void {
    if (this.canVibrate()) {
      try {
        navigator.vibrate(8);
      } catch {
        // Safe no-op
      }
    }
  }

  /** Crisp 10ms confirmation pulse for primary submissions and saves. */
  confirm(): void {
    if (this.canVibrate()) {
      try {
        navigator.vibrate(10);
      } catch {
        // Safe no-op
      }
    }
  }

  /** Short double-pulse for conflict/error feedback. */
  error(): void {
    if (this.canVibrate()) {
      try {
        navigator.vibrate([8, 30, 8]);
      } catch {
        // Safe no-op
      }
    }
  }
}
