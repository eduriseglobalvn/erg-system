// One player's match: the server's view of their group in, shots out. Questions come through the shared rounds.
import Box from "@mui/material/Box";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ClientMessage } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import type { SeaScene, SeaStage } from "@/features/games/sea/engine/sea-stage";
import { SIDE, describeFired, describeTaken, firstFree, mineBoard, moveAim, newShells, rivalBoard, targetOf, type SeaView } from "@/features/games/sea/engine/sea-view";
import { SeaDock } from "@/features/games/sea/student/sea-dock";
import { SeaFlat, flatCellAt } from "@/features/games/sea/student/sea-flat";
import { PhaseSeconds, SeaHud } from "@/features/games/sea/student/sea-hud";
import { usePetTalk } from "@/features/games/sea/student/pet-talk";
import { SeaPets, petVisits, queued, type PetVisit } from "@/features/games/sea/student/sea-pets";
import { usePlacing } from "@/features/games/sea/student/sea-placing";
import { SeaNotice } from "@/features/games/sea/student/sea-screens";
import { useMyPet } from "@/features/games/sea/student/use-my-pet";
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

/** What this player hit and lost between two views, in words. */
function landed(before: SeaView, now: SeaView): Notes {
  const shells = newShells(before, now);
  const names = new Map(now.rivals.map(({ id, name }) => [id, name]));
  const nameOf = (id: string) => names.get(id) || "Máy";
  return {
    fired: describeFired(shells.filter(({ by }) => !names.has(by)), now.side, (id) => (now.rivals.length > 1 ? nameOf(id) : "")),
    taken: describeTaken(shells.filter(({ to }) => !names.has(to)), now.side, nameOf),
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
  const [chosen, setChosen] = useState<string | null>(null);
  const [visits, setVisits] = useState<readonly PetVisit[]>([]);
  const [pictures, setPictures] = useState<readonly string[]>([]);
  const live = state.phase === "RUNNING" && state.connection === "open";

  const target = view ? targetOf(view, chosen) : null;
  const targetId = target?.id ?? "";
  const choose = useCallback((id: string) => {
    setChosen(id);
    setPicked(null);
  }, []);
  const placingNow = view?.phase === "PLACE";
  const side = view?.side ?? SIDE;
  const placing = usePlacing(side, live && placingNow && !view.ready, send, (x, y) => (flat ? flatCellAt(x, y) : (stage.current?.cellAt(x, y) ?? null)));

  // A new view: say what landed since the last one, and let the PETs out.
  if (view !== seen) {
    setSeen(view);
    if (view && seen) {
      const { fired, taken } = landed(seen, view);
      // Both players fire at once: a shot of the rival must not wipe out what the player just hit.
      if (fired || taken) setNotes((last) => ({ fired: fired ?? last.fired, taken: taken ?? last.taken }));
      const more = petVisits(newShells(seen, view), view, targetId);
      if (more.length > 0) setVisits((now) => queued(now, more));
    }
  }

  const armed = live && view?.phase === "FIRE" && view.shells > 0;
  const aim = armed && target ? (picked ?? firstFree(target.shot, side)) : null;
  const card = rounds.card && (view?.phase === "ASK" || rounds.card.outcome) ? rounds.card : null;
  const covered = card !== null || !live;
  const talk = usePetTalk(view, covered);
  const { ships, ghost } = placing;
  const scene = useMemo<SeaScene | null>(() => {
    if (!view || !target) return null;
    const mine = mineBoard(view);
    return {
      mine: placingNow && !view.ready ? { ...mine, ships } : mine,
      target: rivalBoard(view.side, target),
      targetId: target.id,
      names: { mine: "Biển của bạn", target: target.name ? `Biển của ${target.name}` : "Biển của máy" },
      aim, armed, covered,
      placing: placingNow ? { held: ghost } : null,
    };
  }, [view, target, aim, armed, covered, placingNow, ships, ghost]);

  /** Squares already asked for, so a double click or a held key sends one shell. */
  const fired = useRef(new Set<string>());
  const fire = useCallback((cell: number) => {
    if (!armed || !target || target.shot[cell] !== 0) return;
    const shot = `${target.id}:${target.no}:${view.turn}:${cell}`;
    if (fired.current.has(shot)) return;
    if (send({ type: "sea.fire", data: { target: target.id, cell } })) fired.current.add(shot);
  }, [armed, send, target, view]);

  // The others see this player's PET when it comes to tease them.
  const pet = useMyPet();
  const shown = view?.pet;
  useEffect(() => {
    if (live && pet && shown !== undefined && shown !== pet) send({ type: "sea.pet", data: { look: pet } });
  }, [live, pet, shown, send]);
  const petGone = useCallback(() => setVisits((now) => now.slice(1)), []);

  // What the stage calls back and is told: the handlers and the scene of the latest render.
  const latest = useRef({ fire, scene });
  useEffect(() => {
    latest.current = { fire, scene };
  });

  const ready = view !== null;
  useEffect(() => {
    const parent = stageRef.current;
    // The size of the seas comes with the first view.
    if (flat || !parent || !ready) return undefined;
    let gone = false;
    void import("@/features/games/sea/engine/sea-stage-3d")
      .then(({ startSea3d }) => {
        if (gone) return;
        stage.current = startSea3d(parent, { onAim: setPicked, onPick: (cell) => latest.current.fire(cell), onPictures: setPictures, onLost: () => setFlat(true) }, { side, keep: asked("3d") });
        if (latest.current.scene) stage.current.setScene(latest.current.scene);
      })
      // No WebGL after all, or the 3D code did not load.
      .catch(() => setFlat(true));
    return () => {
      gone = true;
      stage.current?.destroy();
      stage.current = null;
    };
  }, [flat, ready, side]);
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
      const moved = moveAim(from, event.key, side);
      const rival = view?.rivals[Number(event.key) - 1];
      if (moved !== null) {
        event.preventDefault();
        setPicked(moved);
      } else if (rival) {
        choose(rival.id);
        // A square that is a button fires by itself.
      } else if ((event.key === "Enter" || event.key === " ") && !(event.target instanceof Element && event.target.closest("button, a, input"))) {
        event.preventDefault();
        latest.current.fire(from);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [armed, card, aim, side, view, choose]);

  return (
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", color: "common.white", background: "radial-gradient(120% 90% at 50% 40%, hsl(212, 62%, 25%), hsl(222, 62%, 9%))" }}>
      <Box onPointerDown={(event) => event.button === 0 && placing.grab(event.clientX, event.clientY)} sx={{ position: "absolute", inset: 0, ...(placingNow && { touchAction: "none" }) }}>
        {/* Always there, so the 3D stage has its place before the first view arrives. */}
        {flat ? scene && <SeaFlat scene={scene} onAim={setPicked} onPick={fire} /> : <Box ref={stageRef} sx={{ position: "absolute", inset: 0, typography: "subtitle1" }} />}
      </Box>
      {view && target ? <SeaHud state={state} view={view} target={target} flat={flat} note={[notes.fired, notes.taken].filter(Boolean).join(" ") || null} talk={talk} onChoose={choose} /> : <SeaNotice backdrop title="Đang ra khơi…" text="Chờ một chút, biển sắp hiện ra." />}
      {view && placingNow && <SeaDock view={view} talk={talk.mine} placing={placing} pictures={flat ? [] : pictures} />}
      {!card && <SeaPets visits={visits} onDone={petGone} />}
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
