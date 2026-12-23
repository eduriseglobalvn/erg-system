import { expect, it } from "vitest";

import { stageMap } from "@/features/games/climb/ui/map-names";

it("walks through every map and starts over", () => {
  expect(Array.from({ length: 23 }, (_, stage) => stageMap("desert", stage))).toEqual(["desert", "forest", "ice", "storm", "cloud", "waterfall", "mushroom", "factory", "sea", "clock", "web", "waterfall2", "swamp", "thunder", "pyramid", "sea2", "castle", "clock2", "dark", "thunder2", "volcano", "snow", "desert"]);
});
