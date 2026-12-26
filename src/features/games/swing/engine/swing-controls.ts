// Turns mouse, keyboard and thumbs into "left hand holds", "right hand holds", "jump" and where the free hand goes.
import type { Point } from "@/features/games/swing/engine/swing-map";

export type Aim = { /** Pointer on the screen, in CSS pixels of the game. */ screen: Point; /** A finger touched a rock: the point stays on the wall while the view moves. */ pinned?: true } | { /** From the chest, in game pixels: thumbs cannot point at a place they cover. */ offset: Point };

export class SwingControls {
  left = false;
  right = false;
  aim: Aim = { offset: { x: 0, h: 60 } };
  /** The window lost the focus: buttons let go from now on go unheard. */
  onAway: (() => void) | null = null;
  private jumps = 0;
  private newest = -1;
  private readonly keys = new Set<string>();
  private buttons = 0;
  /** Each finger on the glass holds one hand. */
  private readonly thumbs = new Map<number, "left" | "right">();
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
    const at = this.at(event);
    // A finger touches the rock it wants: the hand no other finger holds goes there.
    const taken = new Set(this.thumbs.values());
    const side = taken.has("left") ? "right" : taken.has("right") ? "left" : at.x < this.surface.clientWidth / 2 ? "left" : "right";
    this.thumbs.set(event.pointerId, side);
    this.newest = event.pointerId;
    this.aim = { screen: at, pinned: true };
    this.update();
  }

  private move(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      this.mouse(event);
      return;
    }
    if (event.pointerId === this.newest) this.aim = { screen: this.at(event), pinned: true };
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
    const thumbs = [...this.thumbs.values()];
    // A button or key sends its own side's hand out, so it is the other hand that holds. A thumb holds where it touches.
    this.left = (this.buttons & 2) > 0 || this.keys.has("KeyD") || thumbs.includes("left");
    this.right = (this.buttons & 1) > 0 || this.keys.has("KeyA") || thumbs.includes("right");
  }
}
