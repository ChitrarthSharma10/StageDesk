import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/dashboard`;

  readonly loading = signal(false);

  getSummary(): Observable<DashboardResponse> {
    this.loading.set(true);
    return this.http
      .get<DashboardResponse>(this.url)
      .pipe(finalize(() => this.loading.set(false)));
  }
}
