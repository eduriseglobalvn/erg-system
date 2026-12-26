import Box from "@mui/material/Box";
import { ThemeProvider } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import type { AnswerPayload } from "@/domain/quiz/types";
import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { fetchGameRoom } from "@/features/games/game-api";
import type { ClientMessage, RoomSummary } from "@/features/games/game-types";
import { CountdownScreen, ReconnectScreen, TimeUpScreen, WaitingScreen } from "@/features/games/hack/screens/transition-screens";
import { LobbyScreen } from "@/features/games/hack/screens/lobby-screen";
import { ResultScreen } from "@/features/games/hack/screens/result-screen";
import { PlayScreen } from "@/features/games/hack/screens/play-screen";
import { GAME_EXIT_ROOM, GameExit } from "@/features/games/ui/game-exit";
import { QuestionCard, type RoundCopy } from "@/features/games/ui/question-card";
import { MONO, useHackPhone, formatClock, petFor } from "@/features/games/hack/ui/hack-ui";
import { hk } from "@/features/games/hack/hack-tokens";
import { roomProblem } from "@/features/games/room-problem";
import { remainingMs, selectHackScreen, type RoomViewState } from "@/features/games/room-state";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { useGameSocket } from "@/features/games/use-game-socket";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { studentPath } from "@/platform/workspaces/workspace-paths";
import ergEnterpriseTheme from "@/themes/erg-enterprise-theme";

const SUBMIT_GAP_MS = 1000;
const QUESTION_COPY: RoundCopy<"ASK"> = { ASK: { title: "Trả lời để mở ô bí mật", hint: "Đúng thì được mở 1 trong 3 ô" } };
/** The exit button as a game key instead of navy glass. */
const EXIT_SX = { borderRadius: `${hk.radius.chip}px`, border: `1px solid ${hk.color.dim}`, background: hk.color.panel, boxShadow: "none", color: hk.color.text };

type HackRoomViewProps = {
  state: RoomViewState;
  /** The student's own PET species; without one their id gives them a PET like everybody else's. */
  petSpecies?: string;
  room: RoomSummary | undefined;
  send: (message: ClientMessage) => boolean;
  retryNow: () => void;
};

/** Student game room: socket state in, one screen out (screens 02-15; 08-12 are a later batch). */
export function HackRoom({ roomId }: { roomId: string }) {
  const { state, send, retryNow } = useGameSocket(roomId);
  const room = useQuery({ queryKey: ["games", "room", roomId], queryFn: () => fetchGameRoom(roomId), staleTime: 60_000, retry: 1 });
  // Same query as the PET pages, so it is usually already in the cache.
  const { portal, accountId = "" } = getAuthScope();
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: portal === "elearning" && Boolean(accountId), retry: false }).data;
  const species = pet && !pet.paused && pet.hatched && pet.species ? pet.species : undefined;
  return <HackRoomView state={state} room={room.data} petSpecies={species} send={send} retryNow={retryNow} />;
}

/** Teacher paused the room: yellow strip over the current screen; answers are locked and the clock is frozen. */
function PausedBanner({ phone, clock }: { phone: boolean; clock: string }) {
  const c = hk.color;
  return (
    <Box role="status" sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", bgcolor: c.amberPanel, borderBottom: `2px solid ${c.yellow}`, color: c.amberSoft, padding: phone ? "8px 14px" : "10px 24px", paddingRight: GAME_EXIT_ROOM, fontSize: phone ? hk.fs[12] : hk.fs[14], fontWeight: hk.font.weightBold }}>
      <span>{phone ? "GIÁO VIÊN TẠM DỪNG" : "GIÁO VIÊN TẠM DỪNG · đồng hồ đứng yên, chờ giáo viên cho chạy tiếp"}</span>
      <Box component="span" sx={{ ...MONO, color: c.yellow }}>{clock}</Box>
    </Box>
  );
}

/** The state machine as a pure view of `state`; the dev preview feeds it fixed states instead of a socket. */
export function HackRoomView(props: HackRoomViewProps) {
  const phone = useHackPhone();
  const navigate = useNavigate();
  const leave = useCallback(() => { void navigate({ href: studentPath("/games") }); }, [navigate]);
  const paused = props.state.phase === "PAUSED" && selectHackScreen(props.state) !== "RESULT";
  return (
    <>
      <HackRoomScreen {...props} leave={leave} />
      {paused ? <PausedBanner phone={phone} clock={formatClock(props.state.pausedRemainingMs ?? 0)} /> : null}
      <GameExit state={props.state} onLeave={leave} sx={EXIT_SX} />
    </>
  );
}

