import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from './consent.service';
import { I18n } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';

@Component({
  imports: [RouterLink, TranslatePipe],
  selector: 'app-consent-banner',
  template: `
    @if (choice() === null) {
      <div class="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-3 text-sm text-stone-600">
          <p class="min-w-0 flex-1">
            {{ 'consent.text' | t }}
            <a class="font-medium text-emerald-700 hover:underline" routerLink="/privacy">{{ 'demo.privacyNotes' | t }}</a>
          </p>
          <button class="btn btn-primary btn-sm" type="button" (click)="accept()">{{ 'consent.accept' | t }}</button>
          <button class="btn btn-secondary btn-sm" type="button" (click)="decline()">{{ 'consent.decline' | t }}</button>
        </div>
      </div>
    }
  `,
})
export class ConsentBanner {
  private consent = inject(ConsentService);
  private i18n = inject(I18n);
  protected readonly choice = this.consent.choice;

  protected accept(): void {
    this.consent.accept();
    this.i18n.persist();
  }

  protected decline(): void {
    this.consent.decline();
  }
}
