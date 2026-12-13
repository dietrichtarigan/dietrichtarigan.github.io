/**
 * Three-way merge for content. The site is edited from more than one place
 * (dashboard on a phone, an AI session in the repo), so work that started from
 * an older version has to be combined with what was published since.
 */
export type Conflict = { path: string[]; theirs: unknown };

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === "object" && v !== null && !Array.isArray(v);
const isItems = (v: unknown): v is (Dict & { id: string })[] =>
  Array.isArray(v) && v.every((item) => isDict(item) && typeof item.id === "string");

export function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i]));
  if (!isDict(a) || !isDict(b)) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => equal(a[k], b[k]));
}

/** Where both sides changed the same value, mine is kept and a conflict is reported. */
export function merge<T>(base: T, mine: T, theirs: T): { merged: T; conflicts: Conflict[] } {
  const conflicts: Conflict[] = [];

  function visit(b: unknown, m: unknown, t: unknown, path: string[]): unknown {
    if (equal(m, b) || equal(m, t)) return t;
    if (equal(t, b)) return m;

    if (isItems(m) && isItems(t) && (b === undefined || isItems(b))) {
      const before = new Map((b ?? []).map((item) => [item.id, item]));
      const remote = new Map(t.map((item) => [item.id, item]));
      const local = new Set(m.map((item) => item.id));
      const result: unknown[] = [];
      for (const item of m) {
        const other = remote.get(item.id);
        const original = before.get(item.id);
        if (other) result.push(visit(original, item, other, [...path, item.id]));
        else if (!original || !equal(item, original)) result.push(item); // new here, or edited after they deleted it
      }
      // Entries only they have: new ones, and ones edited there after being deleted here.
      const added = t.filter((item) => !local.has(item.id) && !equal(item, before.get(item.id)));
      return [...added, ...result];
    }

    if (isDict(m) && isDict(t)) {
      const original = isDict(b) ? b : {};
      const keys = new Set([...Object.keys(t), ...Object.keys(m)]);
      return Object.fromEntries([...keys].map((k) => [k, visit(original[k], m[k], t[k], [...path, k])]));
    }

    conflicts.push({ path, theirs: t });
    return m;
  }

  return { merged: visit(base, mine, theirs, []) as T, conflicts };
}

/** Returns a copy with the value at `path` replaced. List items are addressed by id. */
export function setAt<T>(root: T, path: string[], value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  if (isItems(root)) return root.map((item) => (item.id === head ? setAt(item, rest, value) : item)) as T;
  return { ...(root as Dict), [head]: setAt((root as Dict)[head], rest, value) } as T;
}
