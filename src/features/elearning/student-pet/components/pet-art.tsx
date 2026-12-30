import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import { alpha } from "@mui/material/styles";

import type { PetEgg } from "@/features/elearning/student-pet/api/student-pet-api";
import { boughtEggArt, eggTier, MOTION_CLIP, moodMotion, PET_SPECIES, type PetClip, type PetMood, type PetMotion, speciesName, STAGE_COUNT, tierPaint } from "@/features/elearning/student-pet/pet-model";
import type { PetFigureHandle, PetFigureState } from "@/features/elearning/student-pet/pet-stage-3d";
import { prefersReducedMotion } from "@/lib/platform";

const BASE = import.meta.env.BASE_URL;

/** clip: one exact animation, in place of the motion. turn: the side it runs to. view: "live" plays the motion in 3D; "still" draws one 3D frame (rows of dressed PETs); "loop" plays the species' recorded motion, an animated picture that costs no 3D (lists of many species). */
type Props = { species: string | null; stage: number; size: number; mood?: PetMood; hatched: boolean; motion?: PetMotion; clip?: PetClip; turn?: PetFigureState["turn"]; worn?: readonly string[]; egg?: string | null; view?: "live" | "still" | "loop" };

// The egg renders stand low and right of the frame's centre (measured on the opaque box of the idle frames: 55% / 60%). Shift back to centre.
const CENTER_EGG = "translate(-4%, -10%)";
// Where a PET's feet stand in its frame (pet-stage-3d and the posters frame it so); a level scales the PET around that point.
const FEET = "50% 88%";
// One model for every level: the young ones are drawn smaller, the last two levels glow.
export const STAGE_SCALE = [0.7, 0.76, 0.82, 0.88, 0.94, 1];
/** Pixels from the top of a PetFigure down to the top of the PET's head (pet-stage-3d stands the feet at 88% and fills 68% of the height; a legendary's halo counts as head). */
export function petHeadTop(size: number, stage: number, species: string | null | undefined, hatched = true) {
  if (!hatched) return Math.round(size * 0.15);
  const fill = PET_SPECIES.find((s) => s.key === species)?.tier === "S" ? 0.62 : 0.68;
  return Math.round(size * (0.88 - fill * STAGE_SCALE[Math.min(STAGE_COUNT, Math.max(1, stage)) - 1]));
}
const layer = { display: "block", width: "100%", height: "100%", objectFit: "contain" } as const;

/** An egg by its art folder ("lua_A", "random"; null: the first egg), resting or cracking open. */
export function EggFigure({ egg, size, hatching = false }: { egg: string | null; size: number; hatching?: boolean }) {
  return (
    <Box sx={{ width: size, height: size, flex: "none", transform: CENTER_EGG }}>
      <Box component="img" src={`${BASE}pets/egg/${egg ? `${egg}/` : ""}${hatching && egg ? "hatch" : "idle"}.webp`} alt="Quả trứng" draggable={false} loading="lazy" decoding="async" sx={layer} />
    </Box>
  );
}

/** A bought egg; one that climbed glows in the colour of the rarity it reached. */
export function BoughtEgg({ egg, size }: { egg: PetEgg; size: number }) {
  const art = <EggFigure egg={boughtEggArt(egg)} size={size} />;
  if (!egg.climbs || egg.rarity === "C") return art;
  const paint = tierPaint(eggTier(egg.rarity));
  return (
    <Box sx={{
      borderRadius: "50%", background: `radial-gradient(closest-side, ${paint.edge}, ${paint.glow} 62%, transparent)`,
      "@keyframes eggGlow": { "50%": { opacity: 0.8, transform: "scale(1.05)" } }, animation: "eggGlow 2s ease-in-out infinite",
      "@media (prefers-reduced-motion: reduce)": { animation: "none" },
    }}>{art}</Box>
  );
}

