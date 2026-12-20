import { Component, inject, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../auth.service';
import { extractApiError } from '../../error';
import { Logo } from '../../shared/logo';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { Captcha } from '../../shared/captcha';

@Component({
  imports: [FormsModule, RouterLink, Logo, TranslatePipe, Captcha],
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private i18n = inject(I18n);
  private captcha = viewChild(Captcha);

  protected readonly justRegistered = this.route.snapshot.queryParamMap.get('registered') === '1';
  email = '';
  password = '';
  error: string | null = null;
  loading = false;

  async submit(): Promise<void> {
    this.error = null;
    if (!this.email || !this.password) {
      this.error = this.i18n.t('auth.emailPasswordRequired');
      return;
    }
    const captcha = this.captcha();
    if (!captcha || !captcha.challengeId || !captcha.answer.trim()) {
      this.error = this.i18n.t('captcha.incorrect');
      return;
    }
    this.loading = true;
    try {
      await this.auth.login(this.email, this.password, captcha.challengeId, captcha.answer);
      await this.router.navigate(['/tree']);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
      this.captcha()?.refresh();
    } finally {
      this.loading = false;
    }
  }
}
