import Box from "@mui/material/Box";

import { type PetMood, speciesName, STAGE_NAMES } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import sprite from "../art/pet-flat.svg?raw";

/** Per stage as on the board: the body grows (frame, scale) and gains its gear (behind, in front). */
const STAGE_ART: ReadonlyArray<{ transform?: string; back?: string; front?: string }> = [
  { transform: "translate(24 44) scale(.6)", front: "pa-fr1" },
  { transform: "translate(18 33) scale(.7)" },
  { transform: "translate(13.2 24.2) scale(.78)", front: "pa-fr3" },
  { transform: "translate(8.4 15.4) scale(.86)", front: "pa-fr4" },
  { transform: "translate(3.6 6.6) scale(.94)", back: "pa-bk5", front: "pa-fr5" },
  { back: "pa-bk6", front: "pa-fr6" },
];

/** Mount once wherever PET art shows: the symbols every <PetFigure> points at (built from the approved design boards). */
export function PetSprite() {
  // Static asset from the repo, never user content.
  return <Box aria-hidden component="span" sx={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: sprite }} />;
}

type Props = { species: string | null; stage: number; size: number; mood?: PetMood; hatched: boolean };

/** The egg before the hatch; after it the chosen species at its stage (an owl until one is chosen). */
export function PetFigure({ species, stage, size, mood = "happy", hatched }: Props) {
  const art = STAGE_ART[Math.min(6, Math.max(1, stage)) - 1];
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
      {hatched ? (
        <svg width={size} height={size} viewBox="-6 -6 132 126" role="img" aria-label={label}>
          <g transform={art.transform}>
            {art.back ? <use href={`#${art.back}`} /> : null}
            <use href={`#pa-${species ?? "owl"}`} width="120" height="120" />
            {art.front ? <use href={`#${art.front}`} /> : null}
          </g>
        </svg>
      ) : (
        <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label}>
          <use href="#pa-egg" width="120" height="120" />
        </svg>
      )}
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
