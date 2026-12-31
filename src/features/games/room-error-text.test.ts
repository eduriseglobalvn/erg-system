import { expect, it } from "vitest";

import { gameErrorText } from "@/features/games/room-error-text";

it("a game refusal is told in Vietnamese by its code", () => {
  expect(gameErrorText({ code: "NO_MONEY", message: "Not enough money" })).toBe("Không đủ tiền.");
  expect(gameErrorText({ code: "WHATEVER", message: "Nope" })).toMatch(/Thử lại/);
  expect(gameErrorText({ code: "X", message: "Phòng đã đầy" })).toBe("Phòng đã đầy");
});
