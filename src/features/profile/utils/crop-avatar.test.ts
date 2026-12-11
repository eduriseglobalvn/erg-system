import { describe, expect, it } from "vitest";
import { centreSquare } from "@/features/profile/utils/crop-avatar";

describe("centreSquare", () => {
  it("takes the middle of a landscape photo", () => {
    expect(centreSquare(4032, 3024)).toEqual({ side: 3024, x: 504, y: 0 });
  });
  it("takes the middle of a portrait photo", () => {
    expect(centreSquare(300, 500)).toEqual({ side: 300, x: 0, y: 100 });
  });
});
