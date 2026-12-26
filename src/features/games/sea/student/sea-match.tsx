// One player's match: the server's view of their group in, shots out. Questions come through the shared rounds.
import Box from "@mui/material/Box";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ClientMessage } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import type { SeaScene, SeaStage } from "@/features/games/sea/engine/sea-stage";
import type { Water } from "@/features/games/sea/engine/sea-fleet";
import { REACH, blockAt, levelOf, type SeaTool } from "@/features/games/sea/engine/sea-levels";
import { LIGHTNING, describeFired, describeTaken, firstFree, mineBoard, moveAim, newShells, rivalBoard, rocksOf, targetOf, type SeaView } from "@/features/games/sea/engine/sea-view";
import { SeaDock } from "@/features/games/sea/student/sea-dock";
import { SeaFlat, flatCellAt } from "@/features/games/sea/student/sea-flat";
import { PhaseSeconds, SeaHud } from "@/features/games/sea/student/sea-hud";
import { usePetTalk } from "@/features/games/sea/student/pet-talk";
import { LevelBanner } from "@/features/games/sea/student/sea-level";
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
    fired: describeFired(shells.filter(({ by }) => by !== LIGHTNING && !names.has(by)), now.side, (id) => (now.rivals.length > 1 ? nameOf(id) : "")),
    taken: describeTaken(shells.filter(({ to }) => !names.has(to)), now.side, nameOf),
  };
}

/** Where lightning fell this turn, in the player's sea and in the one they look at. */
function struckBy({ shots, rivals }: SeaView, targetId: string) {
  const known = new Set(rivals.map(({ id }) => id));
  const at = (mine: boolean) => shots.flatMap(({ by, to, cell }) => (by === LIGHTNING && (mine ? !known.has(to) : to === targetId) ? [cell] : []));
  return { mine: at(true), target: at(false) };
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
  const [pictures, setPictures] = useState<Readonly<Record<number, string>>>({});
  const [tool, setTool] = useState<SeaTool>("shell");
  const live = state.phase === "RUNNING" && state.connection === "open";

  const target = view ? targetOf(view, chosen) : null;
  const targetId = target?.id ?? "";
  const choose = useCallback((id: string) => {
    setChosen(id);
    setPicked(null);
  }, []);
  const placingNow = view?.phase === "PLACE";
  const level = view?.level ?? 1;
  const { side, sizes, shot } = { side: view?.side ?? 6, sizes: view?.sizes.join() ?? "", shot: view ? rocksOf(view.mine.shot).join() : "" };
  // The same object for the whole level, and another one for the next, also when both seas are alike.
  const water = useMemo<Water>(() => ({ level, side, sizes: sizes ? sizes.split(",").map(Number) : [], rocks: shot ? shot.split(",").map(Number) : [] }), [level, side, sizes, shot]);
  const placing = usePlacing(water, live && placingNow && !view.ready, send, (x, y) => (flat ? flatCellAt(x, y) : (stage.current?.cellAt(x, y) ?? null)));

  // A new view: say what landed since the last one, and let the PETs out.
  if (view !== seen) {
    setSeen(view);
    // What was in hand is used up, or was for a level that is over.
    if (!view || (tool === "radar" ? view.radars : view.bigShells) === 0 || view.phase !== "FIRE") setTool("shell");
    if (view && seen && view.level !== seen.level) {
      setNotes({ fired: null, taken: null });
      setPicked(null);
    }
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
      aim: aim === null ? null : blockAt(aim, REACH[tool], view.side),
      reach: REACH[tool],
      scans: view.scans.filter(({ to, no }) => to === target.id && no === target.no),
      struck: struckBy(view, target.id),
      armed, covered,
      placing: placingNow ? { held: ghost } : null,
    };
  }, [view, target, aim, armed, covered, placingNow, ships, ghost, tool]);

  /** Squares already asked for, so a double click or a held key sends one shell. */
  const fired = useRef(new Set<string>());
  const fire = useCallback((cell: number) => {
    if (!armed || !target || (tool === "shell" && target.shot[cell] !== 0)) return;
    const asked = `${target.id}:${target.no}:${view.turn}:${tool}:${cell}`;
    if (fired.current.has(asked)) return;
    const data = { target: target.id, cell: blockAt(cell, REACH[tool], view.side) };
    if (!send(tool === "radar" ? { type: "sea.radar", data } : { type: "sea.fire", data: { ...data, big: tool === "big" } })) return;
    fired.current.add(asked);
    // One click, one use: a second radar or big shell is taken up again on purpose.
    setTool("shell");
  }, [armed, send, target, view, tool]);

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
  const { look } = levelOf(level);
  const pictured = useRef(false);
  useEffect(() => {
    const parent = stageRef.current;
    // The size of the seas comes with the first view.
    if (flat || !parent || !ready) return undefined;
    let gone = false;
    void import("@/features/games/sea/engine/sea-stage-3d")
      .then(({ startSea3d }) => {
        if (gone) return;
        stage.current = startSea3d(parent, { onAim: setPicked, onPick: (cell) => latest.current.fire(cell), onPictures: (all) => {
          pictured.current = true;
          setPictures(all);
        }, onLost: () => setFlat(true) }, { side, look, pictures: !pictured.current, keep: asked("3d") });
        if (latest.current.scene) stage.current.setScene(latest.current.scene);
      })
      // No WebGL after all, or the 3D code did not load.
      .catch(() => setFlat(true));
    return () => {
      gone = true;
      stage.current?.destroy();
      stage.current = null;
    };
  }, [flat, ready, side, look]);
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
      const [wanted, left] = event.key.toLowerCase() === "q" ? (["radar", view?.radars] as const) : event.key.toLowerCase() === "e" ? (["big", view?.bigShells] as const) : [null, 0];
      if (moved !== null) {
        event.preventDefault();
        setPicked(moved);
      } else if (wanted && left) {
        setTool((now) => (now === wanted ? "shell" : wanted));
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
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", color: "common.white", background: `radial-gradient(120% 90% at 50% 40%, ${look.sky[0]}, ${look.sky[1]})` }}>
      <Box onPointerDown={(event) => event.button === 0 && placing.grab(event.clientX, event.clientY)} sx={{ position: "absolute", inset: 0, ...(placingNow && { touchAction: "none" }) }}>
        {/* Always there, so the 3D stage has its place before the first view arrives. */}
        {flat ? scene && <SeaFlat scene={scene} colors={look.water} onAim={setPicked} onPick={fire} /> : <Box ref={stageRef} sx={{ position: "absolute", inset: 0, typography: "subtitle1" }} />}
      </Box>
      {look.weather === "mist" && <Box aria-hidden sx={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(60% 30% at 22% 30%, rgba(225,235,240,.34), transparent), radial-gradient(55% 26% at 78% 62%, rgba(225,235,240,.3), transparent), linear-gradient(rgba(220,230,236,.24), transparent 45%)" }} />}
      {view && target ? <SeaHud state={state} view={view} target={target} flat={flat} note={[notes.fired, notes.taken].filter(Boolean).join(" ") || null} talk={talk} tool={tool} onTool={setTool} onChoose={choose} /> : <SeaNotice backdrop title="Đang ra khơi…" text="Chờ một chút, biển sắp hiện ra." />}
      {view && placingNow && <SeaDock view={view} talk={talk.mine} placing={placing} pictures={flat ? {} : pictures} />}
      {view && placingNow && !view.ready && live && <LevelBanner key={level} view={view} />}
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
