import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { ApiService } from '../../api.service';
import { extractApiError } from '../../error';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import type { Family, Person } from '../../models';

interface TreeNode {
  person: Person;
  depth: number;
}

interface FamilyNodes {
  family: Family;
  nodes: TreeNode[];
}

@Component({
  imports: [TranslatePipe],
  selector: 'app-tree',
  templateUrl: './tree.html',
  styleUrl: './tree.css',
})
export class Tree {
  families: Family[] = [];
  familyNodes: FamilyNodes[] = [];
  loading = true;
  error: string | null = null;
  allPersons: Person[] = [];

  constructor(
    private api: ApiService,
    private cd: ChangeDetectorRef,
    private i18n: I18n,
  ) {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const families = await this.api.getAll<Family>('/families');
      this.families = families;

      const byFamily = new Map<number, TreeNode[]>();
      for (const family of families) {
        const roots = await this.api.getAll<Person>(`/families/${family.id}/tree`);
        const list: TreeNode[] = [];
        this.collect(roots, 0, list);
        byFamily.set(family.id, list);
      }

      this.familyNodes = families.map((family) => ({ family, nodes: byFamily.get(family.id) ?? [] }));
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }

  private collect(roots: Person[], depth: number, out: TreeNode[]): void {
    for (const person of roots) {
      this.allPersons.push(person);
      out.push({ person, depth });
      if (person.children && person.children.length > 0) {
        this.collect(person.children, depth + 1, out);
      }
    }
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

  findSpouse(person: Person): Person | null {
    if (!person.spouse_name) {
      return null;
    }
    return (
      this.allPersons.find(
        (p) => p.id !== person.id && (p.name === person.spouse_name || p.spouse_name === person.name),
      ) ?? null
    );
  }

  /** Returns the display name of the person's spouse, if any. */
  spouseName(person: Person): string | null {
    const spouse = this.findSpouse(person);
    if (spouse) {
      return spouse.name;
    }
    return person.spouse_name;
  }
}
