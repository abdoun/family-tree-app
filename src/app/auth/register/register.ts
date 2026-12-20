import { Component, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../auth.service';
import { extractApiError } from '../../error';
import { Logo } from '../../shared/logo';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { Captcha } from '../../shared/captcha';

@Component({
  imports: [FormsModule, RouterLink, Logo, TranslatePipe, Captcha],
  selector: 'app-register',
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);
  private i18n = inject(I18n);
  private captcha = viewChild(Captcha);

  name = '';
  email = '';
  password = '';
  password_confirmation = '';
  error: string | null = null;
  loading = false;

  async submit(): Promise<void> {
    this.error = null;
    if (!this.name || !this.email || !this.password || !this.password_confirmation) {
      this.error = this.i18n.t('auth.allFieldsRequired');
      return;
    }
    if (this.password.length < 8) {
      this.error = this.i18n.t('auth.passwordMin');
      return;
    }
    if (this.password !== this.password_confirmation) {
      this.error = this.i18n.t('auth.passwordsMismatch');
      return;
    }
    const captcha = this.captcha();
    if (!captcha || !captcha.challengeId || !captcha.answer.trim()) {
      this.error = this.i18n.t('captcha.incorrect');
      return;
    }
    this.loading = true;
    try {
      await this.auth.register({
        name: this.name,
        email: this.email,
        password: this.password,
        password_confirmation: this.password_confirmation,
        captcha_id: captcha.challengeId,
        captcha_answer: captcha.answer,
      });
      await this.router.navigate(['/login'], { queryParams: { registered: '1' } });
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
      this.captcha()?.refresh();
    } finally {
      this.loading = false;
    }
  }
}
