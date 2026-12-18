import Box from "@mui/material/Box";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { AnswerPayload } from "@/domain/quiz/types";
import { fetchGameRoom } from "@/features/games/game-api";
import type { ClientMessage, RoomSummary } from "@/features/games/game-types";
import { CountdownScreen, ReconnectScreen, TimeUpScreen, WaitingScreen } from "@/features/games/hack/screens/transition-screens";
import { LobbyScreen } from "@/features/games/hack/screens/lobby-screen";
import { ResultScreen } from "@/features/games/hack/screens/result-screen";
import { CARRIES, FIREWALL_COPY, outcomeLine } from "@/features/games/hack/machine/firewall-copy";
import { MachineScreen } from "@/features/games/hack/machine/machine-screen";
import type { Act } from "@/features/games/hack/machine/firewall-actions";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useHackPhone, formatClock } from "@/features/games/hack/ui/hack-ui";
import { hk } from "@/features/games/hack/hack-tokens";
import { roomProblem } from "@/features/games/room-problem";
import { remainingMs, selectHackScreen, type RoomViewState } from "@/features/games/room-state";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { useGameSocket } from "@/features/games/use-game-socket";
import { studentPath } from "@/platform/workspaces/workspace-paths";

const SUBMIT_GAP_MS = 1000;

type HackRoomViewProps = {
  state: RoomViewState;
  room: RoomSummary | undefined;
  send: (message: ClientMessage) => boolean;
  retryNow: () => void;
};

/** Student game room: socket state in, one screen out (screens 02-15; 08-12 are a later batch). */
export function HackRoom({ roomId }: { roomId: string }) {
  const { state, send, retryNow } = useGameSocket(roomId);
  const room = useQuery({ queryKey: ["games", "room", roomId], queryFn: () => fetchGameRoom(roomId), staleTime: 60_000, retry: 1 });
  return <HackRoomView state={state} room={room.data} send={send} retryNow={retryNow} />;
}

/** Teacher paused the room: amber strip over the current screen; answers are locked and the clock is frozen. */
function PausedBanner({ phone, clock }: { phone: boolean; clock: string }) {
  const c = hk.color;
  return (
    <Box role="status" sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", bgcolor: c.amberPanel, borderBottom: `2px solid ${c.yellow}`, color: c.amberSoft, padding: phone ? "8px 14px" : "10px 24px", fontSize: phone ? hk.fs[12] : hk.fs[14], fontWeight: hk.font.weightBold }}>
      <span><Box component="span" sx={{ color: c.yellow }}>[!!]</Box> {phone ? "CÔ GIÁO TẠM DỪNG" : "CÔ GIÁO TẠM DỪNG · đồng hồ đứng yên, chờ cô cho chạy tiếp"}</span>
      <Box component="span" sx={{ color: c.yellow }}>{clock}</Box>
    </Box>
  );
}

/** The state machine as a pure view of `state`; the dev preview feeds it fixed states instead of a socket. */
export function HackRoomView(props: HackRoomViewProps) {
  const phone = useHackPhone();
  const paused = props.state.phase === "PAUSED" && selectHackScreen(props.state) !== "RESULT";
  return (
    <>
      <HackRoomScreen {...props} />
      {paused ? <PausedBanner phone={phone} clock={formatClock(props.state.pausedRemainingMs ?? 0)} /> : null}
    </>
  );
}

function HackRoomScreen({ state, room, send, retryNow }: HackRoomViewProps) {
  const phone = useHackPhone();
  const navigate = useNavigate();
  const [carry, setCarry] = useState<{ key: string; from: string | null } | null>(null);
  const shownAt = useRef(0);
  const questionId = state.question?.question.id;

  useEffect(() => {
    shownAt.current = Date.now();
  }, [questionId]);

  // The bot brings the data home once the card closes; remember where it came from while the question is still known.
  const result = state.answerResult;
  const from = state.question?.action?.target ?? null;
  const [seenResult, setSeenResult] = useState(result);
  if (result !== seenResult) {
    setSeenResult(result);
    if (result?.outcome && CARRIES.has(result.outcome)) setCarry({ key: `${result.questionId}:${result.outcome}`, from });
  }

  useEffect(() => {
    if (state.error) toast.error(state.error.message);
  }, [state.error]);

  const leave = useCallback(() => { void navigate({ href: studentPath("/games") }); }, [navigate]);
  const getRemainingMs = useCallback((nowMs: number) => remainingMs(state, nowMs), [state]);
  const next = useCallback(() => { send({ type: "next", data: {} }); }, [send]);
  const act = useCallback<Act>((kind, extra) => { send({ type: "act", data: { kind, ...extra } }); }, [send]);
  const lastSubmitAt = useRef(0);
  const submit = useCallback(
    (id: string, answer: AnswerPayload) => {
      // The server takes 1 answer per second per player; swallow a double tap instead of getting an error.
      if (Date.now() - lastSubmitAt.current < SUBMIT_GAP_MS) return;
      lastSubmitAt.current = Date.now();
      send({ type: "answer", data: { questionId: id, answer, clientMs: Date.now() - shownAt.current } });
    },
    [send],
  );

  const locked = state.connection !== "open" || state.phase === "PAUSED";
  const screen = selectHackScreen(state);
  const { me } = state;
  const problem = roomProblem(state);
  if (problem && !state.ended) return <Box sx={{ p: 3 }}><ErgErrorState title={problem.title} description={problem.text} action={<ErgButton onClick={retryNow}>Thử lại</ErgButton>} /></Box>;

  switch (screen) {
    case "LOBBY":
      return <LobbyScreen phone={phone} me={me} lobby={state.lobby} room={room} onLeave={leave} />;
    case "COUNTDOWN":
      return <CountdownScreen phone={phone} startsAt={state.countdownStartsAt} clockOffsetMs={state.clockOffsetMs} questionCount={room?.questionCount} durationMinutes={room?.durationMinutes} />;
    case "MACHINE":
    case "QUESTION": {
      if (!me || !state.machine) return <WaitingScreen phone={phone} />;
      const q = screen === "QUESTION" ? state.question : null;
      const r = state.answerResult;
      return (
        <MachineScreen phone={phone} myId={me.playerId} machine={state.machine} clockOffsetMs={state.clockOffsetMs} getRemainingMs={getRemainingMs} locked={locked} onAct={act} carry={carry}>
          {q ? (
            <QuestionCard
              key={q.question.id}
              kind={q.action?.kind ?? "DECODE"}
              copy={FIREWALL_COPY}
              total={1}
              marks={r ? [r.correct] : []}
              question={q.question}
              outcome={r ? { correct: r.correct, known: Boolean(r.correctAnswer), solution: [outcomeLine(r), r.solution].filter(Boolean).join("\n") } : null}
              locked={locked}
              onSubmit={(answer) => submit(q.question.id, answer)}
              onNext={next}
            />
          ) : null}
        </MachineScreen>
      );
    }
    case "RECONNECT":
      return <ReconnectScreen phone={phone} attempt={state.attempt} failed={state.connection === "failed"} droppedClock={state.droppedAtMs ? formatClock(remainingMs(state, state.droppedAtMs)) : null} me={me} onRetry={retryNow} onLeave={leave} />;
    case "TIME_UP":
      return <TimeUpScreen phone={phone} me={me} questionCount={room?.questionCount} />;
    case "RESULT":
      return state.ended ? <ResultScreen phone={phone} ended={state.ended} room={room} onLeave={leave} /> : <WaitingScreen phone={phone} />;
    case "WAITING":
      return <WaitingScreen phone={phone} done />;
    default:
      return <WaitingScreen phone={phone} />;
  }
}

