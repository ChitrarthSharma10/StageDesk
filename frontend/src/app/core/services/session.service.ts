import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionRequest, SessionResponse } from '../models/api.models';

export interface SessionFilterParams {
  eventId?: number | null;
  venueId?: number | null;
  speakerId?: number | null;
  date?: string | null; // YYYY-MM-DD
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/sessions`;

  readonly loading = signal(false);

  getAll(filters?: SessionFilterParams): Observable<SessionResponse[]> {
    let params = new HttpParams();
    if (filters?.eventId) {
      params = params.set('eventId', String(filters.eventId));
    }
    if (filters?.venueId) {
      params = params.set('venueId', String(filters.venueId));
    }
    if (filters?.speakerId) {
      params = params.set('speakerId', String(filters.speakerId));
    }
    if (filters?.date && filters.date.trim().length > 0) {
      params = params.set('date', filters.date.trim());
    }
    this.loading.set(true);
    return this.http
      .get<SessionResponse[]>(this.url, { params })
      .pipe(finalize(() => this.loading.set(false)));
  }

  getById(id: number): Observable<SessionResponse> {
    this.loading.set(true);
    return this.http
      .get<SessionResponse>(`${this.url}/${id}`)
      .pipe(finalize(() => this.loading.set(false)));
  }

  create(payload: SessionRequest): Observable<SessionResponse> {
    return this.http.post<SessionResponse>(this.url, payload);
  }

  update(id: number, payload: SessionRequest): Observable<SessionResponse> {
    return this.http.put<SessionResponse>(`${this.url}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
