import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { HackMachine, HackView, PlayerState } from "@/features/games/game-types";
import { HackRoomView } from "@/features/games/hack/hack-room";
import { AttackMap } from "@/features/games/hack/ui/attack-map";
import { cleanLine } from "@/features/games/hack/ui/hack-terminal";
import { initialRoomViewState, type RoomViewState } from "@/features/games/room-state";

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));

const hack: HackView = { code: "m01", servers: 0, layer: 0, layers: ["SCAN", "FIREWALL", "VAULT"], command: null, targets: [], incoming: null, immuneUntil: 0 };
const me: PlayerState = { playerId: "p1", displayName: "An", stars: 0, coins: 50, streak: 1, rank: 1, playerCount: 2, answeredCount: 1, correctCount: 1 };
const question = { index: 1, total: 3, question: { id: "q1", kind: "single_choice", title: "Câu một?", points: 1, feedback: { correct: "", incorrect: "", partial: "" }, choices: [{ id: "a", label: "Có", correct: false }, { id: "b", label: "Không", correct: false }] } as never };
const incoming = { code: "m02", name: "Bình", block: "chan 4821", endsAt: Date.now() + 8_000 };

function play(state: Partial<RoomViewState>, view: Partial<HackView> = {}) {
  const send = vi.fn(() => true);
  render(<HackRoomView state={{ ...initialRoomViewState, connection: "open", phase: "RUNNING", endsAt: Date.now() + 300_000, me: { ...me, hack: { ...hack, ...view } }, ...state }} room={undefined} send={send} retryNow={vi.fn()} />);
  return send;
}
const typeLine = (field: HTMLElement, text: string) => {
  fireEvent.change(field, { target: { value: text } });
  fireEvent.submit(field.closest("form")!);
};

describe("the hacking game's terminal", () => {
  beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("takes the keyboard and sends the typed command without accents or capitals", () => {
    const send = play({ screen: "HACK_TYPE" }, { command: "quet 37" });
    const field = screen.getByRole("textbox", { name: "Dòng lệnh" });
    expect(document.activeElement).toBe(field);
    typeLine(field, "QUÉT  37");
    expect(send).toHaveBeenCalledWith({ type: "hack.type", data: { text: "quet 37" } });
    expect(field).toHaveProperty("value", "");
  });

  it("sends nothing for an empty line and locks while the teacher holds the game", () => {
    const send = play({ screen: "HACK_TYPE", phase: "PAUSED" }, { command: "quet 37" });
    const field = screen.getByRole("textbox", { name: "Dòng lệnh" });
    expect(field).toHaveProperty("disabled", true);
    fireEvent.submit(field.closest("form")!);
    expect(send).not.toHaveBeenCalled();
  });

  it("lists the machines an attack may go for", () => {
    play({ screen: "HACK_TARGET" }, { targets: [{ code: "m02", displayName: "Bình", coins: 400 }] });
    expect(within(screen.getByRole("list", { name: "Máy có thể tấn công" })).getByText("m02")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Dòng lệnh" })).toHaveProperty("disabled", false);
  });

  it("puts the alarm over a question, with the keyboard, and keeps the question", () => {
    const send = play({ screen: "QUESTION", question }, { incoming });
    expect(screen.getByRole("dialog")).toBeTruthy();
    const field = within(screen.getByRole("alertdialog")).getByRole("textbox", { name: "Mã chặn" });
    expect(document.activeElement).toBe(field);
    typeLine(field, "chan 4821");
    expect(send).toHaveBeenCalledWith({ type: "hack.type", data: { text: "chan 4821" } });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("drops the keys meant for the question when the alarm came up under the fingers", () => {
    const send = play({ screen: "QUESTION", question }, { incoming });
    const field = screen.getByRole("textbox", { name: "Mã chặn" });
    fireEvent.change(field, { target: { value: "1" } });
    expect(field).toHaveProperty("value", "");
    typeLine(field, "1chan 4821");
    expect(send).toHaveBeenCalledWith({ type: "hack.type", data: { text: "chan 4821" } });
  });

  it("shows what a line did for a moment before the next question covers it", () => {
    vi.useFakeTimers();
    play({ screen: "QUESTION", question, hackEvents: [{ kind: "LAYER", layer: 0, gain: 30, seq: 7 }] }, { layer: 1 });
    expect(screen.getByText(/phá lớp QUÉT CỔNG · \+30 MB/)).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => { vi.advanceTimersByTime(1_200); });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("reads a line the way the server does", () => {
    expect(cleanLine("  Vượt   52")).toBe("vuot 52");
    expect(cleanLine("Đ")).toBe("d");
  });
});

describe("the attack map", () => {
  const machine = (index: number): HackMachine => ({ playerId: `p${index}`, code: `m0${index}`, displayName: `Bạn ${index}`, coins: 10, servers: 0, layer: 1, online: true, alarm: false, team: 0 });

  it("draws every machine and replaces a sent attack by its outcome", () => {
    const sent = { from: "p1", to: "p2", state: "SENT" as const, seq: 1 };
    const { container, rerender } = render(<AttackMap machines={[machine(1), machine(2)]} attacks={[sent]} />);
    expect(screen.getByText("m01")).toBeTruthy();
    const lines = () => container.querySelectorAll("line[pathLength]").length;
    expect(lines()).toBe(1);
    rerender(<AttackMap machines={[machine(1), machine(2)]} attacks={[sent, { ...sent, state: "STOLE", amount: 40, seq: 2 }]} />);
    expect(lines()).toBe(1);
    expect(screen.getByText("-40 MB")).toBeTruthy();
    // The same two again: the older outcome does not hide the new attack.
    rerender(<AttackMap machines={[machine(1), machine(2)]} attacks={[{ ...sent, state: "STOLE", amount: 40, seq: 2 }, { ...sent, seq: 3 }]} />);
    expect(lines()).toBe(2);
  });
});
