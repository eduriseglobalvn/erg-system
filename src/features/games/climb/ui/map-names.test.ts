import { expect, it } from "vitest";

import { stageMap } from "@/features/games/climb/ui/map-names";

it("walks through every map and starts over", () => {
  expect([0, 1, 2, 3, 4].map((stage) => stageMap("desert", stage))).toEqual(["desert", "forest", "ice", "snow", "desert"]);
});
