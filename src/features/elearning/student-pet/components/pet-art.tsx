import Box from "@mui/material/Box";

import { type PetMood, speciesName, STAGE_NAMES } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import sprite from "../art/pet-sprite.svg?raw";

/** Mount once wherever PET art shows: the symbols every <PetFigure> points at (built from the approved design boards). */
export function PetSprite() {
  // Static asset from the repo, never user content.
  return <Box aria-hidden component="span" sx={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: sprite }} />;
}

type Props = { species: string | null; stage: number; size: number; mood?: PetMood; hatched: boolean };

/** The egg before the hatch; after it the chosen species at its stage (an owl until one is chosen). */
export function PetFigure({ species, stage, size, mood = "happy", hatched }: Props) {
  const symbol = hatched ? `pet-${species ?? "owl"}-${Math.min(6, Math.max(1, stage))}` : "pet-egg";
  const label = hatched ? `${speciesName(species)}, giai đoạn ${STAGE_NAMES[stage - 1] ?? stage}` : "Quả trứng đang ấp";
  return (
    <Box
      sx={{
        position: "relative",
        width: size,
        height: size,
        flex: "none",
        filter: mood === "sad" ? "saturate(.45)" : undefined,
        opacity: mood === "sleepy" ? 0.85 : 1,
        "@keyframes petSleepZ": { "0%": { opacity: 0, transform: "translate(0, 4px)" }, "40%": { opacity: 1 }, "100%": { opacity: 0, transform: "translate(6px, -10px)" } },
      }}
    >
      <svg width={size} height={size} role="img" aria-label={label}>
        <use href={`#${symbol}`} />
      </svg>
      {mood === "sleepy" && hatched ? (
        <Box
          aria-hidden
          component="span"
          sx={{
            ...tokens.type.smallStrong,
            position: "absolute",
            top: 0,
            right: 0,
            color: "text.secondary",
            animation: "petSleepZ 2.4s ease-out infinite",
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        >
          z
        </Box>
      ) : null}
    </Box>
  );
}
