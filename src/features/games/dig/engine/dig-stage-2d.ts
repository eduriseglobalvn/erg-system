// The plain beach for machines without WebGL or with a slow one: the same squares, drawn flat, nothing moves.
import { SAND, WET, drawFace, drawFlag } from "@/features/games/dig/engine/dig-draw";
import type { DigEvents, DigStage } from "@/features/games/dig/engine/dig-stage";
import { FLAG } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

export function startFlatDig(parent: HTMLElement, events: DigEvents): DigStage {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", inset: "0", margin: "auto", maxWidth: "92%", maxHeight: "74%", aspectRatio: "1", borderRadius: "18px", boxShadow: "0 10px 30px rgba(10,40,60,.35)", cursor: "pointer" });
  parent.append(canvas);

  let view: DigData | null = null;
  let cursor = -1;

  const paint = () => {
    const size = Math.max(240, Math.round(Math.min(parent.clientWidth * 0.92, parent.clientHeight * 0.74) * Math.min(window.devicePixelRatio, 1.5)));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    const pen = canvas.getContext("2d");
    if (!pen || !view) return;
    const { side, cells } = view;
    const cell = size / side;
    cells.forEach((value, index) => {
      const [x, y] = [(index % side) * cell, Math.floor(index / side) * cell];
      const tone = ((index % side) + Math.floor(index / side)) % 2;
      pen.fillStyle = value >= 0 ? WET[tone] : SAND[tone];
      pen.fillRect(x, y, cell, cell);
      if (value < 0) {
        // A covered square stands out: light on top, shade below.
        pen.fillStyle = "rgba(255,255,255,.45)";
        pen.fillRect(x, y, cell, cell * 0.08);
        pen.fillStyle = "rgba(120,80,20,.28)";
        pen.fillRect(x, y + cell * 0.92, cell, cell * 0.08);
      }
      if (value === FLAG) drawFlag(pen, x + cell / 2, y + cell / 2, cell);
      else drawFace(pen, value, x + cell / 2, y + cell / 2, cell);
    });
    if (cursor >= 0) {
      pen.strokeStyle = "rgb(255,210,31)";
      pen.lineWidth = Math.max(3, cell * 0.08);
      pen.strokeRect((cursor % side) * cell + pen.lineWidth / 2, Math.floor(cursor / side) * cell + pen.lineWidth / 2, cell - pen.lineWidth, cell - pen.lineWidth);
    }
  };

  const cellAt = (event: MouseEvent) => {
    if (!view) return -1;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [Math.floor(((event.clientX - box.left) / box.width) * view.side), Math.floor(((event.clientY - box.top) / box.height) * view.side)];
    return x < 0 || y < 0 || x >= view.side || y >= view.side ? -1 : y * view.side + x;
  };
  const pick = (flag: boolean) => (event: MouseEvent) => {
    event.preventDefault();
    const cell = cellAt(event);
    if (cell >= 0) events.onPick(cell, flag);
  };
  const onClick = pick(false);
  const onMenu = pick(true);
  const onMove = (event: MouseEvent) => events.onHover(cellAt(event));
  const onLeave = () => events.onHover(-1);
  canvas.addEventListener("click", onClick);
  canvas.addEventListener("contextmenu", onMenu);
  canvas.addEventListener("mousemove", onMove);
  canvas.addEventListener("mouseleave", onLeave);

  const observer = new ResizeObserver(paint);
  observer.observe(parent);

  return {
    kind: "2d",
    setView: (next) => {
      view = next;
      paint();
    },
    setCursor: (cell) => {
      cursor = cell;
      paint();
    },
    destroy: () => {
      observer.disconnect();
      canvas.remove();
    },
  };
}
