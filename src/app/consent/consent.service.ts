import { Injectable, signal } from '@angular/core';
import { CONSENT_KEY, LANG_KEY } from '../config';

export type ConsentChoice = 'accepted' | 'declined';

/**
 * Remembers whether the user allowed optional browser storage (currently the
 * language preference). The login token is strictly necessary and exempt.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  readonly choice = signal<ConsentChoice | null>(readConsent());

  accept(): void {
    this.choice.set('accepted');
    localStorage.setItem(CONSENT_KEY, 'accepted');
  }

  decline(): void {
    this.choice.set('declined');
    localStorage.setItem(CONSENT_KEY, 'declined');
    localStorage.removeItem(LANG_KEY);
  }
}

function readConsent(): ConsentChoice | null {
  const stored = localStorage.getItem(CONSENT_KEY);
  return stored === 'accepted' || stored === 'declined' ? stored : null;
}
