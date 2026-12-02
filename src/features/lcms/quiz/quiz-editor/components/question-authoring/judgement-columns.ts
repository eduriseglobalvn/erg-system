import type { JudgementColumn } from "@/domain/quiz/types";

export const JUDGEMENT_MIN_COLUMNS = 2;
export const JUDGEMENT_MAX_COLUMNS = 7;

/** Default columns of a new judgement question; ids stay stable when the teacher relabels them. */
export const judgementTrueFalseColumns = (): JudgementColumn[] => [
  { id: "col-1", label: "Đúng" },
  { id: "col-2", label: "Sai" },
];

/** Quick switch Đúng/Sai <-> Có/Không: relabels the first two columns, keeping ids so the answer key survives. */
export function relabelJudgementColumns(columns: JudgementColumn[], labels: [string, string]): JudgementColumn[] {
  return columns.map((column, index) => (index < 2 ? { ...column, label: labels[index] } : column));
}

export function nextJudgementId(prefix: string, ids: string[]) {
  let n = ids.length + 1;
  while (ids.includes(`${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
}
