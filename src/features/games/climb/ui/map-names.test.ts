import { expect, it } from "vitest";

import { stageMap } from "@/features/games/climb/ui/map-names";

it("walks through every map and starts over", () => {
  expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((stage) => stageMap("desert", stage))).toEqual(["desert", "forest", "ice", "storm", "cloud", "mushroom", "factory", "waterfall", "sea", "thunder", "clock", "web", "swamp", "pyramid", "castle", "snow", "desert"]);
});
