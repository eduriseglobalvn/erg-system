import type { QuizEvent } from "@/features/elearning/student-pet/pet-model";

/** Board 04: the eight reactions while a quiz runs. Kiểm tra only ever gets 6, 7 and 8 (no result is passed there). */
export type QuizReaction = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type QuizLine = { kind: QuizReaction; text: string };

// shortcut: questions carry no expected time yet, so one fixed minute stands in; read it per question once the package has it.
export const EXPECTED_SECONDS = 60;
export const HURRY_SECONDS = 120;
export const LINE_MS = 3000;

/** What the PET does while a line shows (its motion then depends on the tier); the hunger line keeps the idle pose. */
export const REACTION_EVENT: Record<QuizReaction, QuizEvent | null> = { 1: "correct", 2: "combo", 3: "wrong", 4: "wrong", 5: "fast", 6: "slow", 7: null, 8: "slow" };

const LINES: Record<QuizReaction, string> = {
  1: "Đúng rồi!",
  2: "câu liền, giỏi quá!",
  3: "Không sao, xem lời giải rồi thử câu sau nhé.",
  4: "Chậm lại một chút, đọc kỹ đề nhé.",
  5: "Nhanh ghê! Nhớ đọc kỹ đề nhé.",
  6: "Cứ từ từ, mình chờ. Khó quá thì để lại làm sau.",
  7: "Mình đói rồi. Nộp bài xong cho mình ăn nhé.",
  8: "Còn 2 phút, xem lại câu chưa làm nhé.",
};

export type QuizPetTrack = {
  questionId: string | null;
  since: number;
  correctRun: number;
  wrongRun: number;
  judged: Set<string>;
  spoken: Set<string>;
  hurried: boolean;
  hungerSaid: boolean;
};

export const newTrack = (): QuizPetTrack => ({ questionId: null, since: 0, correctRun: 0, wrongRun: 0, judged: new Set(), spoken: new Set(), hurried: false, hungerSaid: false });

export type QuizPetInput = {
  questionId: string;
  /** Practice only: the checked answer of the current question. */
  result: { questionId: string; correct: boolean; pendingReview?: boolean } | null;
  remainingSeconds: number | null;
  hungry: boolean;
  now: number;
};

/** One step of the reaction clock; mutates the track and returns a line to show, at most one per question. */
export function nextReaction(t: QuizPetTrack, i: QuizPetInput): QuizLine | null {
  if (t.questionId !== i.questionId) {
    t.questionId = i.questionId;
    t.since = i.now;
  }
  const say = (kind: QuizReaction, text = LINES[kind]): QuizLine | null => {
    if (t.spoken.has(i.questionId)) return null;
    t.spoken.add(i.questionId);
    return { kind, text };
  };
  const r = i.result;
  if (r && r.questionId === i.questionId && !t.judged.has(r.questionId) && !r.pendingReview) {
    t.judged.add(r.questionId);
    if (r.correct) {
      t.correctRun += 1;
      t.wrongRun = 0;
      if ([3, 5, 10].includes(t.correctRun)) return say(2, `${t.correctRun} ${LINES[2]}`);
      return say((i.now - t.since) / 1000 < EXPECTED_SECONDS / 2 ? 5 : 1);
    }
    t.wrongRun += 1;
    t.correctRun = 0;
    return say(t.wrongRun === 3 ? 4 : 3);
  }
  if (!t.hurried && i.remainingSeconds !== null && i.remainingSeconds > 0 && i.remainingSeconds <= HURRY_SECONDS) {
    const line = say(8);
    if (line) t.hurried = true;
    return line;
  }
  if (!t.hungerSaid && i.hungry) {
    const line = say(7);
    if (line) t.hungerSaid = true;
    return line;
  }
  if ((i.now - t.since) / 1000 > EXPECTED_SECONDS * 2 && !t.judged.has(i.questionId)) return say(6);
  return null;
}
