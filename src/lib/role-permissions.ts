type Permission = { code: string; group: string; requires: string | null };

/**
 * Ticks or unticks one permission and keeps the set consistent: managing
 * something includes viewing it, so the two are added and removed together.
 */
export function togglePermission(all: Permission[], selected: string[], code: string): string[] {
  const next = new Set(selected);
  if (next.has(code)) {
    next.delete(code);
    all.filter((p) => p.requires === code).forEach((p) => next.delete(p.code));
  } else {
    next.add(code);
    const requires = all.find((p) => p.code === code)?.requires;
    if (requires) next.add(requires);
  }
  return all.map((p) => p.code).filter((c) => next.has(c));
}

export function groupPermissions<T extends Permission>(all: T[]): Array<[string, T[]]> {
  const groups = new Map<string, T[]>();
  all.forEach((p) => groups.set(p.group, [...(groups.get(p.group) ?? []), p]));
  return [...groups];
}
