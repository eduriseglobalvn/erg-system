// The climbing game's knight, drawn from its sprite sheet for the teacher's screens.
import Box from "@mui/material/Box";

import sharedArt from "@/features/games/climb/assets/shared/art.json";
import blueKnight from "@/features/games/climb/assets/shared/knight.webp";
import redKnight from "@/features/games/climb/assets/shared/knight-2.webp";

const FRAMES = { run: 2, idle: 12, jump: 20, hang: 22 } as const;
const COLUMNS = 7;
const ROWS = 4;

/** One picture of the knight, `size` pixels high. */
export function Knight({ size, pose = "idle", red = false }: { size: number; pose?: keyof typeof FRAMES; red?: boolean }) {
  const { w, h } = sharedArt.knight;
  const width = (size * w) / h;
  const frame = FRAMES[pose];
  return (
    <Box
      aria-hidden
      sx={{ flex: "none", width, height: size, backgroundImage: `url(${red ? redKnight : blueKnight})`, backgroundSize: `${width * COLUMNS}px ${size * ROWS}px`, backgroundPosition: `${-(frame % COLUMNS) * width}px ${-Math.floor(frame / COLUMNS) * size}px` }}
    />
  );
}