/** The moving PET over its poster; mounts nothing where WebGL is missing (and in tests), so the poster stays. */
function PetCanvas({ state, size, onShown }: { state: PetFigureState; size: number; onShown: (shown: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<PetFigureHandle | null>(null);
  const latest = useRef(state);
  const pixels = Math.round(size * Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 2));
  const { species, clip, level, legendary, animate, turn } = state;
  const worn = state.worn.join(",");

  useEffect(() => {
    latest.current = { species, clip, level, legendary, animate, turn, worn: worn ? worn.split(",") : [] };
    handle.current?.update(latest.current);
  }, [species, clip, level, legendary, animate, turn, worn]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof WebGL2RenderingContext === "undefined") return;
    let gone = false;
    void import("@/features/elearning/student-pet/pet-stage-3d").then(({ mountPetFigure }) => {
      if (gone) return;
      handle.current = mountPetFigure(el, latest.current, () => onShown(true), () => onShown(false));
    });
    return () => {
      gone = true;
      handle.current?.dispose();
      handle.current = null;
      onShown(false);
    };
  }, [onShown]);

  return <Box component="canvas" ref={canvas} width={pixels} height={pixels} aria-hidden sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
}

/**
 * The egg before the hatch; after it the species, the same model at every level, playing one motion (the mood's when
 * none is given) with the worn items on it.
 * Art: public/pets3d/<species>.glb drawn by pet-stage-3d, over public/pets3d/<species>.webp, the picture that shows
 * while the model or the loop loads and where WebGL is off. <species>.loop.webp: its motion for view="loop", drawn from
 * the model by scripts/pet-art/bake-loops.mjs (none is precached by the PWA).
 */
export function PetFigure({ species, stage, size, mood = "happy", hatched, motion, clip, turn = 0, worn = [], egg = null, view = "live" }: Props) {
  const [shown, setShown] = useState(false);
  const kind = PET_SPECIES.find((s) => s.key === species);
  // Hatched but not chosen yet: still the egg, cracked open where its art has that frame, never a species the student does not own (#328).
  if (!hatched || !kind) return <EggFigure egg={egg} size={size} hatching={hatched} />;
  const step = Math.min(STAGE_COUNT, Math.max(1, stage));
  const calm = prefersReducedMotion();
  return (
    <Box
      sx={(theme) => ({
        position: "relative",
        width: size,
        height: size,
        flex: "none",
        transformOrigin: FEET,
        transform: `scale(${STAGE_SCALE[step - 1]})`,
        filter: mood === "sad" ? "saturate(.45)" : undefined,
        "&::before": step >= 5
          ? { content: '""', position: "absolute", inset: step === 6 ? "-6%" : "4%", borderRadius: "50%", background: `radial-gradient(circle, ${alpha(theme.palette.warning.light, step === 6 ? 0.55 : 0.35)} 0%, transparent 68%)` }
          : undefined,
      })}
    >
      <Box
        component="img"
        src={`${BASE}pets3d/${kind.key}.webp`}
        alt={`${speciesName(kind.key)}, cấp ${step}`}
        draggable={false}
        loading="lazy"
        decoding="async"
        sx={{ ...layer, position: "relative", opacity: shown ? 0 : 1 }}
      />
      {view === "loop" ? (
        calm ? null : <Box component="img" src={`${BASE}pets3d/${kind.key}.loop.webp`} alt="" aria-hidden draggable={false} loading="lazy" decoding="async" onLoad={() => setShown(true)} sx={{ ...layer, position: "absolute", inset: 0, opacity: shown ? 1 : 0 }} />
      ) : (
        <PetCanvas
          size={size}
          onShown={setShown}
          state={{ species: kind.key, clip: clip ?? MOTION_CLIP[motion ?? moodMotion(mood)], worn, level: step, legendary: kind.tier === "S", animate: view === "live" && !calm, turn }}
        />
      )}
    </Box>
  );
}
