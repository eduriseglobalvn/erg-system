import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ErgTierChip, ErgRankEmblem, ErgTierFrame } from "./erg-tier";
import { ErgRankRing } from "./erg-tier-crest";

describe("ErgTier", () => {
  it("labels the emblem with the tier name", () => {
    render(<ErgRankEmblem tier="kc" size={64} />);
    expect(screen.getByRole("img", { name: "Kim cương" })).toBeTruthy();
  });
  it("uses the v5 emblem art of the tier", () => {
    render(<ErgRankEmblem tier="td" size={40} />);
    expect(screen.getByRole("img", { name: "Thách đấu" }).getAttribute("src")).toBe("/rank-frames/emblem-td.webp");
  });
  it("renders the avatar unframed when there is no tier (hidden or no frame)", () => {
    const { container } = render(<ErgTierFrame tier={null} size={36}><b>MA</b></ErgTierFrame>);
    expect(container.querySelector("span")).toBeNull();
    expect(container.textContent).toBe("MA");
  });
  it("shows chip text", () => {
    render(<ErgTierChip tier="dong">Đồng 2</ErgTierChip>);
    expect(screen.getByText("Đồng 2")).toBeTruthy();
  });

  it("draws the rank frame around the avatar, and none without a tier", () => {
    const { container, rerender } = render(<ErgRankRing tier="dct" size={28}><b>MA</b></ErgRankRing>);
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/rank-frames/crest-dct.webp");
    rerender(<ErgRankRing tier={null} size={28}><b>MA</b></ErgRankRing>);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("MA")).toBeTruthy();
  });
});
