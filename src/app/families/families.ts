import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../api.service';
import { extractApiError } from '../error';
import { AuthService } from '../auth.service';
import { I18n } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { Icon } from '../shared/icon';
import type { Family } from '../models';

@Component({
  imports: [RouterLink, TranslatePipe, Icon],
  selector: 'app-families',
  templateUrl: './families.html',
  styleUrl: './families.css',
})
export class Families {
  families: Family[] = [];
  loading = true;
  error: string | null = null;
  canCreate = false;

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

  canEdit(family: Family): boolean {
    const user = this.currentUser;
    return !!user && user.role === 'super' && family.owner_id === user.id;
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      this.families = await this.api.getAll<Family>('/families');
      this.canCreate = this.currentUser?.role === 'super';
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }

  async remove(family: Family): Promise<void> {
    if (!window.confirm(this.i18n.t('families.deleteConfirm', { name: family.name }))) {
      return;
    }
    try {
      await this.api.delete(`/families/${family.id}`);
      await this.load();
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    }
  }
}
