import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from './config';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  get<T>(path: string): Promise<T> {
    return firstValueFrom(this.http.get<T>(apiUrl(path)));
  }

  post<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.post<T>(apiUrl(path), body));
  }

  put<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.put<T>(apiUrl(path), body));
  }

  patch<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.patch<T>(apiUrl(path), body));
  }

  delete(path: string, body?: unknown): Promise<unknown> {
    const options = body === undefined ? undefined : { body };
    return firstValueFrom(this.http.delete(apiUrl(path), options));
  }

  /** Fetches a list endpoint (resource collection or paginated envelope). */
  async getAll<T>(path: string): Promise<T[]> {
    const res = await this.get<T[] | { data?: T[] }>(path);
    return Array.isArray(res) ? res : (res.data ?? []);
  }

  /** Fetches a single resource, unwrapping the `data` envelope when present. */
  async getOne<T>(path: string): Promise<T> {
    const res = await this.get<T | { data: T }>(path);
    if (res && typeof res === 'object' && 'data' in (res as object)) {
      return (res as { data: T }).data;
    }
    return res as T;
  }
}
