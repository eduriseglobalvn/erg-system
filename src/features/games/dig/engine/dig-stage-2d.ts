// The plain board for machines without WebGL or with a slow one: the same squares, drawn flat, nothing moves.
import { GOLD, drawHint, drawLock, drawMine, drawNumber, tone } from "@/features/games/dig/engine/dig-draw";
import type { DigEvents, DigStage } from "@/features/games/dig/engine/dig-stage";
import { FREE, HOLE, LOCKED, around, isMine, preview } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

export function startFlatDig(parent: HTMLElement, events: DigEvents): DigStage {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", inset: "0", margin: "auto", maxWidth: "88%", maxHeight: "66%", aspectRatio: "1", cursor: "pointer" });
  parent.append(canvas);

  let view: DigData | null = null;
  let cursor = -1;
  let held = -1;

  const paint = () => {
    const size = Math.max(240, Math.round(Math.min(parent.clientWidth * 0.88, parent.clientHeight * 0.66) * Math.min(window.devicePixelRatio, 1.5)));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    const pen = canvas.getContext("2d");
    if (!pen || !view) return;
    const { side, hint } = view;
    const cells = preview(view.cells, held, cursor);
    // With a mine in hand that has somewhere to go, it is drawn there, lifted; else lifted where it was.
    const lifted = held < 0 ? -1 : cells === view.cells ? held : cursor;
    const cell = size / side;
    pen.clearRect(0, 0, size, size);
    cells.forEach((value, index) => {
      if (value === HOLE) return;
      const [x, y, gap] = [(index % side) * cell, Math.floor(index / side) * cell, cell * 0.04];
      const count = value === FREE ? around(cells, side, index) : 0;
      pen.fillStyle = "rgba(20,40,70,.28)";
      pen.beginPath();
      pen.roundRect(x + gap, y + gap * 2, cell - gap * 2, cell - gap * 2, cell * 0.14);
      pen.fill();
      pen.fillStyle = tone(count, value === LOCKED);
      pen.beginPath();
      pen.roundRect(x + gap, y + gap, cell - gap * 2, cell - gap * 3, cell * 0.14);
      pen.fill();
      const [cx, cy] = [x + cell / 2, y + cell / 2 - gap / 2];
      if (hint && held < 0 && (index === hint[0] || index === hint[1])) drawHint(pen, index === hint[1], cx, cy, cell);
      if (value === LOCKED) drawLock(pen, cx, cy, cell);
      if (isMine(value)) drawMine(pen, cx, index === lifted ? cy - cell * 0.14 : cy, index === lifted ? cell * 1.12 : cell);
      else drawNumber(pen, count, cx, cy, cell);
    });
    if (cursor >= 0 && view.cells[cursor] !== HOLE) {
      pen.strokeStyle = GOLD;
      pen.lineWidth = Math.max(3, cell * 0.07);
      pen.beginPath();
      pen.roundRect((cursor % side) * cell + pen.lineWidth, Math.floor(cursor / side) * cell + pen.lineWidth, cell - pen.lineWidth * 2, cell - pen.lineWidth * 2, cell * 0.14);
      pen.stroke();
    }
  };

  const cellAt = (event: MouseEvent) => {
    if (!view) return -1;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [Math.floor(((event.clientX - box.left) / box.width) * view.side), Math.floor(((event.clientY - box.top) / box.height) * view.side)];
    return x < 0 || y < 0 || x >= view.side || y >= view.side || view.cells[y * view.side + x] === HOLE ? -1 : y * view.side + x;
  };
  const pick = (back: boolean) => (event: MouseEvent) => {
    event.preventDefault();
    const cell = cellAt(event);
    if (cell >= 0 || back) events.onPick(cell, back);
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
    setView: (next, inHand) => {
      view = next;
      held = inHand;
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
