import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { TranslatePipe } from '../i18n/translate.pipe';

interface CaptchaChallenge {
  id: string;
  image: string;
}

/**
 * Server-issued image captcha. The API validates the answer when the form is
 * submitted; this component only displays the challenge and collects the input.
 */
@Component({
  imports: [FormsModule, TranslatePipe],
  selector: 'app-captcha',
  template: `
    <div class="flex flex-col gap-1.5">
      <span class="text-sm font-medium text-stone-700">{{ 'captcha.label' | t }}</span>
      <div class="flex items-center gap-2">
        @if (image) {
          <img
            class="h-14 w-auto rounded-lg border border-stone-300 bg-stone-50"
            [src]="image"
            [alt]="'captcha.label' | t"
          />
        } @else {
          <div
            class="flex h-14 w-[180px] items-center justify-center rounded-lg border border-stone-300 bg-stone-50 text-xs text-stone-400"
          >
            {{ (loading ? 'captcha.loading' : 'captcha.unavailable') | t }}
          </div>
        }
        <button type="button" class="btn btn-secondary btn-sm" (click)="refresh()">
          {{ 'captcha.refresh' | t }}
        </button>
      </div>
      <input
        class="input"
        type="text"
        name="captchaAnswer"
        [(ngModel)]="answer"
        [placeholder]="'captcha.placeholder' | t"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
      />
    </div>
  `,
})
export class Captcha {
  private api = inject(ApiService);
  private cd = inject(ChangeDetectorRef);

  challengeId = '';
  answer = '';
  image: string | null = null;
  loading = false;

  constructor() {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    this.answer = '';
    this.challengeId = '';
    this.image = null;
    this.loading = true;
    try {
      const challenge = await this.api.get<CaptchaChallenge>('/captcha');
      this.challengeId = challenge.id;
      this.image = challenge.image;
    } catch {
      // Leave the challenge empty; the parent form refuses to submit.
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }
}
