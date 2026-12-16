// DEV ONLY: /student/games/climb plays the trial climb without a room or backend.
// Reached through a dynamic import behind import.meta.env.DEV, so Phaser and the art are not in production builds yet.
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { ClimbInput } from "@/features/games/climb/engine/climb-physics";
import { startClimb, type ClimbGame } from "@/features/games/climb/engine/start-climb";

const panelSx = {
  borderRadius: "16px",
  border: "2px solid rgba(255,255,255,.28)",
  background: "linear-gradient(rgba(44,66,118,.94), rgba(22,36,74,.94))",
  boxShadow: "0 8px 20px rgba(22,36,63,.35), inset 0 2px 0 rgba(255,255,255,.28)",
  color: "common.white",
} as const;

type HoldButtonProps = { label: string; input: keyof ClimbInput; onHold: (input: keyof ClimbInput, down: boolean) => void; children: ReactNode };

function HoldButton({ label, input, onHold, children }: HoldButtonProps) {
  const release = () => onHold(input, false);
  return (
    <ButtonBase
      aria-label={label}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onHold(input, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(event) => event.preventDefault()}
      sx={{ ...panelSx, width: 72, height: 72, borderRadius: "50%", opacity: 0.85, touchAction: "none", WebkitTouchCallout: "none" }}
    >
      {children}
    </ButtonBase>
  );
}

export default function PreviewClimb() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<ClimbGame | null>(null);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState(0);
  const [best, setBest] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    if (!stageRef.current) return;
    const game = startClimb(stageRef.current, {
      onReady: () => setReady(true),
      onHeight: (meters) => {
        setHeight(meters);
        setBest((previous) => Math.max(previous, meters));
      },
      onFinish: setSeconds,
    });
    gameRef.current = game;
    const timer = window.setInterval(() => setFps(game.fps()), 1000);
    return () => {
      window.clearInterval(timer);
      gameRef.current = null;
      game.destroy();
    };
  }, []);

  const hold = (input: keyof ClimbInput, down: boolean) => gameRef.current?.press(input, down);

  // Above the TanStack devtools button, which would cover the left arrow on phones.
  return (
    <Box sx={{ position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", bgcolor: "grey.900", userSelect: "none", WebkitUserSelect: "none", touchAction: "none" }}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />

      <Box sx={{ ...panelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1 }}>
        <Typography variant="caption" component="p">Độ cao</Typography>
        <Typography variant="h4" component="p" sx={{ color: "warning.main", fontVariantNumeric: "tabular-nums" }}>{height} m</Typography>
        <Typography variant="caption" component="p">Cao nhất {best} m · đích 100 m</Typography>
      </Box>
      <Box sx={{ ...panelSx, position: "absolute", right: 16, top: 16, px: 1.5, py: 0.5 }}>
        <Typography variant="caption">{fps} hình/giây</Typography>
      </Box>

      <Box sx={{ position: "absolute", left: 20, bottom: 20, display: "none", gap: 2, "@media (pointer: coarse)": { display: "flex" } }}>
        <HoldButton label="Sang trái" input="left" onHold={hold}><ArrowBackIcon fontSize="large" /></HoldButton>
        <HoldButton label="Sang phải" input="right" onHold={hold}><ArrowForwardIcon fontSize="large" /></HoldButton>
      </Box>
      <Box sx={{ position: "absolute", right: 20, bottom: 20, display: "none", "@media (pointer: coarse)": { display: "block" } }}>
        <HoldButton label="Nhảy" input="jump" onHold={hold}><ArrowUpwardIcon fontSize="large" /></HoldButton>
      </Box>
      <Typography variant="caption" sx={{ ...panelSx, position: "absolute", left: "50%", bottom: 16, transform: "translateX(-50%)", px: 2, py: 0.5, whiteSpace: "nowrap", "@media (pointer: coarse)": { display: "none" } }}>
        ← → để chạy · Space để nhảy, giữ lâu nhảy cao hơn
      </Typography>

      {!ready && <Typography role="status" sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "common.white" }}>Đang tải núi…</Typography>}
      {seconds !== null && (
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", bgcolor: "rgba(12,20,44,.45)" }}>
          <Box role="dialog" aria-label="Tới đỉnh" sx={{ ...panelSx, px: 5, py: 3, textAlign: "center" }}>
            <Typography variant="h4" component="h1">Tới đỉnh!</Typography>
            <Typography sx={{ my: 1.5 }}>Bạn leo 100 m trong {seconds.toFixed(1)} giây.</Typography>
            <ErgButton
              autoFocus
              onClick={() => {
                setSeconds(null);
                gameRef.current?.restart();
              }}
            >
              Leo lại
            </ErgButton>
          </Box>
        </Box>
      )}
    </Box>
  );
}
