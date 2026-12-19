import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  RegistrationRequest,
  RegistrationResponse,
  RegistrationStatus,
} from '../models/api.models';

export interface RegistrationFilterParams {
  eventId?: number | null;
  status?: RegistrationStatus | '';
  search?: string;
}

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/registrations`;

  readonly loading = signal(false);

  getAll(filters?: RegistrationFilterParams): Observable<RegistrationResponse[]> {
    let params = new HttpParams();
    if (filters?.eventId) {
      params = params.set('eventId', String(filters.eventId));
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.search && filters.search.trim().length > 0) {
      params = params.set('search', filters.search.trim());
    }
    this.loading.set(true);
    return this.http
      .get<RegistrationResponse[]>(this.url, { params })
      .pipe(finalize(() => this.loading.set(false)));
  }

  getById(id: number): Observable<RegistrationResponse> {
    this.loading.set(true);
    return this.http
      .get<RegistrationResponse>(`${this.url}/${id}`)
      .pipe(finalize(() => this.loading.set(false)));
  }

  create(payload: RegistrationRequest): Observable<RegistrationResponse> {
    return this.http.post<RegistrationResponse>(this.url, payload);
  }

  update(id: number, payload: RegistrationRequest): Observable<RegistrationResponse> {
    return this.http.put<RegistrationResponse>(`${this.url}/${id}`, payload);
  }

  /** Cancels or reactivates a registration via full PUT preserving all fields. */
  setStatus(
    registration: RegistrationResponse,
    registrationStatus: RegistrationStatus,
  ): Observable<RegistrationResponse> {
    const payload: RegistrationRequest = {
      eventId: registration.eventId,
      attendeeName: registration.attendeeName,
      attendeeEmail: registration.attendeeEmail,
      phone: registration.phone,
      registrationDate: registration.registrationDate,
      registrationStatus,
      sessionSelection: registration.sessionSelection,
    };
    return this.update(registration.registrationId, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
