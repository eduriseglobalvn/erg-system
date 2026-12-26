// The PET of whoever hit: it cheers beside its owner's sea, runs over to the sea that was hit and teases there. Looks only.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { readPetLook } from "@/features/games/climb/engine/climb-pet";
import { visitWords } from "@/features/games/sea/engine/sea-talk";
import { LIGHTNING, type SeaShell, type SeaView } from "@/features/games/sea/engine/sea-view";

const FRAME = 160;
const FRAMES = 10;
const CLIPS = ["cheer", "run", "dance"] as const;
const SHOTS = CLIPS.flatMap((clip) => Array.from({ length: FRAMES }, (_, index) => ({ clip, at: index / FRAMES })));
/** After the shell landed (it flies for 760 ms). */
const WAIT_MS = 800;
const STEPS = { cheer: 900, run: 800, dance: 1300 } as const;
const STILL_MS = 1600;
/** More than this waiting is old news. */
const QUEUE = 3;

export type PetVisit = { key: string; look: string; /** Whose PET it is; null: the player's own. */ owner: string | null; /** Percent of the screen's width: its owner's sea, and the sea it teases at. */ from: number; to: number; words: { cheer: string; tease: string } };
const MINE = 24;
const TARGET = 76;
/** Somebody whose sea is not on the screen: from their card at the right edge. */
const CARD = 91;

/** One visit for each player who hit another since the last look, as far as this player is one of the two. */
export function petVisits(shells: readonly SeaShell[], view: SeaView, targetId: string): PetVisit[] {
  const rivals = new Map(view.rivals.map((rival) => [rival.id, rival]));
  const visits = new Map<string, PetVisit>();
  for (const shell of shells) {
    const { by, to, hit, cell } = shell;
    const [shooter, victim] = [rivals.get(by), rivals.get(to)];
    // Between two others: nothing to do with this player. Lightning has no PET.
    if (!hit || by === LIGHTNING || (shooter && victim)) continue;
    const at = (id: string) => (id === targetId ? TARGET : CARD);
    visits.set(`${by}>${to}`, { key: `${view.turn}:${by}:${to}:${cell}`, look: shooter ? shooter.pet : view.pet, owner: shooter ? shooter.name : null, from: shooter ? at(by) : MINE, to: victim ? at(to) : MINE, words: visitWords(shell, view.turn, shooter ? shooter.name : null) });
  }
  return [...visits.values()];
}

const stillOf = (look: string) => {
  const pet = readPetLook(look);
  return pet ? `/pets3d/${pet.species}.webp` : "/pets/egg/idle.webp";
};

export const PetFace = ({ look, size }: { look: string; size: number }) => <Box component="img" src={stillOf(look)} alt="" sx={{ width: size, height: size, flex: "none", objectFit: "contain" }} />;

/** Every look is drawn once into a sheet of frames; "" when that did not work, and the still picture stays. */
const sheets = new Map<string, Promise<string>>();
async function bake(look: string): Promise<string> {
  const pet = readPetLook(look);
  if (!pet) return "";
  const { bakePetSheet } = await import("@/features/elearning/student-pet/pet-stage-3d");
  const sheet = await bakePetSheet(pet.species, pet.level, { w: FRAME, h: FRAME, ox: FRAME / 2, oy: FRAME - 12 }, SHOTS, FRAMES);
  const blob = await new Promise<Blob | null>((done) => (sheet ? sheet.toBlob(done) : done(null)));
  return blob ? URL.createObjectURL(blob) : "";
}
function sheetOf(look: string): Promise<string> {
  if (!sheets.has(look)) sheets.set(look, bake(look).catch(() => ""));
  return sheets.get(look)!;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Visit({ visit, onDone }: { visit: PetVisit; onDone: () => void }) {
  const [sheet, setSheet] = useState("");
  const [step, setStep] = useState<"wait" | keyof typeof STEPS>("wait");
  const [still] = useState(calm);
  const { look, from, to } = visit;

  useEffect(() => {
    let gone = false;
    if (!still) void sheetOf(look).then((url) => !gone && setSheet(url));
    return () => {
      gone = true;
    };
  }, [look, still]);
  useEffect(() => {
    // Without motion it is simply there, teasing.
    const plan = still ? [[WAIT_MS, "dance"] as const] : [[WAIT_MS, "cheer"] as const, [WAIT_MS + STEPS.cheer, "run"] as const, [WAIT_MS + STEPS.cheer + STEPS.run, "dance"] as const];
    const timers = plan.map(([at, next]) => setTimeout(setStep, at, next));
    timers.push(setTimeout(onDone, plan[plan.length - 1][0] + (still ? STILL_MS : STEPS.dance)));
    return () => timers.forEach(clearTimeout);
  }, [still, onDone]);

  if (step === "wait") return null;
  const there = step !== "cheer";
  const words = step === "cheer" ? visit.words.cheer : step === "dance" ? visit.words.tease : null;
  return (
    // Aside of the middle of the sea, so the squares stay in sight; the shooter goes on clicking through it.
    <Box aria-hidden sx={{ position: "absolute", left: `${there ? to : from}%`, bottom: 98, width: FRAME, height: FRAME, ml: `${-FRAME / 2}px`, pointerEvents: "none", transition: step === "run" ? `left ${STEPS.run}ms linear` : "none" }}>
      {words && <Typography variant="subtitle1" component="p" sx={{ position: "absolute", left: "50%", bottom: "96%", transform: "translateX(-50%)", px: 1.75, py: 0.25, borderRadius: "16px", whiteSpace: "nowrap", color: "rgba(20,30,70,1)", bgcolor: "common.white", boxShadow: "0 4px 12px rgba(8,16,40,.45)" }}>{words}</Typography>}
      <Box
        sx={{
          width: FRAME, height: FRAME, filter: "drop-shadow(0 6px 5px rgba(8,16,40,.45))", transform: to < from && step !== "cheer" ? "scaleX(-1)" : "none",
          ...(sheet
            ? { backgroundImage: `url(${sheet})`, backgroundPositionY: -CLIPS.indexOf(step) * FRAME, animation: `sea-pet ${step === "run" ? 460 : 800}ms steps(${FRAMES}) infinite`, "@keyframes sea-pet": { from: { backgroundPositionX: 0 }, to: { backgroundPositionX: -FRAME * FRAMES } } }
            : { background: `url(${stillOf(look)}) 50% 100% / contain no-repeat`, ...(!still && { animation: "sea-pet-hop 380ms ease-in-out infinite alternate", "@keyframes sea-pet-hop": { to: { translate: "0 -22px" } } }) }),
        }}
      />
    </Box>
  );
}

/** One visit after the other. */
export function SeaPets({ visits, onDone }: { visits: readonly PetVisit[]; onDone: () => void }) {
  return visits.length > 0 ? <Visit key={visits[0].key} visit={visits[0]} onDone={onDone} /> : null;
}

export const queued = (now: readonly PetVisit[], more: readonly PetVisit[]) => [...now, ...more].slice(0, QUEUE);
