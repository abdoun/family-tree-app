import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { extractApiError } from '../../error';
import { AuthService } from '../../auth.service';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { Icon } from '../../shared/icon';
import { ParentPicker } from '../../shared/parent-picker';
import { buildLineage, type LineageData } from '../../shared/lineage';
import { downloadCsv, downloadTreePdf, fileStamp, pdfLabels, treeToCsvRows } from '../../shared/export';
import type { Family, Person } from '../../models';

type Gender = 'm' | 'f';

interface TreeNode {
  person: Person;
  depth: number;
  hasChildren: boolean;
  collapsed: boolean;
}

interface FamilyTree {
  family: Family;
  roots: Person[];
  nodes: TreeNode[];
}

@Component({
  imports: [FormsModule, TranslatePipe, Icon, ParentPicker],
  selector: 'app-tree',
  templateUrl: './tree.html',
  styleUrl: './tree.css',
})
export class Tree {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private i18n = inject(I18n);
  private cd = inject(ChangeDetectorRef);

  families: Family[] = [];
  familyTrees: FamilyTree[] = [];
  allPersons: Person[] = [];
  loading = true;
  error: string | null = null;
  private collapsed = new Set<number>();
  private lineage: LineageData = { order: [], labels: new Map() };

  // dialog state
  pickerOpen = false;
  dialogOpen = false;
  dialogFamilyId: number | null = null;
  dialogPerson: Person | null = null;
  dialogTitleKey = 'personDialog.newTitle';
  name = '';
  gender: Gender = 'm';
  status = true;
  bornDate = '';
  diedDate = '';
  spouseName = '';
  notes = '';
  parentId: number | null = null;
  saving = false;
  dialogError: string | null = null;

