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

  /** Fetches a paginated endpoint and returns data + meta. */
  async getPage<T>(path: string, params: Record<string, string | number | null | undefined> = {}): Promise<Paginated<T>> {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== null && v !== undefined && v !== '') search.set(k, String(v));
    }
    const qs = search.toString();
    const res = await this.get<any>(qs ? `${path}?${qs}` : path);
    const data = Array.isArray(res) ? res : (res.data ?? []);
    const meta = res?.meta ?? { current_page: 1, last_page: 1, per_page: data.length || 15, total: data.length };
    return { data, meta };
  }

  /** Fetches all pages from a paginated endpoint. */
  async getAllPages<T>(path: string, params: Record<string, string | number | null | undefined> = {}): Promise<T[]> {
    const first = await this.getPage<T>(path, { ...params, page: 1 });
    const items = [...first.data];
    for (let p = 2; p <= first.meta.last_page; p++) {
      const next = await this.getPage<T>(path, { ...params, page: p });
      items.push(...next.data);
    }
    return items;
  }
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}
