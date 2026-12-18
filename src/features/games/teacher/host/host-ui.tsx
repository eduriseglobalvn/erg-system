// Pieces shared by the teacher's screens of every game: the game's backdrop behind, navy glass panels in front.
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { bigText, groupColor } from "@/features/games/teacher/host/host-styles";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";

/** What a game hands the shared teacher screens: its name, pictures and how a player is drawn. */
export type HostGame = {
  name: string;
  logo: string;
  backdrop: string;
  /** Name of the big picture view in the live screen, e.g. "Ngọn núi". */
  fieldName: string;
  Avatar: (props: { size: number; pose?: "idle" | "jump"; red?: boolean }) => ReactNode;
};

const sxList = (sx: SxProps<Theme> | undefined) => (Array.isArray(sx) ? sx : [sx]);

export function HostStage({ backdrop, label, children }: { backdrop: string; label: string; children: ReactNode }) {
  return (
    <Box component="main" aria-label={label} sx={{ position: "relative", height: "100vh", minHeight: 600, minWidth: 1024, display: "flex", flexDirection: "column", overflow: "hidden", color: "common.white" }}>
      <Box component="img" src={backdrop} alt="" sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 70%" }} />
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

export function GroupDot({ no }: { no: number }) {
  return <Box component="span" aria-hidden sx={{ flex: "none", width: 12, height: 12, borderRadius: "50%", bgcolor: groupColor(no) }} />;
}

export function BigTitle({ children }: { children: ReactNode }) {
  return <Typography component="h1" variant="h1" sx={{ fontSize: bigText.title }}>{children}</Typography>;
}
