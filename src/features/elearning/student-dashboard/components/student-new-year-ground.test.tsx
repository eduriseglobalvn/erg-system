import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { nyGround } from "@/themes/erg-seasonal-new-year-ground";

import { StudentNewYearGround } from "./student-new-year-ground";

const channel = (hex: string, at: number) => {
  const value = parseInt(hex.slice(at, at + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};
const light = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

afterEach(() => {
  vi.useRealTimers();
  document.querySelector('meta[name="theme-color"]')?.remove();
});

describe("StudentNewYearGround", () => {
  it("keeps every word and the focus ring at 4.5:1 or better on the ground", () => {
    for (const colour of [nyGround.text, nyGround.muted, nyGround.ring]) expect(contrast(colour, nyGround.page)).toBeGreaterThanOrEqual(4.5);
  });

  it("paints the page and the phone status bar, and gives both back on leaving the home view", () => {
    vi.useFakeTimers();
    const meta = document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color", content: "cream" }));
    const styles = () => [...document.querySelectorAll("style")].map((node) => node.textContent).join("");
    const view = render(<StudentNewYearGround />);
    vi.runAllTimers();
    expect(meta.content).toBe(nyGround.page);
    expect(styles()).toContain(nyGround.page);
    view.unmount();
    expect(meta.content).toBe("cream");
    expect(styles()).not.toContain(nyGround.page);
  });
});
