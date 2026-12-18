import { expect, it } from "vitest";

import { stageMap } from "@/features/games/climb/ui/map-names";

it("walks through every map and starts over", () => {
  expect(Array.from({ length: 19 }, (_, stage) => stageMap("desert", stage))).toEqual(["desert", "forest", "ice", "storm", "cloud", "waterfall", "mushroom", "factory", "sea", "clock", "web", "swamp", "thunder", "pyramid", "castle", "dark", "volcano", "snow", "desert"]);
});
