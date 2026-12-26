import { describe, expect, it } from "vitest";

import type { SeaView } from "@/features/games/sea/engine/sea-view";
import { petVisits } from "@/features/games/sea/student/sea-pets";

const view = { turn: 3, pet: "soi:2", rivals: [{ id: "b", name: "Bình", pet: "meo:1" }, { id: "c", name: "Chi", pet: "" }] } as unknown as SeaView;
const shell = (by: string, to: string, hit = true) => ({ by, to, cell: 1, hit, sunk: false });

describe("petVisits", () => {
  it("sends my PET to the one I hit, once for a volley", () => {
    const visits = petVisits([shell("me", "b"), shell("me", "b")], view, "b");
    expect(visits).toHaveLength(1);
    expect(visits[0]).toMatchObject({ look: "soi:2", owner: null, from: 24, to: 76 });
  });
  it("sends the PET of whoever hit me", () => {
    expect(petVisits([shell("b", "me"), shell("c", "me")], view, "b")).toMatchObject([{ look: "meo:1", owner: "Bình", from: 76, to: 24 }, { owner: "Chi", from: 91, to: 24 }]);
  });
  it("stays home after a miss and when two others fight", () => {
    expect(petVisits([shell("me", "b", false), shell("b", "c")], view, "b")).toEqual([]);
  });
});
