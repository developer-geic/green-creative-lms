/** Weekdays on one line, e.g. [1, 3, 5] → "T2-4-6". Day 0 is Sunday and goes last. */
export function formatClassDays(days?: number[] | null): string {
  if (!Array.isArray(days) || !days.length) return "";
  const valid = [...new Set(days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  const weekdays = valid.filter((d) => d > 0).sort((a, b) => a - b);
  const parts: string[] = [];
  if (weekdays.length) parts.push(`T${weekdays.map((d) => d + 1).join("-")}`);
  if (valid.includes(0)) parts.push("CN");
  return parts.join("-");
}

/** True when a free-text schedule only lists days, so showing it again adds nothing. */
export function isDaysOnlyText(text: string): boolean {
  return /^(?:T[2-7]|CN|[2-7]|[\s,\-–])+$/i.test(text.trim());
}
