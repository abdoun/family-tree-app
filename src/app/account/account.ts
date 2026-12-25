import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../auth.service';
import { ApiService } from '../api.service';
import { extractApiError } from '../error';
import { I18n } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';

@Component({
  imports: [FormsModule, TranslatePipe],
  selector: 'app-account',
  templateUrl: './account.html',
  styleUrl: './account.css',
})
export class Account {
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private router = inject(Router);
  private i18n = inject(I18n);
  private cd = inject(ChangeDetectorRef);

  password = '';
  deleting = false;
  error: string | null = null;

  get user() {
    return this.auth.currentUser();
  }

  get isSuper(): boolean {
    return this.user?.role === 'super';
  }

  roleBadge(role: string): string {
    if (role === 'super') {
      return 'badge bg-amber-100 text-amber-800';
    }
    if (role === 'editor') {
      return 'badge bg-emerald-100 text-emerald-800';
    }
    return 'badge bg-stone-200 text-stone-700';
  }

  familyLabel(): string {
    const user = this.user;
    if (!user) {
      return '—';
    }
    if (user.family?.name) {
      return user.family.name;
    }
    return user.family_id ? `#${user.family_id}` : '—';
  }

  async deleteAccount(): Promise<void> {
    this.error = null;
    if (!this.password) {
      this.error = this.i18n.t('account.passwordRequired');
      return;
    }
    if (!window.confirm(this.i18n.t('account.deleteConfirm'))) {
      return;
    }
    this.deleting = true;
    try {
      await this.api.delete('/me', { password: this.password });
      this.auth.clearSession();
      await this.router.navigate(['/login']);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.deleting = false;
      this.cd.detectChanges();
    }
  }
}
