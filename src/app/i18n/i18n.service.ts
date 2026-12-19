import { Injectable, signal } from '@angular/core';
import { en } from './en';
import { ar } from './ar';
import { tr } from './tr';
import { de } from './de';

export type Lang = 'en' | 'ar' | 'tr' | 'de';

export const LANGUAGES: ReadonlyArray<{ code: Lang; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'de', label: 'Deutsch' },
];

const LANG_KEY = 'family-tree-app-lang';

const DICTS: Record<Lang, Record<string, string>> = { en, ar, tr, de };

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(readInitialLang());

  constructor() {
    applyDocument(this.lang());
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    localStorage.setItem(LANG_KEY, lang);
    applyDocument(lang);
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
  const stored = localStorage.getItem(LANG_KEY);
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
