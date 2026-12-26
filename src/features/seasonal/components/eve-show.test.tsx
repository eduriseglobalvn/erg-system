import { act, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import EveShow from "./eve-show";

vi.mock("@/components/seasonal/new-year/eve/eve-scene", () => ({ EveScene: () => <div data-eve-scene /> }));

it("closes at once when a quiz starts", async () => {
  const onDone = vi.fn();
  render(<EveShow eve={{ id: "2027-01-01", at: 0, until: 1, words: ["2027"], title: "x" }} onDone={onDone} zero={0} />);
  expect(onDone).not.toHaveBeenCalled();
  await act(async () => document.documentElement.setAttribute("data-erg-quiz-active", ""));
  expect(onDone).toHaveBeenCalledOnce();
  document.documentElement.removeAttribute("data-erg-quiz-active");
});

it("says when the scene is on the screen", () => {
  const onShown = vi.fn();
  render(<EveShow eve={{ id: "2027-01-01", at: 0, until: 1, words: ["2027"], title: "x" }} onDone={vi.fn()} onShown={onShown} zero={0} />);
  expect(onShown).toHaveBeenCalled();
});
