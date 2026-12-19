import { Injectable, inject, signal } from '@angular/core';
import { HapticService } from './haptic.service';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: number;
  variant: ToastVariant;
  title: string;
  detail?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly haptic = inject(HapticService);
  private nextId = 1;
  private readonly _toasts = signal<ToastMessage[]>([]);
  readonly toasts = this._toasts.asReadonly();

  show(variant: ToastVariant, title: string, detail?: string, durationMs = 5200): number {
    const id = this.nextId++;
    this._toasts.update((list) => [...list.slice(-3), { id, variant, title, detail }]);

    if (variant === 'error' || variant === 'warning') {
      this.haptic.error();
    } else if (variant === 'success') {
      this.haptic.confirm();
    }

    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
    return id;
  }

  success(title: string, detail?: string): void {
    this.show('success', title, detail, 4200);
  }

  error(title: string, detail?: string): void {
    this.show('error', title, detail, 7000);
  }

  warning(title: string, detail?: string): void {
    this.show('warning', title, detail, 6000);
  }

  info(title: string, detail?: string): void {
    this.show('info', title, detail, 4200);
  }

  dismiss(id: number): void {
    this._toasts.update((list) => list.filter((item) => item.id !== id));
  }
}
