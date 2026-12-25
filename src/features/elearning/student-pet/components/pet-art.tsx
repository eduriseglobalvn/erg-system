import Box from "@mui/material/Box";
import { alpha } from "@mui/material/styles";

import { moodMotion, PET_SPECIES, type PetMood, type PetMotion, SHOP_ITEMS, speciesName, STAGE_NAMES, WEAR_SCALE } from "@/features/elearning/student-pet/pet-model";

const BASE = `${import.meta.env.BASE_URL}pets`;

type Props = { species: string | null; stage: number; size: number; mood?: PetMood; hatched: boolean; motion?: PetMotion; worn?: readonly string[]; egg?: string | null };

// The renders stand low and right of the frame's centre (headroom for jumps, a shadow to the right); measured on the
// opaque box of the idle frames: egg centre at 55% / 60% of the frame, PETs at about 56% / 63%. Shift back to centre.
const CENTER = { egg: "translate(-4%, -10%)", pet: "translate(-5%, -12%)" };
// Every species stands on the same ground point of the frame; scaling the wear art around it keeps glasses on the eyes
// (checked on composites of 6 species at stage 6; around the frame's centre they ride up to the forehead).
const WEAR_ORIGIN = "50% 88%";
// The art frames every stage to its own height, so on screen all six came out the same size (#312). Shrink the young
// ones around the ground point; the last two stages glow.
// shortcut: same art scaled, not new shapes per stage; drop this when stage art is rendered with one fixed camera.
export const STAGE_SCALE = [0.7, 0.76, 0.82, 0.88, 0.94, 1];
// Drawn bottom to top.
const LAYERS = ["body", "neck", "face", "hat"];
const layer = { display: "block", width: "100%", height: "100%", objectFit: "contain" } as const;

/** An egg by its art folder ("lua_A", "random"; null: the first egg), resting or cracking open. */
export function EggFigure({ egg, size, hatching = false }: { egg: string | null; size: number; hatching?: boolean }) {
  return (
    <Box sx={{ width: size, height: size, flex: "none", transform: CENTER.egg }}>
      <Box component="img" src={`${BASE}/egg/${egg ? `${egg}/` : ""}${hatching && egg ? "hatch" : "idle"}.webp`} alt="Quả trứng" draggable={false} loading="lazy" decoding="async" sx={layer} />
    </Box>
  );
}

/**
 * The egg before the hatch; after it the species at its stage, playing one motion (the mood's when none is given),
 * with the worn items on top: the same frame, stage and motion, so they move with the PET.
 * Art: animated WebP, 240px, 24 frames, in public/pets/<species>/s<stage>/<motion>.webp (not precached by the PWA).
 * shortcut: animated WebP cannot be paused for prefers-reduced-motion and no still frames are rendered yet; add stills when they are.
 * shortcut: a worn layer is its own animation and can start a few frames off the PET on a slow network; bake outfits into one file if it shows.
 */
export function PetFigure({ species, stage, size, mood = "happy", hatched, motion, worn = [], egg = null }: Props) {
  if (!hatched) return <EggFigure egg={egg} size={size} />;
  // An unknown or not yet chosen species shows as the common owl.
  const key = PET_SPECIES.find((s) => s.key === species)?.key ?? "cu";
  const step = Math.min(6, Math.max(1, stage));
  const file = `s${step}/${motion ?? moodMotion(mood)}.webp`;
  const items = SHOP_ITEMS.filter((i) => worn.includes(i.key)).sort((a, b) => LAYERS.indexOf(a.slot) - LAYERS.indexOf(b.slot));
  return (
    <Box
      sx={(theme) => ({
        position: "relative",
        width: size,
        height: size,
        flex: "none",
        transformOrigin: WEAR_ORIGIN,
        transform: `${CENTER.pet} scale(${STAGE_SCALE[step - 1]})`,
        filter: mood === "sad" ? "saturate(.45)" : undefined,
        "&::before": step >= 5
          ? { content: '""', position: "absolute", inset: step === 6 ? "-6%" : "4%", borderRadius: "50%", background: `radial-gradient(circle, ${alpha(theme.palette.warning.light, step === 6 ? 0.55 : 0.35)} 0%, transparent 68%)` }
          : undefined,
      })}
    >
      <Box
        component="img"
        src={`${BASE}/${key}/${file}`}
        alt={`${speciesName(key)}, giai đoạn ${STAGE_NAMES[step - 1]}`}
        draggable={false}
        loading="lazy"
        decoding="async"
        sx={{ ...layer, position: "relative" }}
      />
      {items.map((item) => (
        <Box
          key={item.key}
          component="img"
          src={`${BASE}/wear/${item.key}/${file}`}
          alt={item.name}
          draggable={false}
          loading="lazy"
          decoding="async"
          sx={{ ...layer, position: "absolute", inset: 0, transformOrigin: WEAR_ORIGIN, transform: `scale(${WEAR_SCALE[key]?.[step - 1] ?? 1})` }}
        />
      ))}
    </Box>
  );
}
