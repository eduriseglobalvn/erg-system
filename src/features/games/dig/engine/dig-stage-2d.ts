// The flat minefield: one 2D canvas, redrawn when something changes. It is what a machine without WebGL gets, and what
// stands on screen until the 3D field has drawn its first picture.
import { ME, TINTS, drawChest, drawMine, drawNumber, drawRunner, tone } from "@/features/games/dig/engine/dig-draw";
import type { DigEvents, DigMark, DigStage } from "@/features/games/dig/engine/dig-stage";
import { HIDDEN, MINE, isNext } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

export function startFlatDig(parent: HTMLElement, events: DigEvents): DigStage {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", left: "50%", top: "49%", transform: "translate(-50%, -50%)", cursor: "pointer", borderRadius: "14px" });
  parent.append(canvas);
  let view: DigData | null = null;
  let crowd: readonly DigMark[] = [];
  /** The square of a blast that still shows, and when it stops showing. */
  let flash = -1;
  let flashTimer = 0;

  const draw = () => {
    const pen = canvas.getContext("2d");
    if (!view || !pen) return;
    // One more row than the field: the chest stands above it.
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    const size = Math.max(24, Math.floor(Math.min((parent.clientWidth * 0.6) / view.cols, (parent.clientHeight * 0.68) / (view.rows + 1))));
    const [wide, high] = [view.cols * size, (view.rows + 1) * size];
    if (canvas.width !== Math.round(wide * ratio) || canvas.height !== Math.round(high * ratio)) {
      canvas.width = Math.round(wide * ratio);
      canvas.height = Math.round(high * ratio);
      canvas.style.width = `${wide}px`;
      canvas.style.height = `${high}px`;
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, wide, high);
    drawChest(pen, wide / 2, size * 0.55, size * 0.9, view.done);
    const gap = Math.max(1, size * 0.05);
    view.cells.forEach((value, cell) => {
      const [x, y] = [(cell % view!.cols) * size, (Math.floor(cell / view!.cols) + 1) * size];
      pen.fillStyle = cell === flash ? "rgb(255,236,120)" : tone(view!, cell);
      pen.beginPath();
      pen.roundRect(x + gap, y + gap, size - gap * 2, size - gap * 2, size * 0.16);
      pen.fill();
      // The squares a step can go to carry a white frame.
      if (!view!.done && isNext(view!, cell) && value !== MINE) {
        pen.strokeStyle = "rgba(255,255,255,.95)";
        pen.lineWidth = Math.max(2, size * 0.07);
        pen.stroke();
      }
      if (value === MINE) drawMine(pen, x + size / 2, y + size / 2, size);
      else if (value !== HIDDEN) drawNumber(pen, value, x + size / 2, y + size / 2, size);
    });
    const middle = (cell: number) => [((cell % view!.cols) + 0.5) * size, (Math.floor(cell / view!.cols) + 1.5) * size] as const;
    crowd.forEach(({ at, tint, name }, index) => {
      const [cx, cy] = middle(at);
      // Runners on one square stand a little apart, so each can be seen.
      drawRunner(pen, TINTS[tint % TINTS.length], name.trim().charAt(0).toUpperCase(), cx + ((index % 3) - 1) * size * 0.2, cy - size * 0.16, size * 0.18);
    });
    const [cx, cy] = middle(view.at);
    drawRunner(pen, ME, "★", cx, cy, size * 0.3);
  };

  const cellAt = (event: MouseEvent) => {
    if (!view) return -1;
    const box = canvas.getBoundingClientRect();
    const size = box.width / view.cols;
    const [x, y] = [Math.floor((event.clientX - box.left) / size), Math.floor((event.clientY - box.top) / size) - 1];
    return x < 0 || y < 0 || x >= view.cols || y >= view.rows ? -1 : y * view.cols + x;
  };
  const onClick = (event: MouseEvent) => {
    const cell = cellAt(event);
    if (cell >= 0) events.onStep(cell);
  };
  canvas.addEventListener("click", onClick);
  const observer = new ResizeObserver(draw);
  observer.observe(parent);

  return {
    kind: "2d",
    setView: (next) => {
      if (view && next.level === view.level && next.blasts > view.blasts) {
        flash = next.blast;
        window.clearTimeout(flashTimer);
        flashTimer = window.setTimeout(() => {
          flash = -1;
          draw();
        }, 700);
      }
      view = next;
      draw();
    },
    setCrowd: (marks) => {
      crowd = marks;
      draw();
    },
    destroy: () => {
      window.clearTimeout(flashTimer);
      observer.disconnect();
      canvas.removeEventListener("click", onClick);
      canvas.remove();
    },
  };
}