function HackRoomScreen({ state, room, petSpecies, send, retryNow, leave }: HackRoomViewProps & { leave: () => void }) {
  const phone = useHackPhone();
  const shownAt = useRef(0);
  const questionId = state.question?.question.id;

  useEffect(() => {
    shownAt.current = Date.now();
  }, [questionId]);

  useEffect(() => {
    if (state.error) toast.error(state.error.message);
  }, [state.error]);

  const getRemainingMs = useCallback((nowMs: number) => remainingMs(state, nowMs), [state]);
  const next = useCallback(() => { send({ type: "next", data: {} }); }, [send]);
  const pick = useCallback((slot: number) => { send({ type: "loot.pick", data: { slot } }); }, [send]);
  const password = useCallback((word: string) => { send({ type: "password", data: { word } }); }, [send]);
  const aim = useCallback((playerId: string) => { send({ type: "hack.aim", data: { playerId } }); }, [send]);
  const guess = useCallback((option: number) => { send({ type: "hack.guess", data: { option } }); }, [send]);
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
  const myPet = petSpecies ?? petFor(me?.playerId ?? "");
  const problem = roomProblem(state);
  if (problem && !state.ended) return <Box sx={{ p: 3 }}><ErgErrorState title={problem.title} description={problem.text} action={<Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}><ErgButton onClick={retryNow}>Thử lại</ErgButton><ErgButton variant="outlined" onClick={leave}>Về trang trò chơi</ErgButton></Box>} /></Box>;

  switch (screen) {
    case "LOBBY":
      return <LobbyScreen phone={phone} me={me} myPet={myPet} lobby={state.lobby} room={room} passwords={state.passwords} onPassword={password} onLeave={leave} />;
    case "COUNTDOWN":
      return <CountdownScreen phone={phone} startsAt={state.countdownStartsAt} clockOffsetMs={state.clockOffsetMs} questionCount={room?.questionCount} durationMinutes={room?.durationMinutes} />;
    case "QUESTION":
    case "LOOT":
    case "LOOT_RESULT":
    case "HACK_TARGET":
    case "HACK_GUESS": {
      if (!me) return <WaitingScreen phone={phone} />;
      const q = screen === "QUESTION" ? state.question : null;
      const r = state.answerResult;
      return (
        <PlayScreen phone={phone} me={me} myPet={myPet} step={screen} getRemainingMs={getRemainingMs} locked={locked} loot={state.lootResult} targets={state.hackTargets} guess={state.hackGuess} hack={state.hackResult} hacked={state.hacked} board={state.leaderboard} onPick={pick} onAim={aim} onGuess={guess} onNext={next}>
          {q ? (
            // The card is a white sheet: under the dark theme of the game its answers would be pale on pale.
            <ThemeProvider theme={ergEnterpriseTheme}>
              <QuestionCard
                key={q.question.id}
                kind="ASK"
                copy={QUESTION_COPY}
                total={1}
                marks={r ? [r.correct] : []}
                question={q.question}
                outcome={r ? { correct: r.correct, known: Boolean(r.correctAnswer), solution: r.solution ?? "" } : null}
                locked={locked}
                onSubmit={(answer) => submit(q.question.id, answer)}
                onNext={next}
                quick
              />
            </ThemeProvider>
          ) : null}
        </PlayScreen>
      );
    }
    case "RECONNECT":
      return <ReconnectScreen phone={phone} attempt={state.attempt} failed={state.connection === "failed"} droppedClock={state.droppedAtMs ? formatClock(remainingMs(state, state.droppedAtMs)) : null} me={me} onRetry={retryNow} onLeave={leave} />;
    case "TIME_UP":
      return <TimeUpScreen phone={phone} me={me} questionCount={room?.questionCount} />;
    case "RESULT":
      return state.ended ? <ResultScreen phone={phone} ended={state.ended} myPet={myPet} room={room} onLeave={leave} /> : <WaitingScreen phone={phone} />;
    case "WAITING":
      return <WaitingScreen phone={phone} done />;
    default:
      return <WaitingScreen phone={phone} />;
  }
}

