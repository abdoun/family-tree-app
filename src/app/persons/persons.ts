import { ChangeDetectorRef, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { extractApiError } from '../error';
import { AuthService } from '../auth.service';
import { I18n } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { Icon } from '../shared/icon';
import { downloadCsv, fileStamp } from '../shared/export';
import type { Family, Person } from '../models';

@Component({
  imports: [RouterLink, FormsModule, TranslatePipe, Icon],
  selector: 'app-persons',
  templateUrl: './persons.html',
  styleUrl: './persons.css',
})
export class Persons {
  all: Person[] = [];
  filtered: Person[] = [];
  persons: Person[] = [];
  families: Family[] = [];
  loading = true;
  error: string | null = null;
  canCreate = false;

  search = '';
  familyFilter: number | null = null;
  genderFilter: '' | 'm' | 'f' = '';
  statusFilter: '' | 'alive' | 'dead' = '';
  sortBy: 'born_date' | 'name' = 'born_date';
  sortDir: 'asc' | 'desc' = 'asc';
  page = 1;
  readonly perPage = 15;
  meta = { current_page: 1, last_page: 1, per_page: 15, total: 0 };

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private cd: ChangeDetectorRef,
    private i18n: I18n,
  ) {
    void this.init();
  }

  get currentUser() {
    return this.auth.currentUser();
  }

  canEdit(_person: Person): boolean {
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

  async init(): Promise<void> {
    try {
      this.families = await this.api.getAll<Family>('/families');
    } catch {
      this.families = [];
    }
    const user = this.currentUser;
    this.canCreate = !!user && (user.role === 'editor' || user.role === 'super');
    await this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      this.all = await this.api.getAllPages<Person>('/persons');
      this.applyFilter(false);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }

  applyFilter(resetPage = true): void {
    if (resetPage) this.page = 1;
    const q = this.search.trim().toLowerCase();
    this.filtered = this.all.filter((p) => {
      if (this.familyFilter !== null && p.family_id !== this.familyFilter) return false;
      if (this.genderFilter && p.gender !== this.genderFilter) return false;
      if (this.statusFilter === 'alive' && !this.isAlive(p)) return false;
      if (this.statusFilter === 'dead' && this.isAlive(p)) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
    const dir = this.sortDir === 'asc' ? 1 : -1;
    this.filtered.sort((a, b) => {
      if (this.sortBy === 'name') return a.name.localeCompare(b.name) * dir;
      const ad = a.born_date ?? '';
      const bd = b.born_date ?? '';
      if (!ad && !bd) return a.name.localeCompare(b.name) * dir;
      if (!ad) return 1;
      if (!bd) return -1;
      return ad.localeCompare(bd) * dir || a.name.localeCompare(b.name) * dir;
    });
    const total = this.filtered.length;
    const last = Math.max(1, Math.ceil(total / this.perPage));
    this.page = Math.min(this.page, last);
    this.meta = { current_page: this.page, last_page: last, per_page: this.perPage, total };
    const start = (this.page - 1) * this.perPage;
    this.persons = this.filtered.slice(start, start + this.perPage);
    this.cd.detectChanges();
  }

  clearFilter(): void {
    this.search = '';
    this.familyFilter = null;
    this.genderFilter = '';
    this.statusFilter = '';
    this.sortBy = 'born_date';
    this.sortDir = 'asc';
    this.applyFilter();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.meta.last_page) return;
    this.page = page;
    this.applyFilter(false);
  }

  get pages(): number[] {
    const last = this.meta.last_page;
    const current = this.meta.current_page;
    const start = Math.max(1, current - 2);
    const end = Math.min(last, current + 2);
    const out: number[] = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }

  async remove(person: Person): Promise<void> {
    if (!window.confirm(this.i18n.t('persons.deleteConfirm', { name: person.name }))) return;
    try {
      await this.api.delete(`/persons/${person.id}`);
      await this.load();
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
      this.cd.detectChanges();
    }
  }

  familyName(id: number): string {
    return this.families.find((f) => f.id === id)?.name ?? `#${id}`;
  }

  exportCsv(): void {
    const headers = [
      this.i18n.t('export.name'),
      this.i18n.t('export.family'),
      this.i18n.t('export.father'),
      this.i18n.t('export.gender'),
      this.i18n.t('export.status'),
      this.i18n.t('export.born'),
      this.i18n.t('export.died'),
      this.i18n.t('export.spouse'),
      this.i18n.t('export.notes'),
    ];
    const rows = this.filtered.map((p) => [
      p.name,
      this.familyName(p.family_id),
      p.parent?.name ?? '',
      p.gender === 'f' ? this.i18n.t('common.female') : this.i18n.t('common.male'),
      this.isAlive(p) ? '' : this.i18n.t('export.deceased'),
      p.born_date ?? '',
      p.died_date ?? '',
      p.spouse_name ?? '',
      p.notes ?? '',
    ]);
    downloadCsv(`persons-${fileStamp()}.csv`, headers, rows);
  }
}
