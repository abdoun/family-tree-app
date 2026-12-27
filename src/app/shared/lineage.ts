import type { Person } from '../models';

export interface ParentOption {
  id: number;
  label: string;
}

export interface LineageData {
  /** Persons in tree pre-order (roots first, then descendants). */
  order: Person[];
  /** Human-readable lineage label per person id. */
  labels: Map<number, string>;
}

export interface TreeIndex {
  roots: Person[];
  byId: Map<number, Person>;
  childrenOf: Map<number, Person[]>;
}

// First Strong Isolate / Pop Directional Isolate: keeps each name's own
// direction (Arabic, Turkish, German, English) intact when mixed in one label,
// independent of the UI's LTR/RTL direction.
const FSI = '\u2068';
const PDI = '\u2069';
// Direction-neutral separator (no bidi-mirrored arrows) that reads the same
// in English, Arabic (RTL), Turkish and German.
const SEPARATOR = ' / ';

/** Indexes either nested tree data (roots with `children`) or a flat
 *  `Person[]` with `parent_id` links. */
export function buildTree(persons: Person[]): TreeIndex {
  const nested = persons.some((p) => p.children?.length);
  const flat: Person[] = [];
  const byId = new Map<number, Person>();
  const childrenOf = new Map<number, Person[]>();

  const collect = (list: Person[]): void => {
    for (const p of list) {
      flat.push(p);
      byId.set(p.id, p);
      if (p.children?.length) collect(p.children);
    }
  };

  if (nested) {
    collect(persons);
    for (const p of flat) {
      for (const child of p.children ?? []) {
        const list = childrenOf.get(p.id) ?? [];
        list.push(child);
        childrenOf.set(p.id, list);
      }
    }
  } else {
    for (const p of persons) {
      flat.push(p);
      byId.set(p.id, p);
    }
    for (const p of flat) {
      if (p.parent_id !== null && byId.has(p.parent_id)) {
        const list = childrenOf.get(p.parent_id) ?? [];
        list.push(p);
        childrenOf.set(p.parent_id, list);
      }
    }
  }

  return {
    roots: flat.filter((p) => p.parent_id === null || !byId.has(p.parent_id)),
    byId,
    childrenOf,
  };
}

/** Ancestor chain from root to the given person (inclusive). */
export function ancestorsOf(index: TreeIndex, id: number): Person[] {
  const path: Person[] = [];
  const seen = new Set<number>();
  let current = index.byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    const parent = current.parent_id !== null ? index.byId.get(current.parent_id) : undefined;
    current = parent;
  }
  return path;
}

/** Descendant ids of the given person (inclusive), used to prevent cycles. */
export function subtreeIds(index: TreeIndex, id: number): Set<number> {
  const out = new Set<number>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    if (out.has(cur)) continue;
    out.add(cur);
    for (const child of index.childrenOf.get(cur) ?? []) stack.push(child.id);
  }
  return out;
}

/**
 * Builds ordered parent-picker options with lineage labels such as
 * "grandfather / father / person" so repeated names can be told apart
 * when choosing a parent.
 */
export function buildLineage(persons: Person[], maxAncestors = 3): LineageData {
  const index = buildTree(persons);
  const order: Person[] = [];
  const labels = new Map<number, string>();
  const ancestors: string[] = [];
  const visited = new Set<number>();

  const isolate = (name: string): string => `${FSI}${name}${PDI}`;

  const walk = (person: Person): void => {
    if (visited.has(person.id)) return;
    visited.add(person.id);
    order.push(person);
    const shown = ancestors.slice(-maxAncestors);
    const prefix = ancestors.length > maxAncestors ? ['…'] : [];
    labels.set(
      person.id,
      [...prefix, ...shown.map(isolate), isolate(person.name)].join(SEPARATOR),
    );

    ancestors.push(person.name);
    for (const child of index.childrenOf.get(person.id) ?? []) {
      walk(child);
    }
    ancestors.pop();
  };

  for (const root of index.roots) {
    walk(root);
  }
  // Include any nodes unreachable from roots (e.g. cyclic data) exactly once.
  for (const p of index.byId.values()) {
    if (!labels.has(p.id)) walk(p);
  }

  return { order, labels };
}

export function parentOptionsFrom(
  lineage: LineageData,
  familyId: number | null,
  excludeId: number | null,
): ParentOption[] {
  return lineage.order
    .filter((p) => (familyId === null || p.family_id === familyId) && p.id !== excludeId)
    .map((p) => ({ id: p.id, label: lineage.labels.get(p.id) ?? p.name }));
}
