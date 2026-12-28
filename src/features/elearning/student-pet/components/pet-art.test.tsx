import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PetFigure } from "./pet-art";

const loop = () => document.querySelector<HTMLImageElement>('img[src$="meo.loop.webp"]');

describe("PetFigure in a list", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("plays the recorded motion, over the picture until it has loaded", () => {
    render(<PetFigure hatched species="meo" stage={4} size={48} view="loop" />);
    const still = screen.getByRole("img");
    expect(still).toHaveStyle({ opacity: "1" });
    fireEvent.load(loop()!);
    expect(still).toHaveStyle({ opacity: "0" });
    expect(loop()).toHaveStyle({ opacity: "1" });
  });

  it("keeps the still picture for people who asked for less motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<PetFigure hatched species="meo" stage={4} size={48} view="loop" />);
    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(loop()).toBeNull();
  });
});