  get deceased(): boolean { return !this.status; }
  set deceased(v: boolean) { this.status = !v; }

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
      this.allPersons = [];
      const trees: FamilyTree[] = [];
      const allRoots: Person[] = [];
      for (const family of this.families) {
        const roots = await this.api.getAll<Person>(`/families/${family.id}/tree`);
        this.sortTree(roots);
        this.collectAll(roots);
        allRoots.push(...roots);
        trees.push({ family, roots, nodes: [] });
      }
      this.familyTrees = trees;
      this.lineage = buildLineage(allRoots);
      this.rebuildNodes();
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }

  /** Sorts each sibling group by born date (oldest first, unknown last),
   *  falling back to insert order (created_at, then id) for ties/unknowns. */
  private sortTree(persons: Person[]): void {
    persons.sort((a, b) => this.compareByBornOrInsert(a, b));
    for (const p of persons) {
      if (p.children?.length) this.sortTree(p.children);
    }
  }

  private compareByBornOrInsert(a: Person, b: Person): number {
    const ab = a.born_date ?? '';
    const bb = b.born_date ?? '';
    if (ab && bb) {
      const byBorn = ab.localeCompare(bb);
      if (byBorn !== 0) return byBorn;
    } else if (ab) {
      return -1;
    } else if (bb) {
      return 1;
    }
    const ac = a.created_at ?? '';
    const bc = b.created_at ?? '';
    if (ac && bc) {
      const byCreated = ac.localeCompare(bc);
      if (byCreated !== 0) return byCreated;
    }
    return a.id - b.id;
  }

  private collectAll(persons: Person[]): void {
    for (const p of persons) {
      this.allPersons.push(p);
      if (p.children?.length) this.collectAll(p.children);
    }
  }

  private rebuildNodes(): void {
    for (const ft of this.familyTrees) {
      const out: TreeNode[] = [];
      this.flatten(ft.roots, 0, out);
      ft.nodes = out;
    }
  }

  private flatten(persons: Person[], depth: number, out: TreeNode[]): void {
    for (const person of persons) {
      const hasChildren = !!person.children && person.children.length > 0;
      const collapsed = this.collapsed.has(person.id);
      out.push({ person, depth, hasChildren, collapsed });
      if (hasChildren && !collapsed) {
        this.flatten(person.children!, depth + 1, out);
      }
    }
  }

  toggle(personId: number): void {
    if (this.collapsed.has(personId)) this.collapsed.delete(personId);
    else this.collapsed.add(personId);
    this.rebuildNodes();
  }

  expandAll(): void {
    this.collapsed.clear();
    this.rebuildNodes();
  }

  collapseAll(): void {
    this.collapsed.clear();
    for (const p of this.allPersons) {
      if (p.children?.length) this.collapsed.add(p.id);
    }
    this.rebuildNodes();
  }

  hasAnyChildren(): boolean {
    return this.allPersons.some((p) => p.children && p.children.length > 0);
  }

  exportCsv(): void {
    const headers = [
      this.i18n.t('export.family'),
      this.i18n.t('export.generation'),
      this.i18n.t('export.ancestors'),
      this.i18n.t('export.name'),
      this.i18n.t('export.gender'),
      this.i18n.t('export.status'),
      this.i18n.t('export.born'),
      this.i18n.t('export.died'),
      this.i18n.t('export.spouse'),
      this.i18n.t('export.notes'),
    ];
    const rows: Array<Array<string | number | null | undefined>> = [];
    for (const ft of this.familyTrees) {
      for (const row of treeToCsvRows(ft.roots)) {
        rows.push([ft.family.name, ...row]);
      }
    }
    downloadCsv(`family-tree-${fileStamp()}.csv`, headers, rows);
  }

  exportPdf(): void {
    const roots = this.familyTrees.flatMap((ft) => ft.roots);
    const subtitle = this.familyTrees.map((ft) => ft.family.name).join(' · ');
    downloadTreePdf(
      `family-tree-${fileStamp()}.pdf`,
      this.i18n.t('export.titleTree'),
      subtitle,
      roots,
      this.i18n.lang() === 'ar' ? 'rtl' : 'ltr',
      pdfLabels(this.i18n),
    );
  }

  personSpouseName(person: Person): string | null {
    const spouse = person.spouse_name
      ? this.allPersons.find((p) => p.id !== person.id && (p.name === person.spouse_name || p.spouse_name === person.name))
      : null;
    return spouse?.name ?? person.spouse_name ?? null;
  }

  familyPersons(familyId: number): Person[] {
    return this.allPersons.filter((p) => p.family_id === familyId);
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

  openAddRoot(familyId: number): void {
    this.resetDialog();
    this.dialogFamilyId = familyId;
    this.dialogTitleKey = 'personDialog.newTitle';
    this.parentId = null;
    this.dialogOpen = true;
  }

  openAddChild(person: Person): void {
    this.resetDialog();
    this.dialogFamilyId = person.family_id;
    this.dialogTitleKey = 'personDialog.childTitle';
    this.parentId = person.id;
    this.dialogOpen = true;
  }

  openEdit(person: Person): void {
    this.resetDialog();
    this.dialogFamilyId = person.family_id;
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
    this.dialogFamilyId = null;
  }

  closeDialog(): void { this.dialogOpen = false; }

  async save(): Promise<void> {
    this.dialogError = null;
    if (!this.name) { this.dialogError = this.i18n.t('personForm.nameRequired'); return; }
    this.saving = true;
    try {
      if (this.dialogPerson) {
        await this.api.put(`/persons/${this.dialogPerson.id}`, {
          name: this.name, gender: this.gender,
          status: this.diedDate ? false : this.status,
          born_date: this.bornDate || null, died_date: this.diedDate || null,
          spouse_name: this.spouseName || null, notes: this.notes || null,
          parent_id: this.parentId,
        });
      } else {
        if (this.dialogFamilyId === null) { this.dialogError = this.i18n.t('personForm.selectFamily'); this.saving = false; return; }
        await this.api.post('/persons', {
          family_id: this.dialogFamilyId, parent_id: this.parentId,
          name: this.name, gender: this.gender,
          status: this.diedDate ? false : this.status,
          born_date: this.bornDate || null, died_date: this.diedDate || null,
          spouse_name: this.spouseName || null, notes: this.notes || null,
        });
      }
      this.dialogOpen = false;
      await this.load();
    } catch (err: unknown) {
      this.dialogError = extractApiError(err, this.i18n);
    } finally {
      this.saving = false;
      this.cd.detectChanges();
    }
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
}
