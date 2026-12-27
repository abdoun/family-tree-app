import { Component, computed, input, output, signal } from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';
import { ancestorsOf, buildLineage, buildTree, subtreeIds } from './lineage';
import type { Person } from '../models';

/** Step-by-step parent selection: oldest generation → descendants. */
@Component({
  imports: [TranslatePipe],
  selector: 'app-parent-picker',
  templateUrl: './parent-picker.html',
})
export class ParentPicker {
  persons = input<Person[]>([]);
  familyId = input<number | null>(null);
  excludeId = input<number | null>(null);
  selectedId = input<number | null>(null);

  closed = output<void>();
  picked = output<number | null>();

  private index = computed(() => buildTree(this.persons()));
  private blocked = computed(() => {
    const ex = this.excludeId();
    return ex !== null ? subtreeIds(this.index(), ex) : new Set<number>();
  });
  private labels = computed(() => buildLineage(this.persons()).labels);

  path = signal<Person[]>([]);

  constructor() {
    const sel = this.selectedId();
    if (sel !== null) {
      const index = this.index();
      if (index.byId.has(sel)) this.path.set(ancestorsOf(index, sel));
    }
  }

  roots = computed(() => this.index().roots.filter((p) => this.allowed(p)));
  columns = computed(() => {
    const cols: Person[][] = [this.roots()];
    for (const p of this.path()) {
      const kids = this.childrenOf(p.id);
      if (kids.length) cols.push(kids);
    }
    return cols;
  });
  current = computed(() => this.path().at(-1) ?? null);

  childrenOf(id: number): Person[] {
    return (this.index().childrenOf.get(id) ?? []).filter((p) => this.allowed(p));
  }

  private allowed(p: Person): boolean {
    return (
      (this.familyId() === null || p.family_id === this.familyId()) &&
      !this.blocked().has(p.id)
    );
  }

  hasChildren(id: number): boolean {
    return this.childrenOf(id).length > 0;
  }

  isOnPath(id: number): boolean {
    return this.path().some((p) => p.id === id);
  }

  labelOf(id: number): string {
    return this.labels().get(id) ?? '';
  }

  choose(person: Person, level: number): void {
    this.path.set([...this.path().slice(0, level), person]);
  }

  jumpTo(level: number): void {
    this.path.set(this.path().slice(0, level + 1));
  }

  confirm(): void {
    this.picked.emit(this.current()?.id ?? null);
  }

  pick(person: Person): void {
    this.picked.emit(person.id);
  }
}
