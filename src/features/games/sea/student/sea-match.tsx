// One player's match: the server's view of their group in, shots out. Questions come through the shared rounds.
import Box from "@mui/material/Box";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ClientMessage } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import type { SeaScene, SeaStage } from "@/features/games/sea/engine/sea-stage";
import { boardsOf, describeShots, firstFree, moveAim, newShots, newlySunk, type SeaView } from "@/features/games/sea/engine/sea-view";
import { SeaFlat } from "@/features/games/sea/student/sea-flat";
import { PhaseSeconds, SeaHud } from "@/features/games/sea/student/sea-hud";
import { SeaNotice } from "@/features/games/sea/student/sea-screens";
import { SEA_ROUND_COPY, type SeaRound } from "@/features/games/sea/ui/sea-copy";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useRounds } from "@/features/games/use-rounds";

/** How long the result of an answer stays before the sea comes back. */
const RIGHT_SHOWN_MS = 900;
const WRONG_SHOWN_MS = 2500;

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** `?flat` in the address asks for the flat boards, `?3d` keeps 3D however slowly it draws. */
const asked = (name: string) => new URLSearchParams(window.location.search).has(name);

type Notes = { fired: string | null; taken: string | null };

/** What landed on either sea between two views, in words. */
function landed(before: SeaView, now: SeaView): Notes {
  const [was, is] = [boardsOf(before), boardsOf(now)];
  return {
    fired: describeShots(newShots(was.target, is.target), newlySunk(was.target, is.target).length, false),
    taken: describeShots(newShots(was.mine, is.mine), newlySunk(was.mine, is.mine).length, true),
  };
}

type SeaMatchProps = { state: RoomViewState; send: (message: ClientMessage) => boolean };

export function SeaMatch({ state, send }: SeaMatchProps) {
  const view = state.sea;
  const rounds = useRounds<SeaRound>(state, send);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stage = useRef<SeaStage | null>(null);
  const [flat, setFlat] = useState(() => asked("flat") || !hasWebGL());
  const [picked, setPicked] = useState<number | null>(null);
  const [seen, setSeen] = useState(view);
  const [notes, setNotes] = useState<Notes>({ fired: null, taken: null });
  const live = state.phase === "RUNNING" && state.connection === "open";

  // A new view: say what landed since the last one.
  if (view !== seen) {
    setSeen(view);
    if (view && seen) {
      const { fired, taken } = landed(seen, view);
      // Both players fire at once: a shot of the rival must not wipe out what the player just hit.
      if (fired || taken) setNotes((last) => ({ fired: fired ?? last.fired, taken: taken ?? last.taken }));
    }
  }

  const armed = live && view?.phase === "FIRE" && view.shells > 0;
  const aim = armed ? (picked ?? firstFree(view.target.shot)) : null;
  const card = rounds.card && (view?.phase === "ASK" || rounds.card.outcome) ? rounds.card : null;
  const covered = card !== null || !live;
  const scene = useMemo<SeaScene | null>(
    () => (view ? { ...boardsOf(view), names: { mine: "Biển của bạn", target: view.target.name ? `Biển của ${view.target.name}` : "Biển của máy" }, aim, armed, covered } : null),
    [view, aim, armed, covered],
  );

  /** Squares already asked for, so a double click or a held key sends one shell. */
  const fired = useRef(new Set<string>());
  const fire = useCallback((cell: number) => {
    if (!armed || view.target.shot[cell] !== 0) return;
    const shot = `${view.target.no}:${view.turn}:${cell}`;
    if (fired.current.has(shot)) return;
    if (send({ type: "sea.fire", data: { cell } })) fired.current.add(shot);
  }, [armed, send, view]);

  // What the stage calls back and is told: the handlers and the scene of the latest render.
  const latest = useRef({ fire, scene });
  useEffect(() => {
    latest.current = { fire, scene };
  });

  useEffect(() => {
    const parent = stageRef.current;
    if (flat || !parent) return undefined;
    let gone = false;
    void import("@/features/games/sea/engine/sea-stage-3d")
      .then(({ startSea3d }) => {
        if (gone) return;
        stage.current = startSea3d(parent, { onAim: setPicked, onPick: (cell) => latest.current.fire(cell), onLost: () => setFlat(true) }, { keep: asked("3d") });
        if (latest.current.scene) stage.current.setScene(latest.current.scene);
      })
      // No WebGL after all, or the 3D code did not load.
      .catch(() => setFlat(true));
    return () => {
      gone = true;
      stage.current?.destroy();
      stage.current = null;
    };
  }, [flat]);
  useEffect(() => {
    if (scene) stage.current?.setScene(scene);
  }, [scene]);

  // This turn's question, asked for once; the same one comes back when the time ran out on it.
  const askedTurn = useRef(0);
  const { open, next } = rounds;
  const turn = view?.turn ?? 0;
  const toAnswer = live && view?.phase === "ASK" && view.right === null;
  useEffect(() => {
    if (!toAnswer || askedTurn.current === turn) return;
    askedTurn.current = turn;
    open("SHOT");
  }, [toAnswer, turn, open]);

  // An answered question closes by itself, also the one found open after a reload.
  const answered = state.round?.open === true && state.answerResult !== null;
  const right = state.answerResult?.correct === true;
  useEffect(() => {
    if (!answered) return undefined;
    const timer = setTimeout(next, right ? RIGHT_SHOWN_MS : WRONG_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [answered, right, next]);

  useEffect(() => {
    if (!armed || card) return undefined;
    const onKey = (event: KeyboardEvent) => {
      const from = aim ?? 0;
      const moved = moveAim(from, event.key);
      if (moved !== null) {
        event.preventDefault();
        setPicked(moved);
        // A square that is a button fires by itself.
      } else if ((event.key === "Enter" || event.key === " ") && !(event.target instanceof Element && event.target.closest("button, a, input"))) {
        event.preventDefault();
        latest.current.fire(from);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [armed, card, aim]);

  return (
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", color: "common.white" }}>
      {/* Always there, so the 3D stage has its place before the first view arrives. */}
      {flat ? scene && <SeaFlat scene={scene} onAim={setPicked} onPick={fire} /> : <Box ref={stageRef} sx={{ position: "absolute", inset: 0, typography: "subtitle1" }} />}
      {view ? <SeaHud state={state} view={view} flat={flat} note={[notes.fired, notes.taken].filter(Boolean).join(" ") || null} /> : <SeaNotice backdrop title="Đang xếp đội tàu…" text="Chờ một chút, biển sắp hiện ra." />}
      {view && card && (
        <>
          <QuestionCard {...card} copy={SEA_ROUND_COPY} key={card.key} quick onSubmit={rounds.answer} onNext={rounds.next} />
          {view.phase === "ASK" && !card.outcome && (
            <Box sx={{ position: "absolute", left: "50%", top: 6, transform: "translateX(-50%)", typography: "subtitle1", display: "flex", alignItems: "center", gap: 1, px: 1.5, py: 0.25, borderRadius: "999px", bgcolor: "rgba(12,24,52,.85)" }}>
              Thời gian trả lời <PhaseSeconds state={state} deadline={view.deadline} />
            </Box>
          )}
        </>
      )}
    </Box>
  );
}
