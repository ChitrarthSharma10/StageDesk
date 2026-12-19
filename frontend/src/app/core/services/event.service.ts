import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EventRequest, EventResponse, EventStatus } from '../models/api.models';

export interface EventFilterParams {
  search?: string;
  status?: EventStatus | '';
}

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/events`;

  readonly loading = signal(false);

  getAll(filters?: EventFilterParams): Observable<EventResponse[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim().length > 0) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    this.loading.set(true);
    return this.http
      .get<EventResponse[]>(this.url, { params })
      .pipe(finalize(() => this.loading.set(false)));
  }

  getById(id: number): Observable<EventResponse> {
    this.loading.set(true);
    return this.http
      .get<EventResponse>(`${this.url}/${id}`)
      .pipe(finalize(() => this.loading.set(false)));
  }

  create(payload: EventRequest): Observable<EventResponse> {
    return this.http.post<EventResponse>(this.url, payload);
  }

  update(id: number, payload: EventRequest): Observable<EventResponse> {
    return this.http.put<EventResponse>(`${this.url}/${id}`, payload);
  }

  /** Cancels an event by sending a full PUT preserving all unchanged optional values. */
  cancel(event: EventResponse): Observable<EventResponse> {
    const payload: EventRequest = {
      eventCode: event.eventCode,
      eventName: event.eventName,
      eventType: event.eventType,
      startDate: event.startDate,
      endDate: event.endDate,
      description: event.description,
      eventCapacity: event.eventCapacity,
      eventStatus: 'CANCELLED',
    };
    return this.update(event.eventId, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
