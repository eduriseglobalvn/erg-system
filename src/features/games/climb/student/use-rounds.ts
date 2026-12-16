// Questions of the climb from the game server: the engine asks for a round, the server picks, grades and counts.
import { useCallback, useEffect, useRef, useState } from "react";

import type { AnswerPayload } from "@/domain/quiz/types";
import type { RoundKind } from "@/features/games/climb/engine/climb-rounds";
import type { ClientMessage, RoundData } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";

/** How long the right answer stays on screen before the next question comes by itself. */
const FEEDBACK_MS = { right: 900, quickWrong: 2200, wrong: 7000 } as const;
const QUICK_KINDS = ["single_choice", "true_false", "multiple_response"];

/** `after`: the number of the last round before the one that was asked for. */
type Wanted = { kind: RoundKind; after: number };

/** Is this the round the engine waits for? */
const answersTo = (wanted: Wanted | null, round: RoundData | null): round is RoundData => wanted !== null && round !== null && round.no > wanted.after;

export function useRounds(state: RoomViewState, send: (message: ClientMessage) => boolean) {
  const [wanted, setWanted] = useState<Wanted | null>(null);
  const [sent, setSent] = useState<{ key: string; error: RoomViewState["error"] } | null>(null);
  const shownAt = useRef(0);
  const { round, question, answerResult, error } = state;
  const playing = state.connection === "open" && state.phase === "RUNNING";
  const mine = answersTo(wanted, round) ? round : null;

  const latest = useRef(round);
  useEffect(() => {
    latest.current = round;
  });
  /** The engine is on hold until the round is paid out. After a reload the round may be open already. */
  const open = useCallback((kind: RoundKind) => {
    const last = latest.current;
    setWanted({ kind, after: last ? (last.open ? last.no - 1 : last.no) : 0 });
  }, []);

  // Asked again after every reconnect until the server has opened it; asking twice does no harm.
  const missing = wanted !== null && mine === null;
  useEffect(() => {
    if (missing && playing) send({ type: "round.request", data: { kind: wanted.kind } });
  }, [missing, playing, send, wanted]);

  const key = mine ? `${mine.no}-${mine.marks.length - Number(answerResult !== null)}` : "";
  useEffect(() => {
    shownAt.current = Date.now();
  }, [key]);

  const next = useCallback(() => {
    send({ type: "next", data: {} });
  }, [send]);
  const quick = question !== null && QUICK_KINDS.includes(question.question.kind) && !answerResult?.solution;
  useEffect(() => {
    if (!answerResult || !playing || !mine) return undefined;
    const timer = window.setTimeout(next, answerResult.correct ? FEEDBACK_MS.right : quick ? FEEDBACK_MS.quickWrong : FEEDBACK_MS.wrong);
    return () => window.clearTimeout(timer);
  }, [answerResult, mine, next, playing, quick]);

  const answer = useCallback((answered: AnswerPayload) => {
    if (!question) return;
    const went = send({ type: "answer", data: { questionId: question.question.id, answer: answered, clientMs: Date.now() - shownAt.current } });
    if (went) setSent({ key, error });
  }, [error, key, question, send]);

  return {
    open,
    answer,
    next,
    /** The question to show now. */
    card: wanted && mine?.open && question
      ? {
          key,
          kind: wanted.kind,
          total: mine.total,
          marks: mine.marks,
          question: question.question,
          outcome: answerResult ? { correct: answerResult.correct, known: Boolean(answerResult.correctAnswer), solution: answerResult.solution ?? "" } : null,
          // A refused answer (an error after it was sent) can be sent again.
          locked: !playing || (sent?.key === key && sent.error === error),
        }
      : null,
    waiting: missing,
    /** The last round that is over, to be paid out by the engine once. */
    paid: wanted && mine && !mine.open ? { no: mine.no, kind: wanted.kind, right: mine.marks.filter(Boolean).length } : null,
  };
}
