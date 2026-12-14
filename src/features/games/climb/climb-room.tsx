import useMediaQuery from "@mui/material/useMediaQuery";

import type { AnswerPayload, AnswerResult, Question } from "@/domain/quiz/types";
import type { Climber, ClimbState } from "@/features/games/climb/climb-model";
import { CLIMB_PHONE_MAX_WIDTH } from "@/features/games/climb/climb-tokens";
import { ClimbScreen } from "@/features/games/climb/screens/climb-screen";
import { PickScreen } from "@/features/games/climb/screens/pick-screen";
import { SummitScreen } from "@/features/games/climb/screens/summit-screen";

type ClimbRoomViewProps = {
  state: ClimbState;
  questions: readonly Question[];
  /** The graded head question; null while it is still being answered. */
  result: AnswerResult | null;
  playerName: string;
  others: readonly Climber[];
  onStart: (climberId: string) => void;
  onSubmit: (answer: AnswerPayload) => void;
  onNext: () => void;
  onLeave: () => void;
};

/** The climb game as a pure view of its state: whoever owns the state (today the dev preview) decides how answers are graded. */
export function ClimbRoomView({ state, questions, result, playerName, others, onStart, onSubmit, onNext, onLeave }: ClimbRoomViewProps) {
  const phone = useMediaQuery(`(max-width:${CLIMB_PHONE_MAX_WIDTH}px)`, { noSsr: true });
  const question = questions.find((item) => item.id === state.queue[0]);
  if (state.phase === "PICK") return <PickScreen playerName={playerName} questionCount={state.total} others={others} onStart={onStart} />;
  if (state.phase === "CLIMB" && question) {
    // A question that comes back is a fresh attempt: the key drops the earlier answer (the miss being shown now does not count yet).
    const attempt = (state.wrong[question.id] ?? 0) - (state.graded && !state.graded.correct ? 1 : 0);
    return <ClimbScreen key={`${question.id}-${attempt}`} phone={phone} state={state} question={question} result={result} playerName={playerName} others={others} onSubmit={onSubmit} onNext={onNext} onLeave={onLeave} />;
  }
  return <SummitScreen phone={phone} state={state} playerName={playerName} others={others} titles={Object.fromEntries(questions.map((item) => [item.id, item.title]))} onLeave={onLeave} />;
}
