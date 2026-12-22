import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ErgTierChip, ErgRankEmblem, ErgTierFrame } from "./erg-tier";
import { ErgRankRing } from "./erg-tier-crest";

describe("ErgTier", () => {
  it("labels the emblem with the tier name", () => {
    render(<ErgRankEmblem tier="kc" size={64} />);
    expect(screen.getByRole("img", { name: "Kim cương" })).toBeTruthy();
  });
  it("gives every emblem its own gradient ids", () => {
    const { container } = render(<><ErgRankEmblem tier="td" size={40} /><ErgRankEmblem tier="td" size={40} /></>);
    const ids = [...container.querySelectorAll("linearGradient")].map((g) => g.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getAllByRole("img", { name: "Thách đấu" })).toHaveLength(2);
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
