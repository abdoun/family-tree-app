import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../api.service';
import { extractApiError } from '../error';
import { AuthService } from '../auth.service';
import { I18n } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { Icon } from '../shared/icon';
import type { Family, User } from '../models';

@Component({
  imports: [RouterLink, TranslatePipe, Icon],
  selector: 'app-users',
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users {
  users: User[] = [];
  families: Family[] = [];
  loading = true;
  error: string | null = null;

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private cd: ChangeDetectorRef,
    private i18n: I18n,
  ) {
    void this.load();
  }

  get currentUser() {
    return this.auth.currentUser();
  }

  isSelf(user: User): boolean {
    return !!this.currentUser && this.currentUser.id === user.id;
  }

  isSuperUser(user: User): boolean {
    return user.role === 'super';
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

  familyName(user: User): string {
    if (user.family?.name) {
      return user.family.name;
    }
    if (user.family_id) {
      return this.families.find((f) => f.id === user.family_id)?.name ?? `#${user.family_id}`;
    }
    return '—';
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      this.users = await this.api.getAll<User>('/users');
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
    try {
      this.families = await this.api.getAll<Family>('/families');
      this.cd.detectChanges();
    } catch {
      // Keep the fallback id label if families cannot be loaded.
    }
  }

  async remove(user: User): Promise<void> {
    if (this.isSelf(user) || this.isSuperUser(user)) {
      return;
    }
    if (!window.confirm(this.i18n.t('users.deleteConfirm', { name: user.name }))) {
      return;
    }
    try {
      await this.api.delete(`/users/${user.id}`);
      await this.load();
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    }
  }
}
