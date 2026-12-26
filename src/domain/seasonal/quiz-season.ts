import type { NoelTime } from "./noel-season";

export type QuizStop = { number: number; slot: number; done: boolean };
export type QuizJourney = { done: number; total: number; trainSlot: number; stops: QuizStop[]; /** Older assignments are not loaded: the last stop is out of sight. */ more: boolean };

/** The assignment's place on the Christmas line: as it stood, and as it stands once handed in. */
export type QuizStation = { before: QuizJourney; after: QuizJourney; /** Not handed in yet: the hand-in moves the train. */ pending: boolean };

/** Seasonal decoration of the homework player. Presentational only; absent means the plain player. */
export type QuizSeason = {
  /** Absent: Christmas. */
  theme?: "new-year";
  /** Student's given name, "" when unknown. */
  name: string;
  /** null: self-practice or not in the dashboard cache, so no stops and no numbers. */
  station: QuizStation | null;
};

export type QuizSeasonScene = QuizSeason & { time: NoelTime; phone?: boolean };
