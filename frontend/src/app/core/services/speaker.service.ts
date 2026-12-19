import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SpeakerRequest, SpeakerResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class SpeakerService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/speakers`;

  readonly loading = signal(false);

  getAll(search?: string): Observable<SpeakerResponse[]> {
    let params = new HttpParams();
    if (search && search.trim().length > 0) {
      params = params.set('search', search.trim());
    }
    this.loading.set(true);
    return this.http
      .get<SpeakerResponse[]>(this.url, { params })
      .pipe(finalize(() => this.loading.set(false)));
  }

  getById(id: number): Observable<SpeakerResponse> {
    this.loading.set(true);
    return this.http
      .get<SpeakerResponse>(`${this.url}/${id}`)
      .pipe(finalize(() => this.loading.set(false)));
  }

  create(payload: SpeakerRequest): Observable<SpeakerResponse> {
    return this.http.post<SpeakerResponse>(this.url, payload);
  }

  update(id: number, payload: SpeakerRequest): Observable<SpeakerResponse> {
    return this.http.put<SpeakerResponse>(`${this.url}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
