import { activePreview } from "@/domain/seasonal/season-preview";

export const NEW_YEAR_GOALS = ["Nộp bài đúng hạn", "Tự ôn mỗi tuần 2 lần", "Nâng điểm trung bình"];

/** An index into the goals, -1 = skipped, null = not chosen yet, undefined = storage is blocked. */
export type GoalChoice = number | null | undefined;

const key = (accountId: string, year: number) => `erg.ny-goal.${year}.${accountId}`;

/** Picks made in a season preview: shown until the page reloads, never stored. */
const previewed = new Map<string, number | null>();

export function readGoal(accountId: string, year: number): GoalChoice {
  const shown = previewed.get(key(accountId, year));
  if (shown !== undefined) return shown;
  try {
    const stored = localStorage.getItem(key(accountId, year));
    if (stored === null) return null;
    const index = Number(stored);
    return index === -1 || NEW_YEAR_GOALS[index] ? index : null;
  } catch {
    return undefined;
  }
}

export function writeGoal(accountId: string, year: number, choice: number | null): GoalChoice {
  if (activePreview) {
    previewed.set(key(accountId, year), choice);
    return choice;
  }
  try {
    if (choice === null) localStorage.removeItem(key(accountId, year));
    else localStorage.setItem(key(accountId, year), String(choice));
    return choice;
  } catch {
    return undefined;
  }
}
