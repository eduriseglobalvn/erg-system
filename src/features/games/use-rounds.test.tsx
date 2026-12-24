import { render } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";

import type { RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { useRounds } from "@/features/games/use-rounds";
import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";

type Rounds = ReturnType<typeof useRounds<RoundKind>>;

// As in the match: the hook lives in the parent, the child pays out and asks again from an effect of its own.
function Child({ rounds }: { rounds: Rounds }) {
  const paid = rounds.paid?.no;
  useEffect(() => {
    if (paid === 1) rounds.open("START", true);
  }, [paid]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

let hook: Rounds;
function Parent({ state, send }: { state: RoomViewState; send: () => boolean }) {
  const rounds = useRounds<RoundKind>(state, send);
  useEffect(() => {
    hook = rounds;
  });
  return <Child rounds={rounds} />;
}

describe("asking a round again", () => {
  it("asks the server for a new one, also from a child's effect right when the last one closed", () => {
    const send = vi.fn(() => true);
    const state = (open: boolean): RoomViewState => ({ ...initialRoomViewState, connection: "open", phase: "RUNNING", round: { no: 1, kind: "START", total: 3, marks: [false, false, false], open } });
    const view = render(<Parent state={state(true)} send={send} />);
    view.rerender(<Parent state={state(true)} send={send} />);
    hook.open("START");
    view.rerender(<Parent state={state(true)} send={send} />);
    send.mockClear();
    view.rerender(<Parent state={state(false)} send={send} />);
    expect(send).toHaveBeenCalledWith({ type: "round.request", data: { kind: "START" } });
    expect(hook.waiting).toBe(true);
  });
});
