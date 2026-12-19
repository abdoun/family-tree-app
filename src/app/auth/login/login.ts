import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../auth.service';
import { extractApiError } from '../../error';
import { Logo } from '../../shared/logo';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';

@Component({
  imports: [FormsModule, RouterLink, Logo, TranslatePipe],
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private i18n = inject(I18n);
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
    this.loading = true;
    try {
      await this.auth.login(this.email, this.password);
      await this.router.navigate(['/tree']);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.loading = false;
    }
  }
}
