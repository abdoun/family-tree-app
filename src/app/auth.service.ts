import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { apiUrl, TOKEN_KEY, USER_KEY } from './config';
import type { User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private token: string | null = localStorage.getItem(TOKEN_KEY);
  readonly user = signal<User | null>(null);

  isAuthenticated(): boolean {
    return this.token !== null;
  }

  currentUser(): User | null {
    return this.user();
  }

  get accessToken(): string | null {
    return this.token;
  }

  async init(): Promise<void> {
    if (!this.token) {
      return;
    }
    try {
      const res = await firstValueFrom(
        this.http.get<User | { data: User }>(apiUrl('/me')),
      );
      const user = (res as { data?: User }).data ?? (res as User);
      this.setUser(user);
    } catch {
      this.clearSession();
    }
  }

  async login(email: string, password: string, captchaId: string, captchaAnswer: string): Promise<User> {
    const res = await firstValueFrom(
      this.http.post<{ token: string; user: User }>(apiUrl('/login'), {
        email,
        password,
        captcha_id: captchaId,
        captcha_answer: captchaAnswer,
      }),
    );
    this.setToken(res.token);
    this.setUser(res.user);
    return res.user;
  }

  async register(input: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    captcha_id: string;
    captcha_answer: string;
  }): Promise<void> {
    await firstValueFrom(this.http.post<User>(apiUrl('/register'), input));
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(apiUrl('/logout'), null));
    } catch {
      // Ignore network errors during logout.
    }
    this.clearSession();
  }

  private setToken(token: string): void {
    this.token = token;
    localStorage.setItem(TOKEN_KEY, token);
  }

  private setUser(user: User): void {
    this.user.set(user);
  }

  clearSession(): void {
    this.token = null;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.user.set(null);
  }
}
