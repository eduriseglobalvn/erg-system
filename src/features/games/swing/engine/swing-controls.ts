// Turns mouse, keyboard and thumbs into "left hand", "right hand", "jump" and where the free hand goes.
import type { Point } from "@/features/games/swing/engine/swing-map";

export type Aim = { /** Pointer on the screen, in CSS pixels of the game. */ screen: Point } | { /** From the chest, in game pixels: thumbs cannot point at a place they cover. */ offset: Point };

/** How far the free hand goes for a pixel of thumb movement. */
const THUMB_GAIN = 1.9;
const THUMB_REACH = 240;

export class SwingControls {
  left = false;
  right = false;
  aim: Aim = { offset: { x: 0, h: 60 } };
  /** The window lost the focus: buttons let go from now on go unheard. */
  onAway: (() => void) | null = null;
  private jumps = 0;
  private readonly keys = new Set<string>();
  private buttons = 0;
  private readonly thumbs = new Map<number, { side: "left" | "right"; x: number; y: number }>();
  private readonly stop = new AbortController();
  private readonly surface: HTMLElement;

  constructor(surface: HTMLElement) {
    this.surface = surface;
    const { signal } = this.stop;
    const on = <K extends keyof WindowEventMap>(type: K, handler: (event: WindowEventMap[K]) => void) => window.addEventListener(type, handler, { signal });
    surface.addEventListener("pointerdown", (event) => this.down(event), { signal });
    surface.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
    // On the window: a button let go outside the game still lets go.
    on("pointermove", (event) => this.move(event));
    on("pointerup", (event) => this.up(event));
    on("pointercancel", (event) => this.up(event));
    on("blur", () => {
      this.onAway?.();
      this.releaseAll();
    });
    on("keydown", (event) => this.key(event, true));
    on("keyup", (event) => this.key(event, false));
  }

  jump() {
    this.jumps += 1;
  }

  /** True once per press. */
  takeJump(): boolean {
    if (!this.jumps) return false;
    this.jumps = 0;
    return true;
  }

  releaseAll() {
    this.keys.clear();
    this.thumbs.clear();
    this.buttons = 0;
    this.jumps = 0;
    this.update();
  }

  destroy() {
    this.stop.abort();
  }

  private at(event: PointerEvent): Point {
    const box = this.surface.getBoundingClientRect();
    return { x: event.clientX - box.left, h: event.clientY - box.top };
  }

  private down(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      this.mouse(event);
      return;
    }
    const { x } = this.at(event);
    this.thumbs.set(event.pointerId, { side: x < this.surface.clientWidth / 2 ? "left" : "right", x: event.clientX, y: event.clientY });
    this.update();
  }

  private move(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      this.mouse(event);
      return;
    }
    const thumb = this.thumbs.get(event.pointerId);
    if (!thumb) return;
    const x = (event.clientX - thumb.x) * THUMB_GAIN;
    const h = (thumb.y - event.clientY) * THUMB_GAIN + 60;
    const far = Math.max(1, Math.hypot(x, h) / THUMB_REACH);
    this.aim = { offset: { x: x / far, h: h / far } };
  }

  private up(event: PointerEvent) {
    if (event.pointerType !== "touch") this.mouse(event);
    else if (this.thumbs.delete(event.pointerId)) this.update();
  }

  private mouse(event: PointerEvent) {
    // A press that began on a button of the page is not a grip.
    if (event.type !== "pointerdown") this.buttons &= event.buttons;
    else this.buttons = event.buttons;
    // The second button of a mouse arrives as a move, not as a new pointerdown.
    if (event.type === "pointermove" && this.buttons && event.buttons !== this.buttons) this.buttons = event.buttons;
    this.aim = { screen: this.at(event) };
    this.update();
  }

  private key(event: KeyboardEvent, down: boolean) {
    if (event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable=true]")) return;
    if (event.code === "Space") {
      if (down && event.target instanceof HTMLElement && event.target.closest("button")) return;
      event.preventDefault();
      if (down && !event.repeat) this.jump();
      return;
    }
    if (event.code !== "KeyA" && event.code !== "KeyD") return;
    if (down) this.keys.add(event.code);
    else this.keys.delete(event.code);
    this.update();
  }

  private update() {
    const thumbs = [...this.thumbs.values()].map((thumb) => thumb.side);
    this.left = (this.buttons & 1) > 0 || this.keys.has("KeyA") || thumbs.includes("left");
    this.right = (this.buttons & 2) > 0 || this.keys.has("KeyD") || thumbs.includes("right");
  }
}
