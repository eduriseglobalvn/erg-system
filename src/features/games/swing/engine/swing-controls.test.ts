import { describe, expect, it } from "vitest";
import { SwingControls } from "@/features/games/swing/engine/swing-controls";

const touch = (target: EventTarget, type: string, pointerId: number, clientX: number, clientY: number) => {
  const event = new MouseEvent(type, { bubbles: true, clientX, clientY });
  Object.assign(event, { pointerId, pointerType: "touch" });
  target.dispatchEvent(event);
};

describe("SwingControls on a computer", () => {
  it("sends the hand of the pressed button or key out, while the other hand holds", () => {
    const surface = document.createElement("div");
    const controls = new SwingControls(surface);
    const mouse = (target: EventTarget, type: string, buttons: number) => {
      const event = new MouseEvent(type, { bubbles: true, buttons });
      Object.assign(event, { pointerId: 1, pointerType: "mouse" });
      target.dispatchEvent(event);
    };

    mouse(surface, "pointerdown", 1);
    expect([controls.left, controls.right]).toEqual([false, true]);
    mouse(window, "pointerup", 0);

    mouse(surface, "pointerdown", 2);
    expect([controls.left, controls.right]).toEqual([true, false]);
    mouse(window, "pointerup", 0);

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyA" }));
    expect([controls.left, controls.right]).toEqual([false, true]);
    controls.destroy();
  });
});

describe("SwingControls on a phone", () => {
  it("sends the free hand to the rock the second finger touches, even on the same side", () => {
    const surface = document.createElement("div");
    Object.defineProperty(surface, "clientWidth", { value: 400 });
    document.body.append(surface);
    const controls = new SwingControls(surface);

    touch(surface, "pointerdown", 1, 50, 500);
    expect([controls.left, controls.right]).toEqual([true, false]);

    touch(surface, "pointerdown", 2, 80, 200);
    expect([controls.left, controls.right]).toEqual([true, true]);
    expect(controls.aim).toEqual({ screen: { x: 80, h: 200 }, pinned: true });

    touch(window, "pointerup", 1, 50, 500);
    expect([controls.left, controls.right]).toEqual([false, true]);
    controls.destroy();
  });
});
