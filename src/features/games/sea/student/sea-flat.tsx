// The seas as plain grids, for machines without WebGL or too slow for 3D: every square of the target is a button.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { blockAt, blockCells } from "@/features/games/sea/engine/sea-levels";
import type { SeaScene } from "@/features/games/sea/engine/sea-stage";
import { CHEST, HIT, MISS, ROCK, cellName, columnName, isSunk, type SeaBoard } from "@/features/games/sea/engine/sea-view";

const GOLD = "hsl(46, 100%, 62%)";
const HULL = "hsl(213, 20%, 62%)";
const WRECK = "hsl(210, 12%, 26%)";
const FLAME = "hsl(14, 96%, 54%)";
const FREE = "hsl(140, 70%, 48%)";
const TAKEN = "hsl(2, 85%, 55%)";
const CELL = "data-sea-cell";

/** The square of the player's own sea under a point of the page. */
export function flatCellAt(x: number, y: number): number | null {
  const cell = document.elementFromPoint(x, y)?.closest(`[${CELL}]`)?.getAttribute(CELL);
  return cell ? Number(cell) : null;
}

const markWord = (mark: number) => (mark === HIT ? "đã bắn trúng" : mark === MISS ? "đã bắn trượt" : mark === ROCK ? "đá, không bắn được" : mark === CHEST ? "đã tìm thấy rương vàng" : "chưa bắn");

function Mark({ mark }: { mark: number }) {
  if (mark === 0) return null;
  if (mark === ROCK) return <Box aria-hidden sx={{ position: "absolute", inset: "12%", borderRadius: "42% 58% 46% 54%", background: "linear-gradient(hsl(30, 18%, 58%), hsl(24, 20%, 34%))", border: "2px solid rgba(20,30,60,.4)" }} />;
  if (mark === CHEST) return <Box aria-hidden sx={{ position: "absolute", inset: "24% 14%", borderRadius: "6px", background: `linear-gradient(${GOLD} 42%, hsl(24, 58%, 36%) 42%)`, border: "2px solid rgba(20,30,60,.5)" }} />;
  return <Box aria-hidden sx={{ position: "absolute", inset: mark === HIT ? "22%" : "35%", borderRadius: "50%", bgcolor: mark === HIT ? FLAME : "common.white", border: mark === HIT ? `3px solid ${GOLD}` : "none", boxShadow: "0 1px 3px rgba(10,16,40,.5)" }} />;
}

type GridProps = { title: string; /** Colours of the water. */ water: string; board: SeaBoard; size: string; held?: { cells: readonly number[]; ok: boolean } | null; /** The target's sea: its squares are buttons. */ enemy?: { aim: number | null; reach: number; scans: SeaScene["scans"]; armed: boolean; onAim: (cell: number) => void; onPick: (cell: number) => void } };

