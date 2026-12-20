import { Injectable, signal } from '@angular/core';
import { en } from './en';
import { ar } from './ar';
import { tr } from './tr';
import { de } from './de';
import { CONSENT_KEY, LANG_KEY } from '../config';

export type Lang = 'en' | 'ar' | 'tr' | 'de';

export const LANGUAGES: ReadonlyArray<{ code: Lang; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'de', label: 'Deutsch' },
];

const DICTS: Record<Lang, Record<string, string>> = { en, ar, tr, de };

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(readInitialLang());

  constructor() {
    applyDocument(this.lang());
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    this.persist();
    applyDocument(lang);
  }

  /** Stores the current language, but only once storage consent was given. */
  persist(): void {
    if (localStorage.getItem(CONSENT_KEY) === 'accepted') {
      localStorage.setItem(LANG_KEY, this.lang());
    }
  }

  t(key: string, params?: Record<string, string | number>): string {
    const lang = this.lang();
    let text = DICTS[lang][key] ?? DICTS.en[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  }
}

function readInitialLang(): Lang {
  // The saved language is only read back if the user consented to storage.
  const stored = localStorage.getItem(CONSENT_KEY) === 'accepted' ? localStorage.getItem(LANG_KEY) : null;
  if (stored === 'en' || stored === 'ar' || stored === 'tr' || stored === 'de') {
    return stored;
  }
  return 'en';
}

function applyDocument(lang: Lang): void {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
