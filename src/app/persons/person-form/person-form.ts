import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { extractApiError } from '../../error';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { ParentPicker } from '../../shared/parent-picker';
import { buildLineage, type LineageData } from '../../shared/lineage';
import type { Family, Person } from '../../models';

type Gender = 'm' | 'f';

@Component({
  imports: [FormsModule, RouterLink, TranslatePipe, ParentPicker],
  selector: 'app-person-form',
  templateUrl: './person-form.html',
  styleUrl: './person-form.css',
})
export class PersonForm implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cd = inject(ChangeDetectorRef);
  private i18n = inject(I18n);

  id: string | null = null;
  editing = false;
  familyId: number | null = null;
  parentId: number | null = null;
  name = '';
  gender: Gender = 'm';
  status = true;

  get deceased(): boolean { return !this.status; }
  set deceased(v: boolean) { this.status = !v; }
  bornDate = '';
  diedDate = '';
  spouseName = '';
  notes = '';
  families: Family[] = [];
  persons: Person[] = [];
  private lineage: LineageData = { order: [], labels: new Map() };
  pickerOpen = false;
  error: string | null = null;
  loading = false;

  ngOnInit(): void {
    const paramId = this.route.snapshot.paramMap.get('id');
    if (paramId) {
      this.id = paramId;
      this.editing = true;
      void this.load();
    }
    void this.loadOptions();
  }

  async load(): Promise<void> {
    if (!this.id) {
      return;
    }
    try {
      const person = await this.api.getOne<Person>(`/persons/${this.id}`);
      this.name = person.name;
      this.gender = person.gender;
      this.status = !!person.status;
      this.bornDate = person.born_date ?? '';
      this.diedDate = person.died_date ?? '';
      this.spouseName = person.spouse_name ?? '';
      this.notes = person.notes ?? '';
      this.parentId = person.parent_id;
      this.familyId = person.family_id;
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.cd.detectChanges();
    }
  }

  async loadOptions(): Promise<void> {
    try {
      this.families = await this.api.getAll<Family>('/families');
      this.persons = await this.api.getAllPages<Person>('/persons');
      this.lineage = buildLineage(this.persons);
      if (!this.editing && this.familyId === null && this.families.length > 0) {
        this.familyId = this.families[0].id;
      }
    } catch {
      // Options are optional; leave empty on failure.
    } finally {
      this.cd.detectChanges();
    }
  }

  parentLabel(): string {
    return this.parentId === null
      ? this.i18n.t('parentPicker.none')
      : (this.lineage.labels.get(this.parentId) ?? `#${this.parentId}`);
  }

  get excludeId(): number | null {
    return this.id ? Number(this.id) : null;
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

  async submit(): Promise<void> {
    this.error = null;
    if (!this.name) {
      this.error = this.i18n.t('personForm.nameRequired');
      return;
    }
    this.loading = true;
    try {
      if (this.editing && this.id) {
        await this.api.put(`/persons/${this.id}`, {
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
          this.error = this.i18n.t('personForm.selectFamily');
          this.loading = false;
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
      await this.router.navigate(['/persons']);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.loading = false;
    }
  }
}
