// The two seas as plain grids, for machines without WebGL or too slow for 3D: every square of the target is a button.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import type { SeaScene } from "@/features/games/sea/engine/sea-stage";
import { HIT, MISS, SIDE, cellName, isSunk, type SeaBoard } from "@/features/games/sea/engine/sea-view";

const WATER = "linear-gradient(hsl(200, 85%, 62%), hsl(206, 80%, 42%))";
const GOLD = "hsl(46, 100%, 62%)";
const HULL = "hsl(213, 24%, 50%)";
const WRECK = "hsl(210, 12%, 30%)";
const FLAME = "hsl(14, 96%, 54%)";
const COLUMNS = "ABCDEFGH";

const markWord = (mark: number) => (mark === HIT ? "đã bắn trúng" : mark === MISS ? "đã bắn trượt" : "chưa bắn");

function Mark({ mark }: { mark: number }) {
  if (mark === 0) return null;
  return <Box aria-hidden sx={{ position: "absolute", inset: mark === HIT ? "22%" : "35%", borderRadius: "50%", bgcolor: mark === HIT ? FLAME : "common.white", border: mark === HIT ? `3px solid ${GOLD}` : "none", boxShadow: "0 1px 3px rgba(10,16,40,.5)" }} />;
}

type GridProps = { title: string; board: SeaBoard; /** The target's sea: squares are buttons. */ enemy: boolean; aim: number | null; armed: boolean; onAim: (cell: number) => void; onPick: (cell: number) => void };

function Grid({ title, board, enemy, aim, armed, onAim, onPick }: GridProps) {
  const shipAt = new Map(board.ships.flatMap((ship) => ship.map((cell) => [cell, isSunk(board, ship)] as const)));
  return (
    <Box component="section" aria-label={title} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, minWidth: 0 }}>
      <Typography variant="subtitle1" component="h2" noWrap sx={{ px: 1.75, py: 0.25, borderRadius: "999px", bgcolor: "rgba(12,24,52,.72)", maxWidth: "100%" }}>{title}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: `1.4em repeat(${SIDE}, 1fr)`, gridTemplateRows: `1.4em repeat(${SIDE}, 1fr)`, width: "min(42vw, 68vh)", aspectRatio: "1", typography: "subtitle2" }}>
        <span />
        {[...COLUMNS].map((letter) => <Box key={letter} aria-hidden sx={{ display: "grid", placeItems: "center" }}>{letter}</Box>)}
        {Array.from({ length: SIDE }, (_, row) => [
          <Box key={`row-${row}`} aria-hidden sx={{ display: "grid", placeItems: "center" }}>{row + 1}</Box>,
          ...Array.from({ length: SIDE }, (__, col) => {
            const cell = row * SIDE + col;
            const mark = board.shot[cell];
            const sunk = shipAt.get(cell);
            const look = { position: "relative", border: "1px solid rgba(255,255,255,.45)", background: sunk === undefined ? WATER : sunk ? WRECK : HULL, outline: enemy && armed && aim === cell ? `4px solid ${GOLD}` : "none", outlineOffset: "-4px" };
            if (!enemy) return <Box key={cell} role="img" aria-label={`${cellName(cell)}: ${sunk === undefined ? "nước" : "tàu của bạn"}, ${markWord(mark)}`} sx={look}><Mark mark={mark} /></Box>;
            return (
              <ButtonBase key={cell} tabIndex={aim === cell ? 0 : -1} disabled={!armed || mark !== 0} aria-label={`${cellName(cell)}, ${sunk ? "tàu đã chìm" : markWord(mark)}`} onMouseEnter={() => onAim(cell)} onFocus={() => onAim(cell)} onClick={() => onPick(cell)} sx={{ ...look, cursor: "crosshair", "&.Mui-focusVisible": { outline: `4px solid ${GOLD}` } }}>
                <Mark mark={mark} />
              </ButtonBase>
            );
          }),
        ])}
      </Box>
    </Box>
  );
}

export function SeaFlat({ scene, onAim, onPick }: { scene: SeaScene; onAim: (cell: number) => void; onPick: (cell: number) => void }) {
  return (
    <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: "4vw", pt: 9, pb: 11, color: "common.white", background: "linear-gradient(hsl(200, 85%, 74%), hsl(203, 80%, 44%) 38%)" }}>
      <Grid title={scene.names.mine} board={scene.mine} enemy={false} aim={null} armed={false} onAim={onAim} onPick={onPick} />
      <Grid title={scene.names.target} board={scene.target} enemy aim={scene.aim} armed={scene.armed} onAim={onAim} onPick={onPick} />
    </Box>
  );
}
