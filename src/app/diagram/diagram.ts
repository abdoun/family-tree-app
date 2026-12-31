import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { ApiService } from '../api.service';
import { extractApiError } from '../error';
import { AuthService } from '../auth.service';
import { I18n } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { Icon } from '../shared/icon';
import { ParentPicker } from '../shared/parent-picker';
import { buildLineage, type LineageData } from '../shared/lineage';
import { downloadTreePdf, fileStamp, pdfLabels } from '../shared/export';
import type { Family, Person } from '../models';

type Gender = 'm' | 'f';

@Component({
  imports: [FormsModule, NgTemplateOutlet, TranslatePipe, Icon, ParentPicker],
  selector: 'app-diagram',
  templateUrl: './diagram.html',
  styleUrl: './diagram.css',
})
export class Diagram {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private i18n = inject(I18n);
  private cd = inject(ChangeDetectorRef);

  families: Family[] = [];
  familyId: number | null = null;
  roots: Person[] = [];
  allPersons: Person[] = [];
  loading = true;
  error: string | null = null;
  private lineage: LineageData = { order: [], labels: new Map() };

  // Person dialog state
  pickerOpen = false;
  dialogOpen = false;
  dialogPerson: Person | null = null;
  dialogTitleKey = 'personDialog.newTitle';
  name = '';
  gender: Gender = 'm';
  status = true;

  get deceased(): boolean { return !this.status; }
  set deceased(v: boolean) { this.status = !v; }
  bornDate = '';
  diedDate = '';
  spouseName = '';
  notes = '';
  parentId: number | null = null;
  saving = false;
  dialogError: string | null = null;

  constructor() {
    void this.load();
  }

  get canEdit(): boolean {
    const role = this.auth.currentUser()?.role;
    return role === 'editor' || role === 'super';
  }

  isAlive(person: Person): boolean {
    return !person.died_date && !!person.status;
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      this.families = await this.api.getAll<Family>('/families');
      if (this.familyId === null && this.families.length > 0) {
        this.familyId = this.families[0].id;
      }
      if (this.familyId !== null) {
        await this.loadTree();
      }
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }

  async loadTree(): Promise<void> {
    if (this.familyId === null) {
      return;
    }
    this.loading = true;
    this.error = null;
    try {
      this.roots = await this.api.getAll<Person>(`/families/${this.familyId}/tree`);
      this.allPersons = [];
      this.collect(this.roots);
      this.lineage = buildLineage(this.roots);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }

  private collect(persons: Person[]): void {
    for (const person of persons) {
      this.allPersons.push(person);
      if (person.children && person.children.length > 0) {
        this.collect(person.children);
      }
    }
  }

  onFamilyChange(): void {
    void this.loadTree();
  }

  exportPdf(): void {
    const family = this.families.find((f) => f.id === this.familyId);
    downloadTreePdf(
      `family-diagram-${fileStamp()}.pdf`,
      this.i18n.t('export.titleDiagram'),
      family?.name ?? '',
      this.roots,
      this.i18n.lang() === 'ar' ? 'rtl' : 'ltr',
      pdfLabels(this.i18n),
    );
  }

  parentLabel(): string {
    return this.parentId === null
      ? this.i18n.t('parentPicker.none')
      : (this.lineage.labels.get(this.parentId) ?? `#${this.parentId}`);
  }

  openParentPicker(): void {
    this.pickerOpen = true;
  }

  closeParentPicker(): void {
    this.pickerOpen = false;
  }

  onParentPicked(id: number | null): void {
    this.parentId = id;
    this.pickerOpen = false;
    this.cd.detectChanges();
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .map((part) => part.charAt(0))
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  avatarClass(gender: string): string {
    const base =
      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold';
    return gender === 'f' ? `${base} bg-rose-100 text-rose-700` : `${base} bg-sky-100 text-sky-700`;
  }

  openAddRoot(): void {
    this.resetDialog();
    this.dialogTitleKey = 'personDialog.newTitle';
    this.parentId = null;
    this.dialogOpen = true;
  }

  openAddChild(person: Person): void {
    this.resetDialog();
    this.dialogTitleKey = 'personDialog.childTitle';
    this.parentId = person.id;
    this.dialogOpen = true;
  }

  openEdit(person: Person): void {
    this.resetDialog();
    this.dialogPerson = person;
    this.dialogTitleKey = 'personDialog.editTitle';
    this.name = person.name;
    this.gender = person.gender;
    this.status = !!person.status;
    this.bornDate = person.born_date ?? '';
    this.diedDate = person.died_date ?? '';
    this.spouseName = person.spouse_name ?? '';
    this.notes = person.notes ?? '';
    this.parentId = person.parent_id;
    this.dialogOpen = true;
  }

  private resetDialog(): void {
    this.dialogPerson = null;
    this.dialogError = null;
    this.saving = false;
    this.name = '';
    this.gender = 'm';
    this.status = true;
    this.bornDate = '';
    this.diedDate = '';
    this.spouseName = '';
    this.notes = '';
    this.parentId = null;
  }

  closeDialog(): void {
    this.dialogOpen = false;
  }

  async save(): Promise<void> {
    this.dialogError = null;
    if (!this.name) {
      this.dialogError = this.i18n.t('personForm.nameRequired');
      return;
    }
    this.saving = true;
    try {
      if (this.dialogPerson) {
        await this.api.put(`/persons/${this.dialogPerson.id}`, {
          name: this.name,
          gender: this.gender,
          status: this.diedDate ? false : this.status,
          born_date: this.bornDate || null,
          died_date: this.diedDate || null,
          spouse_name: this.spouseName || null,
          notes: this.notes || null,
          parent_id: this.parentId,
        });
      } else {
        if (this.familyId === null) {
          this.dialogError = this.i18n.t('personForm.selectFamily');
          this.saving = false;
          return;
        }
        await this.api.post('/persons', {
          family_id: this.familyId,
          parent_id: this.parentId,
          name: this.name,
          gender: this.gender,
          status: this.diedDate ? false : this.status,
          born_date: this.bornDate || null,
          died_date: this.diedDate || null,
          spouse_name: this.spouseName || null,
          notes: this.notes || null,
        });
      }
      this.dialogOpen = false;
      await this.loadTree();
    } catch (err: unknown) {
      this.dialogError = extractApiError(err, this.i18n);
    } finally {
      this.saving = false;
      this.cd.detectChanges();
    }
  }

  async remove(person: Person): Promise<void> {
    if (!window.confirm(this.i18n.t('persons.deleteConfirm', { name: person.name }))) {
      return;
    }
    try {
      await this.api.delete(`/persons/${person.id}`);
      await this.loadTree();
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
      this.cd.detectChanges();
    }
  }
}
