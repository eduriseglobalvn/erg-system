// Questions of a game from the game server: the engine asks for a round, the server picks, grades and counts.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { AnswerPayload } from "@/domain/quiz/types";
import type { ClientMessage, RoundData } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";

/** `after`: the number of the last round before the one that was asked for. */
type Wanted<K> = { kind: K; after: number; again: boolean };

/** Is this the round the engine waits for? */
const answersTo = (wanted: Wanted<string> | null, round: RoundData | null): round is RoundData => wanted !== null && round !== null && round.no > wanted.after;

/** `K`: the kinds of round the game asks for. */
export function useRounds<K extends string>(state: RoomViewState, send: (message: ClientMessage) => boolean) {
  const [wanted, setWanted] = useState<Wanted<K> | null>(null);
  const [sent, setSent] = useState<{ key: string; error: RoomViewState["error"] } | null>(null);
  const shownAt = useRef(0);
  const { round, question, answerResult, error } = state;
  const playing = state.connection === "open" && state.phase === "RUNNING";
  const mine = answersTo(wanted, round) ? round : null;

  const latest = useRef(round);
  // Before every effect: a repeated round is asked for from a child's effect, right when the last one closed.
  useLayoutEffect(() => {
    latest.current = round;
  });
  /** The engine is on hold until the round is paid out. After a reload the round may be open already. */
  const open = useCallback((kind: K, again = false) => {
    const last = latest.current;
    setWanted({ kind, after: last ? (last.open ? last.no - 1 : last.no) : 0, again });
  }, []);
  /** The game that waited for the round is gone. */
  const cancel = useCallback(() => setWanted(null), []);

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

  const answer = useCallback((answered: AnswerPayload) => {
    if (!question) return;
    const went = send({ type: "answer", data: { questionId: question.question.id, answer: answered, clientMs: Date.now() - shownAt.current } });
    if (went) setSent({ key, error });
  }, [error, key, question, send]);

  return {
    open,
    cancel,
    answer,
    next,
    /** The question to show now. */
    card: wanted && mine?.open && question
      ? {
          key,
          kind: wanted.kind,
          again: wanted.again,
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
    paid: wanted && mine && !mine.open ? { no: mine.no, kind: wanted.kind, right: mine.marks.filter(Boolean).length, total: mine.total } : null,
  };
}
