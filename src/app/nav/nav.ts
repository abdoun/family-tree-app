import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../auth.service';
import { Logo } from '../shared/logo';
import { I18n, LANGUAGES, type Lang } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import type { Role } from '../models';

@Component({
  imports: [RouterLink, RouterLinkActive, Logo, TranslatePipe],
  selector: 'app-nav',
  templateUrl: './nav.html',
  styleUrl: './nav.css',
})
export class Nav {
  private auth = inject(AuthService);
  private router = inject(Router);
  private i18n = inject(I18n);

  protected readonly languages = LANGUAGES;
  protected readonly lang = this.i18n.lang;

  protected get currentUser() {
    return this.auth.currentUser();
  }

  protected get isSuper(): boolean {
    return this.currentUser?.role === 'super';
  }

  protected roleBadgeClass(role: Role): string {
    switch (role) {
      case 'super':
        return 'badge bg-amber-100 text-amber-800';
      case 'editor':
        return 'badge bg-emerald-100 text-emerald-800';
      default:
        return 'badge bg-stone-200 text-stone-700';
    }
  }

  protected onLangChange(event: Event): void {
    this.i18n.setLang((event.target as HTMLSelectElement).value as Lang);
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigate(['/login']);
  }
}
