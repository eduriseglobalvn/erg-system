import Box from "@mui/material/Box";

import { moodMotion, PET_SPECIES, type PetMood, type PetMotion, speciesName, STAGE_NAMES } from "@/features/elearning/student-pet/pet-model";

const BASE = `${import.meta.env.BASE_URL}pets`;

type Props = { species: string | null; stage: number; size: number; mood?: PetMood; hatched: boolean; motion?: PetMotion };

// The renders stand low and right of the frame's centre (headroom for jumps, a shadow to the right); measured on the
// opaque box of the idle frames: egg centre at 55% / 60% of the frame, PETs at about 56% / 63%. Shift back to centre.
const CENTER = { egg: "translate(-4%, -10%)", pet: "translate(-5%, -12%)" };

/**
 * The egg before the hatch; after it the species at its stage, playing one motion (the mood's when none is given).
 * Art: animated WebP, 240px, 24 frames, in public/pets/<species>/s<stage>/<motion>.webp (not precached by the PWA).
 * shortcut: animated WebP cannot be paused for prefers-reduced-motion and no still frames are rendered yet; add stills when they are.
 */
export function PetFigure({ species, stage, size, mood = "happy", hatched, motion }: Props) {
  // An unknown or not yet chosen species shows as the common owl.
  const key = PET_SPECIES.some((s) => s.key === species) ? species : "cu";
  const step = Math.min(6, Math.max(1, stage));
  return (
    <Box
      component="img"
      src={hatched ? `${BASE}/${key}/s${step}/${motion ?? moodMotion(mood)}.webp` : `${BASE}/egg/idle.webp`}
      alt={hatched ? `${speciesName(key)}, giai đoạn ${STAGE_NAMES[step - 1]}` : "Quả trứng đang ấp"}
      draggable={false}
      loading="lazy"
      decoding="async"
      sx={{ display: "block", width: size, height: size, flex: "none", objectFit: "contain", transform: hatched ? CENTER.pet : CENTER.egg, filter: mood === "sad" ? "saturate(.45)" : undefined }}
    />
  );
}
