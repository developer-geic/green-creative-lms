type Score = number | string | null | undefined;

export type ProgressRow = {
  year: number;
  month: number;
  listening?: Score;
  speaking?: Score;
  reading?: Score;
  writing?: Score;
  total?: number | null;
};

const SKILLS = [
  ["listening", "Listening"],
  ["speaking", "Speaking"],
  ["reading", "Reading"],
  ["writing", "Writing"],
] as const;

function average(values: Score[]): number | null {
  const nums = values
    .filter((v) => v !== null && v !== undefined && v !== "")
    .map(Number)
    .filter(Number.isFinite);
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

/** Aggregates assessments by calendar year; years without any score are left out. */
export function summarizeByYear(rows: ProgressRow[]) {
  const scored = rows.filter((r) => SKILLS.some(([key]) => average([r[key]]) !== null));
  const years = [...new Set(scored.map((r) => r.year))].sort((a, b) => a - b);
  const inYear = (year: number) => scored.filter((r) => r.year === year);
  const perYear = (pick: (year: number) => number | null) =>
    Object.fromEntries(years.map((year) => [year, pick(year)]));

  return {
    years,
    skills: SKILLS.map(([key, skill]) => ({
      skill,
      ...perYear((year) => average(inYear(year).map((r) => r[key]))),
    })),
    months: Array.from({ length: 12 }, (_, i) => ({
      month: `T${i + 1}`,
      ...perYear((year) =>
        average(inYear(year).filter((r) => r.month === i + 1).map((r) => r.total)),
      ),
    })),
    averages: years.map((year) => ({
      year,
      average: average(inYear(year).map((r) => r.total)),
    })),
  };
}
