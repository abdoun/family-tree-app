import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../api.service';
import { extractApiError } from '../error';
import { AuthService } from '../auth.service';
import { I18n } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { Icon } from '../shared/icon';
import type { Family, Person } from '../models';

@Component({
  imports: [RouterLink, TranslatePipe, Icon],
  selector: 'app-persons',
  templateUrl: './persons.html',
  styleUrl: './persons.css',
})
export class Persons {
  persons: Person[] = [];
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

  canEdit(person: Person): boolean {
    const user = this.currentUser;
    return !!user && (user.role === 'editor' || user.role === 'super');
  }

  canDelete(person: Person): boolean {
    return this.canEdit(person);
  }

  genderBadge(gender: string): string {
    return gender === 'f'
      ? 'badge bg-rose-100 text-rose-700'
      : 'badge bg-sky-100 text-sky-700';
  }

  isAlive(person: Person): boolean {
    return !person.died_date && !!person.status;
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      this.persons = await this.api.getAll<Person>('/persons');
      this.families = await this.api.getAll<Family>('/families');
      const user = this.currentUser;
      this.canCreate = !!user && (user.role === 'editor' || user.role === 'super');
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }

  async remove(person: Person): Promise<void> {
    if (!window.confirm(this.i18n.t('persons.deleteConfirm', { name: person.name }))) {
      return;
    }
    try {
      await this.api.delete(`/persons/${person.id}`);
      await this.load();
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    }
  }

  familyName(id: number): string {
    return this.families.find((f) => f.id === id)?.name ?? `#${id}`;
  }
}
