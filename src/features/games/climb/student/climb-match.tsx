// The running match of one student: stages, the rope to the mates and what the teacher gets to see.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";

import type { RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { readRopeMessage } from "@/features/games/climb/engine/climb-rope";
import type { ClimbGame } from "@/features/games/climb/engine/start-climb";
import { chosenPet } from "@/features/games/climb/student/chosen-pet";
import { ClimbPlay } from "@/features/games/climb/student/climb-play";
import { firstMap, firstRun, ledgesOf, levelOf, myTeam, stageOf, type ClimbRun } from "@/features/games/climb/student/climb-run";
import { useRounds } from "@/features/games/use-rounds";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { MAP_NAMES, STAGE_METERS, stageMap } from "@/features/games/climb/ui/map-names";
import type { ClientMessage, PlayerState } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { useNow } from "@/features/games/use-now";

const BANNER_MS = 2600;
const REPORT_MS = 500;
/** The clock turns yellow for the last seconds. */
const HURRY_MS = 30_000;

/** Takes what a player of the same group sent. */
export type ClimbMailbox = { receive: (from: string, message: unknown) => void };

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại" variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? "warning.light" : undefined }}>{formatClock(left)}</Typography>;
}

type ClimbMatchProps = { ref: Ref<ClimbMailbox>; state: RoomViewState; me: PlayerState; send: (message: ClientMessage) => boolean };

export function ClimbMatch({ ref, state, me, send }: ClimbMatchProps) {
  const [run, setRun] = useState<ClimbRun>(() => firstRun(me, state.round));
  const [atTop, setAtTop] = useState(false);
  const game = useRef<ClimbGame | null>(null);
  /** The last word of every mate, for a scene that is still loading. */
  const inbox = useRef(new Map<string, unknown>());
  const report = useRef({ meters: 0, hearts: 0, sent: "" });
  const rounds = useRounds<RoundKind>(state, send);

  const first = firstMap(state.settings);
  const { stage } = run;
  const map = stageMap(first, stage);
  const roped = state.settings?.mode === "ROPE";
  const held = state.phase !== "RUNNING" || state.connection !== "open";

  const team = myTeam(state.teams, me.playerId);
  const others = useMemo(() => team?.members.filter(({ playerId }) => playerId !== me.playerId) ?? [], [team, me.playerId]);
  const mates = useMemo(() => (roped ? others.map(({ playerId, online }) => ({ id: playerId, away: !online })) : []), [roped, others]);

  // The server's clock, the same for everybody on the rope; pauses move its zero on.
  const zero = useRef(0);
  useEffect(() => {
    zero.current = state.clockZero - state.clockOffsetMs;
  });
  const [pet] = useState(chosenPet);
  const setup = {
    ...run.setup,
    pet,
    level: levelOf(state.settings) ?? undefined,
    // After a reload the mates may have gone on.
    board: run.setup.board || (run.setup.resume !== undefined && run.setup.resume.opening === undefined),
    rope: roped
      ? { me: me.playerId, mates, clock: () => (Date.now() - zero.current) / 1000, send: (message: object) => void send({ type: "team", data: { ...message, stage } }) }
      : undefined,
  };

  const deliver = (from: string, message: unknown) => {
    const theirs = stageOf(message);
    if (!roped || theirs === null || theirs < stage) return;
    if (theirs > stage) {
      // A mate reached the summit: the rope takes everybody along to the next stage.
      if (!atTop) {
        setRun({ stage: theirs, setup: { board: true } });
        rounds.cancel();
      }
      return;
    }
    const known = readRopeMessage(message, ledgesOf(map));
    if (known) game.current?.receive(from, known);
  };
  const latest = useRef(deliver);
  useLayoutEffect(() => {
    latest.current = deliver;
  });
  useImperativeHandle(ref, () => ({
    receive: (from, message) => {
      inbox.current.set(from, message);
      latest.current(from, message);
    },
  }), []);

  const onGame = useCallback((next: ClimbGame | null) => {
    game.current = next;
    if (next) for (const [from, message] of inbox.current) latest.current(from, message);
  }, []);

  useEffect(() => {
    if (!atTop) return undefined;
    const timer = window.setTimeout(() => {
      setAtTop(false);
      setRun((current) => ({ stage: current.stage + 1, setup: {} }));
    }, BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [atTop]);

  // Back online: the mates may be far above by now.
  const online = state.connection === "open";
  const wasOnline = useRef(online);
  useEffect(() => {
    if (online && !wasOnline.current) game.current?.board();
    wasOnline.current = online;
  }, [online]);

  useEffect(() => {
    if (held) return undefined;
    const timer = window.setInterval(() => {
      if (!game.current) return;
      const { meters, hearts, sent } = report.current;
      const data = { value: stage * STAGE_METERS + meters, stage, lives: hearts, activity: game.current.activity() };
      const key = JSON.stringify(data);
      if (key !== sent && send({ type: "progress", data })) report.current.sent = key;
    }, REPORT_MS);
    return () => window.clearInterval(timer);
  }, [held, send, stage]);
  const onMove = useCallback((meters: number, hearts: number) => {
    Object.assign(report.current, { meters, hearts });
  }, []);

  return (
    <>
      <ClimbPlay
        key={stage}
        map={map}
        stage={stage}
        setup={setup}
        mates={mates}
        rounds={rounds}
        held={held}
        onGame={onGame}
        onMove={onMove}
        onFinish={() => setAtTop(true)}
        corner={
          <>
            <Clock state={state} />
            {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank}</Typography>}
            {team && <Typography variant="caption" component="p" noWrap sx={{ maxWidth: 200 }}>{roped ? "Cặp" : "Đội"} {team.no}: {others.map(({ displayName }) => displayName).join(", ") || "chưa có bạn"}</Typography>}
          </>
        }
      />
      {atTop && (
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)" }}>
          <Box role="status" sx={{ ...gamePanelSx, px: 5, py: 3, textAlign: "center" }}>
            <Typography variant="h4" component="p">Tới đỉnh {(stage + 1) * STAGE_METERS} m!</Typography>
            <Typography sx={{ mt: 1 }}>Sang màn {stage + 2}: {MAP_NAMES[stageMap(first, stage + 1)]}</Typography>
          </Box>
        </Box>
      )}
    </>
  );
}
