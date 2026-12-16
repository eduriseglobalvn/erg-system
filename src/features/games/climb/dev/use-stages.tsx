// DEV ONLY: after the summit the trial goes on with the next map.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useState, type ReactNode } from "react";

import type { MapId } from "@/features/games/climb/engine/climb-level";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { MAP_NAMES, stageMap } from "@/features/games/climb/ui/map-names";

const BANNER_MS = 2600;

export function useStages(first: MapId): { stage: number; map: MapId; finish: (seconds: number) => void; banner: ReactNode } {
  const [stage, setStage] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (seconds === null) return undefined;
    const timer = window.setTimeout(() => {
      setStage((current) => current + 1);
      setSeconds(null);
    }, BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  const banner = seconds !== null && (
    <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)" }}>
      <Box role="status" sx={{ ...gamePanelSx, px: 5, py: 3, textAlign: "center" }}>
        <Typography variant="h4" component="p">Tới đỉnh màn {stage + 1}!</Typography>
        <Typography sx={{ mt: 1 }}>{seconds.toFixed(1)} giây · sang màn {stage + 2}: {MAP_NAMES[stageMap(first, stage + 1)]}</Typography>
      </Box>
    </Box>
  );
  return { stage, map: stageMap(first, stage), finish: setSeconds, banner };
}
