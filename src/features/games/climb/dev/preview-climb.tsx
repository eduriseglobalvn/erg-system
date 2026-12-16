// DEV ONLY: /student/games/climb plays the trial climb without a room or backend, alone or as two roped players on one keyboard.
// Reached through a dynamic import behind import.meta.env.DEV, so Phaser and the art are not in production builds yet.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ClimbPlayer } from "@/features/games/climb/dev/climb-player";
import { RopeTrial } from "@/features/games/climb/dev/rope-trial";
import { useStages } from "@/features/games/climb/dev/use-stages";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import { artUrl } from "@/features/games/climb/engine/climb-skins";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { MAP_NAMES } from "@/features/games/climb/ui/map-names";

type Mode = "solo" | "rope";
const MODES: { id: Mode; name: string; hint: string }[] = [
  { id: "solo", name: "Chơi đơn", hint: "Leo một mình, lên đỉnh thì sang map kế tiếp" },
  { id: "rope", name: "Chơi đôi (buộc dây)", hint: "Hai bạn chung một bàn phím, nối nhau bằng dây" },
];

// Above the TanStack devtools button, which would cover the left arrow on phones.
const stageSx = { position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", bgcolor: "grey.900", userSelect: "none", WebkitUserSelect: "none", touchAction: "none" } as const;

export default function PreviewClimb() {
  const [mode, setMode] = useState<Mode>("solo");
  const [map, setMap] = useState<MapId | null>(null);

  if (map) {
    const Trial = mode === "rope" ? RopeTrial : SoloTrial;
    return (
      <Box sx={stageSx}>
        <Trial first={map} />
        <ErgButton variant="outlined" size="small" onClick={() => setMap(null)} sx={{ position: "absolute", right: 16, bottom: 16, color: "common.white", borderColor: "rgba(255,255,255,.4)", bgcolor: "rgba(22,36,74,.8)", "@media (pointer: coarse)": { top: 52, bottom: "auto" } }}>Đổi map</ErgButton>
      </Box>
    );
  }
  return (
    <Box sx={{ ...stageSx, display: "grid", placeContent: "center", gap: 2, p: 2, textAlign: "center", color: "common.white" }}>
      <Typography variant="h5" component="h1">Chọn map</Typography>
      <Box role="group" aria-label="Chế độ" sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
        {MODES.map(({ id, name }) => <ErgButton key={id} variant={id === mode ? "contained" : "outlined"} aria-pressed={id === mode} onClick={() => setMode(id)} sx={id === mode ? undefined : { color: "common.white", borderColor: "rgba(255,255,255,.4)", bgcolor: "transparent" }}>{name}</ErgButton>)}
      </Box>
      <Typography variant="body2">{MODES.find(({ id }) => id === mode)?.hint}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 300px))", gap: 2 }}>
        {(Object.keys(MAP_NAMES) as MapId[]).map((id) => (
          <ButtonBase key={id} onClick={() => setMap(id)} sx={{ ...gamePanelSx, display: "block", overflow: "hidden", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "warning.main" } }}>
            <Box component="img" src={artUrl(id, "backdrop")} alt="" sx={{ display: "block", width: "100%", aspectRatio: "16 / 10", objectFit: "cover", objectPosition: "bottom" }} />
            <Typography variant="subtitle1" component="span" sx={{ display: "block", py: 1 }}>{MAP_NAMES[id]}</Typography>
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}

function SoloTrial({ first }: { first: MapId }) {
  const { stage, map, finish, banner } = useStages(first);
  return (
    <>
      <ClimbPlayer map={map} stage={stage} onFinish={finish} />
      {banner}
    </>
  );
}
