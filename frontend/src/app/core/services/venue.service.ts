import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { VenueRequest, VenueResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class VenueService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/venues`;

  readonly loading = signal(false);

  getAll(search?: string): Observable<VenueResponse[]> {
    let params = new HttpParams();
    if (search && search.trim().length > 0) {
      params = params.set('search', search.trim());
    }
    this.loading.set(true);
    return this.http
      .get<VenueResponse[]>(this.url, { params })
      .pipe(finalize(() => this.loading.set(false)));
  }

  getById(id: number): Observable<VenueResponse> {
    this.loading.set(true);
    return this.http
      .get<VenueResponse>(`${this.url}/${id}`)
      .pipe(finalize(() => this.loading.set(false)));
  }

  create(payload: VenueRequest): Observable<VenueResponse> {
    return this.http.post<VenueResponse>(this.url, payload);
  }

  update(id: number, payload: VenueRequest): Observable<VenueResponse> {
    return this.http.put<VenueResponse>(`${this.url}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
