// The maze drawn flat on a 2D canvas: what a machine without WebGL, or one too slow for the 3D board, plays on.
// Same table, same players, same pictures; only the look from above is plain.
import { CRATE, WALL, seatColor } from "@/features/games/pop/engine/pop-model";
import { SHEET, frameOf } from "@/features/games/pop/engine/pop-sheet";
import { ITEM_PIXELS, THEMES, crateColor, itemArt, themeNo } from "@/features/games/pop/engine/pop-theme";
import { BREAK_MS, HUD_ROOM, fuse, puffSize, type PopFrame, type PopView } from "@/features/games/pop/engine/pop-view";

export function startPopFlat(parent: HTMLElement): PopView {
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
  canvas.setAttribute("aria-hidden", "true");
  parent.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let ratio = Math.min(window.devicePixelRatio || 1, 1.5);

  function resize() {
    canvas.width = Math.max(1, Math.round(parent.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(parent.clientHeight * ratio));
  }

  function draw(frame: PopFrame) {
    if (!ctx) return;
    const { table, t, ms, calm } = frame;
    const { w, h } = table;
    const theme = THEMES[themeNo(table.round)];
    // Room above for the score panels and a name over the top row, below for the hint.
    const above = HUD_ROOM.top * ratio;
    const below = HUD_ROOM.bottom * ratio;
    const tile = Math.floor(Math.min(canvas.width / (w + 1), (canvas.height - above - below) / (h + 1.2)));
    const left = Math.round((canvas.width - tile * w) / 2);
    const top = Math.round(above + (canvas.height - above - below - tile * h) / 2 + tile * 0.3);
    const mid = (cell: number) => [left + ((cell % w) + 0.5) * tile, top + (Math.floor(cell / w) + 0.5) * tile] as const;

    ctx.fillStyle = theme.ground[1];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = theme.rim;
    ctx.fillRect(left - tile * 0.3, top - tile * 0.3, tile * (w + 0.6), tile * (h + 0.6));
    table.cells.forEach((kind, cell) => {
      const x = left + (cell % w) * tile;
      const y = top + Math.floor(cell / w) * tile;
      ctx.fillStyle = theme.floor[((cell % w) + Math.floor(cell / w)) % 2];
      ctx.fillRect(x, y, tile, tile);
      if (kind === WALL) {
        ctx.fillStyle = theme.wallDark;
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
        ctx.fillStyle = theme.wallLight;
        ctx.fillRect(x + 1, y + 1, tile * 0.88, tile * 0.88);
        ctx.fillStyle = theme.wall;
        ctx.fillRect(x + tile * 0.1, y + tile * 0.1, tile * 0.78, tile * 0.78);
      } else if (kind === CRATE) {
        ctx.fillStyle = crateColor(theme, cell);
        ctx.fillRect(x + tile * 0.08, y + tile * 0.08, tile * 0.84, tile * 0.84);
        ctx.strokeStyle = "rgba(0,0,0,.28)";
        ctx.lineWidth = Math.max(2, tile * 0.07);
        ctx.strokeRect(x + tile * 0.12, y + tile * 0.12, tile * 0.76, tile * 0.76);
      }
    });

    for (const { cell, from } of frame.breaking) {
      const gone = (ms - from) / BREAK_MS;
      if (gone < 0 || gone >= 1) continue;
      const [x, y] = mid(cell);
      ctx.fillStyle = crateColor(theme, cell);
      const side = tile * 0.8 * (1 - gone);
      ctx.fillRect(x - side / 2, y - side / 2, side, side);
    }

    for (const [cell, item] of table.items) {
      const [x, y] = mid(cell);
      if (item !== "GEM" && item !== "STAR") {
        ctx.drawImage(itemArt(item), 0, 0, ITEM_PIXELS, ITEM_PIXELS, x - tile * 0.36, y - tile * 0.36, tile * 0.72, tile * 0.72);
        continue;
      }
      ctx.fillStyle = item === "GEM" ? "#5fe3ff" : "#ffcf33";
      ctx.strokeStyle = item === "GEM" ? "#0b5a7a" : "#7a5200";
      ctx.lineWidth = 2;
      ctx.beginPath();
      const points = item === "GEM" ? 4 : 10;
      for (let point = 0; point < points; point++) {
        const radius = tile * (item === "GEM" ? 0.26 : point % 2 ? 0.13 : 0.28);
        const angle = (point / points) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    for (const kernel of table.kernels.values()) {
      const [x, y] = mid(kernel.cell);
      const hot = fuse(kernel.at, t, table.rules.fuseMs);
      const swell = calm ? 1 : 1 + 0.1 * Math.sin(ms / (110 - 70 * hot)) + 0.12 * hot;
      ctx.fillStyle = hot > 0.75 ? "#e6f7ff" : "#2f9bff";
      ctx.strokeStyle = seatColor(kernel.seat);
      ctx.lineWidth = Math.max(2, tile * 0.08);
      ctx.beginPath();
      ctx.ellipse(x, y, tile * 0.26 * swell, tile * 0.32 * swell, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const { cell, from } of frame.blasts) {
      const open = puffSize(ms - from, table.rules.blastMs);
      if (open <= 0) continue;
      const [x, y] = mid(cell);
      ctx.fillStyle = "#8fdcff";
      ctx.strokeStyle = "#2f8fd6";
      ctx.lineWidth = 2;
      for (const [dx, dy, radius] of [[-0.18, 0.08, 0.3], [0.18, 0.1, 0.28], [0, -0.14, 0.34]]) {
        ctx.beginPath();
        ctx.arc(x + dx * tile, y + dy * tile, radius * tile * open, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Further up the board first, so a player in front covers the one behind.
    for (const show of [...frame.pawns].sort((a, b) => a.y - b.y)) {
      const { pawn } = show;
      if (pawn.away) continue;
      const bubbled = pawn.down > 0;
      const x = left + (show.x + 0.5) * tile;
      const y = top + (show.y + 0.5) * tile;
      const safe = !bubbled && t < pawn.safe;
      ctx.globalAlpha = safe ? 0.55 : 1;
      ctx.strokeStyle = seatColor(pawn.seat);
      ctx.lineWidth = Math.max(3, tile * (show.me ? 0.14 : 0.09));
      ctx.beginPath();
      ctx.ellipse(x, y + tile * 0.22, tile * 0.36, tile * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      const side = tile * 1.5;
      if (show.sheet) {
        const index = frameOf(show.facing, show.walking, ms, calm);
        ctx.save();
        ctx.translate(x, y + tile * 0.3);
        if (show.flip) ctx.scale(-1, 1);
        ctx.drawImage(show.sheet, (index % SHEET.columns) * SHEET.frame, Math.floor(index / SHEET.columns) * SHEET.frame, SHEET.frame, SHEET.frame, (-side * SHEET.ox) / SHEET.frame, (-side * SHEET.oy) / SHEET.frame, side, side);
        ctx.restore();
      }
      if (pawn.shield || bubbled) {
        ctx.fillStyle = bubbled ? "rgba(201,240,255,.6)" : "rgba(168,236,255,.35)";
        ctx.beginPath();
        ctx.arc(x, y - tile * 0.2, tile * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.font = `700 ${Math.round(tile * 0.3)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = Math.max(3, tile * 0.08);
      ctx.strokeStyle = "rgba(16,24,56,.85)";
      ctx.strokeText(pawn.name, x, y - tile * 0.98, tile * 3);
      ctx.fillStyle = show.me ? "#ffd84d" : "#ffffff";
      ctx.fillText(pawn.name, x, y - tile * 0.98, tile * 3);
    }
  }

  resize();
  return {
    kind: "2d",
    draw,
    resize,
    lower() {
      if (ratio <= 1) return false;
      ratio = 1;
      resize();
      return true;
    },
    destroy: () => canvas.remove(),
  };
}
