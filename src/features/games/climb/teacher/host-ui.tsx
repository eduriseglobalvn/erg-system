// Pieces shared by the teacher's screens of the climbing game: the map behind, navy glass panels in front.
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import sharedArt from "@/features/games/climb/assets/shared/art.json";
import blueKnight from "@/features/games/climb/assets/shared/knight.webp";
import redKnight from "@/features/games/climb/assets/shared/knight-2.webp";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import { artUrl } from "@/features/games/climb/engine/climb-skins";
import { bigText, groupColor } from "@/features/games/climb/teacher/host-styles";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";

const sxList = (sx: SxProps<Theme> | undefined) => (Array.isArray(sx) ? sx : [sx]);

export function HostStage({ map, label, children }: { map: MapId; label: string; children: ReactNode }) {
  return (
    <Box component="main" aria-label={label} sx={{ position: "relative", height: "100vh", minHeight: 600, minWidth: 1024, display: "flex", flexDirection: "column", overflow: "hidden", color: "common.white" }}>
      <Box component="img" src={artUrl(map, "backdrop")} alt="" sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 70%" }} />
      <Box sx={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 2, p: 2 }}>{children}</Box>
    </Box>
  );
}

export function GlassPanel({ title, children, sx }: { title?: ReactNode; children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box component="section" sx={[{ ...gamePanelSx, p: 2, display: "flex", flexDirection: "column", gap: 1.25, minWidth: 0 }, ...sxList(sx)] as SxProps<Theme>}>
      {title && <Typography variant="h4" component="h2">{title}</Typography>}
      {children}
    </Box>
  );
}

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

export function GroupDot({ no }: { no: number }) {
  return <Box component="span" aria-hidden sx={{ flex: "none", width: 12, height: 12, borderRadius: "50%", bgcolor: groupColor(no) }} />;
}

export function BigTitle({ children }: { children: ReactNode }) {
  return <Typography component="h1" variant="h1" sx={{ fontSize: bigText.title }}>{children}</Typography>;
}
