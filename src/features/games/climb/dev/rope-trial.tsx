// DEV ONLY: two roped players on one keyboard. Each half is a screen of its own; they only talk through delayed messages, as over the network.
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useRef, useState } from "react";

import { ClimbPlayer, type PlayerKeys } from "@/features/games/climb/dev/climb-player";
import { useStages } from "@/features/games/climb/dev/use-stages";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import type { ClimbSetup } from "@/features/games/climb/engine/climb-scene";
import type { ClimbGame } from "@/features/games/climb/engine/start-climb";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";

const DELAYS = [0, 300, 800] as const;
const KEYS: readonly PlayerKeys[] = [
  { move: "A D", jump: "W", pull: "S", answers: ["1", "2", "3", "4", "5"] },
  { move: "← →", jump: "↑", pull: "↓", answers: ["7", "8", "9", "0", "-"] },
];

/** Two games and the pretended network between them. */
function createPair() {
  const games: (ClimbGame | null)[] = [null, null];
  const network = { delay: 300, start: performance.now() };
  const setup = (index: 0 | 1): ClimbSetup => ({
    player: index === 0 ? 1 : 2,
    keys: index === 0 ? "wasd" : "arrows",
    rope: {
      clock: () => (performance.now() - network.start) / 1000,
      send: (message) => {
        window.setTimeout(() => games[1 - index]?.receive(message), network.delay);
      },
    },
  });
  return {
    setups: [setup(0), setup(1)],
    join: (index: number, game: ClimbGame | null) => {
      games[index] = game;
      if (games.every(Boolean)) network.start = performance.now();
    },
    setDelay: (delay: number) => {
      network.delay = delay;
    },
  };
}

export function RopeTrial({ first }: { first: MapId }) {
  const { stage, map, finish, banner } = useStages(first);
  const [pair] = useState(createPair);
  const [delay, setDelay] = useState<number>(300);
  const [best, setBest] = useState(0);
  const meters = useRef([0, 0]);

  const moved = (index: number, value: number) => {
    meters.current[index] = value;
    setBest((previous) => Math.max(previous, Math.min(...meters.current)));
  };

  return (
    <Box sx={{ position: "absolute", inset: 0, display: "grid", gap: "4px", gridTemplateColumns: "1fr 1fr", "@media (orientation: portrait)": { gridTemplateColumns: "1fr", gridTemplateRows: "1fr 1fr" } }}>
      {KEYS.map((keys, index) => (
        <Box key={keys.jump} component="section" aria-label={`Người chơi ${index + 1}`} sx={{ position: "relative" }}>
          <ClimbPlayer compact map={map} stage={stage} setup={pair.setups[index]} keys={keys} onGame={(game) => pair.join(index, game)} onMeters={(value) => moved(index, value)} onFinish={finish} />
        </Box>
      ))}
      <Box sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 8, transform: "translateX(-50%)", px: 2, py: 0.75, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Typography variant="subtitle2" component="p" sx={{ whiteSpace: "nowrap" }}>Nhóm {best} m</Typography>
        <ToggleButtonGroup exclusive size="small" aria-label="Độ trễ mạng giả lập" value={delay} onChange={(_, value: number | null) => {
          if (value === null) return;
          setDelay(value);
          pair.setDelay(value);
        }}>
          {DELAYS.map((value) => <ToggleButton key={value} value={value} sx={{ py: 0.25, whiteSpace: "nowrap", color: "common.white", borderColor: "rgba(255,255,255,.35)", "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "primary.main", color: "common.white" } }}>{value === 0 ? "Không trễ" : `${value} ms`}</ToggleButton>)}
        </ToggleButtonGroup>
      </Box>
      {banner}
    </Box>
  );
}