function Grid({ title, water, board, size, held, enemy }: GridProps) {
  const { side } = board;
  const aimed = enemy?.armed && enemy.aim !== null ? blockCells(blockAt(enemy.aim, enemy.reach, side), enemy.reach, side) : [];
  // The number of a scan stands in the last corner of its block, clear of the marks; the block itself is a shade lighter.
  const found = new Map((enemy?.scans ?? []).map(({ cell, count }) => [cell + 2 * side + 2, count]));
  const looked = new Set((enemy?.scans ?? []).flatMap(({ cell }) => blockCells(cell, 3, side)));
  const shipAt = new Map(board.ships.flatMap((ship) => ship.map((cell, index) => [cell, { sunk: isSunk(board, ship), across: ship[1] - ship[0] === 1, first: index === 0, last: index === ship.length - 1 }] as const)));
  /** A ship is one long rounded body over its squares. */
  const hull = (cell: number) => {
    const part = shipAt.get(cell);
    if (!part) return null;
    const [begin, end] = [part.first ? "14%" : 0, part.last ? "14%" : 0];
    return <Box aria-hidden sx={{ position: "absolute", inset: part.across ? `16% ${end} 16% ${begin}` : `${begin} 16% ${end} 16%`, bgcolor: part.sunk ? WRECK : HULL, borderRadius: part.across ? `${part.first ? "40% 0 0 40%" : part.last ? "0 60% 60% 0" : 0}` : `${part.first ? "40% 40% 0 0" : part.last ? "0 0 60% 60%" : 0}`, boxShadow: "inset 0 -3px 0 rgba(10,16,40,.3)" }} />;
  };
  return (
    <Box component="section" aria-label={title} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, minWidth: 0 }}>
      <Typography variant="subtitle1" component="h2" noWrap sx={{ px: 1.75, py: 0.25, borderRadius: "999px", bgcolor: "rgba(12,24,52,.72)", maxWidth: "100%" }}>{title}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: `1.4em repeat(${side}, 1fr)`, gridTemplateRows: `1.4em repeat(${side}, 1fr)`, width: size, aspectRatio: "1", typography: "subtitle2" }}>
        <span />
        {Array.from({ length: side }, (_, col) => <Box key={col} aria-hidden sx={{ display: "grid", placeItems: "center" }}>{columnName(col)}</Box>)}
        {Array.from({ length: side }, (_, row) => [
          <Box key={`row-${row}`} aria-hidden sx={{ display: "grid", placeItems: "center" }}>{row + 1}</Box>,
          ...Array.from({ length: side }, (__, col) => {
            const cell = row * side + col;
            const mark = board.shot[cell];
            const part = shipAt.get(cell);
            const background = held?.cells.includes(cell) ? (held.ok ? FREE : TAKEN) : water;
            const look = { position: "relative", border: "1px solid rgba(255,255,255,.4)", background, outline: aimed.includes(cell) ? `4px solid ${GOLD}` : "none", outlineOffset: "-4px", ...(looked.has(cell) && { boxShadow: "inset 0 0 0 99px rgba(255,255,255,.2)" }) };
            if (!enemy) return <Box key={cell} {...{ [CELL]: cell }} role="img" aria-label={`${cellName(cell, side)}: ${part ? "tàu của bạn" : "nước"}, ${markWord(mark)}`} sx={look}>{hull(cell)}<Mark mark={mark} /></Box>;
            return (
              <ButtonBase key={cell} tabIndex={enemy.aim === cell ? 0 : -1} disabled={!enemy.armed || (mark !== 0 && enemy.reach === 1)} aria-label={`${cellName(cell, side)}, ${part ? "tàu đã chìm" : markWord(mark)}${found.has(cell) ? `, radar thấy ${found.get(cell)} ô tàu trong vùng 3×3 có góc cuối ở đây` : ""}`} onMouseEnter={() => enemy.onAim(cell)} onFocus={() => enemy.onAim(cell)} onClick={() => enemy.onPick(cell)} sx={{ ...look, cursor: "crosshair", "&.Mui-focusVisible": { outline: `4px solid ${GOLD}` } }}>
                {hull(cell)}<Mark mark={mark} />
                {found.has(cell) && <Typography aria-hidden variant="subtitle1" component="span" sx={{ position: "absolute", right: 0, bottom: 0, minWidth: "1.5em", textAlign: "center", lineHeight: 1.3, borderRadius: "8px 0 0 0", bgcolor: GOLD, color: "rgba(20,30,70,1)" }}>{found.get(cell)}</Typography>}
              </ButtonBase>
            );
          }),
        ])}
      </Box>
    </Box>
  );
}

type SeaFlatProps = { scene: SeaScene; /** The level's water, deep to pale. */ colors: readonly string[]; onAim: (cell: number) => void; onPick: (cell: number) => void };

export function SeaFlat({ scene, colors, onAim, onPick }: SeaFlatProps) {
  const { placing, names, mine, target, aim, armed, reach, scans } = scene;
  const water = `linear-gradient(${colors[1]}, ${colors[0]})`;
  return (
    <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-start", justifyContent: "center", gap: "4vw", pt: "84px", color: "common.white" }}>
      <Grid title={names.mine} water={water} board={mine} held={placing?.held} size={placing ? "min(60vw, calc(100vh - 340px))" : "min(42vw, calc(100vh - 262px))"} />
      {!placing && <Grid title={names.target} water={water} board={target} size="min(42vw, calc(100vh - 262px))" enemy={{ aim, armed, reach, scans, onAim, onPick }} />}
    </Box>
  );
}
