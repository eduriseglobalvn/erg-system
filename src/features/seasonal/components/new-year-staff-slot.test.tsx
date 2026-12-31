import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { greetingOwed, greetingShown, oweGreeting } from "@/domain/seasonal/new-year-season";

import { NewYearStaffSlot } from "./new-year-staff-slot";

const season = vi.hoisted(() => ({ phase: "day" as "day" | "countdown" | null, maySend: true, lunar: false }));
const navigate = vi.hoisted(() => vi.fn());
vi.mock("@/themes/use-new-year-phase", () => ({ useNewYearPhase: () => (season.lunar ? null : season.phase), useStaffNewYearPhase: () => season.phase }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getAuthScope: () => ({ accountId: "gv1" }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/features/notification-campaigns/model/can-send-campaigns", () => ({ canSendCampaigns: () => season.maySend }));
vi.mock("@/components/seasonal/new-year/mai/staff-banner", () => ({
  default: ({ greeting, onWish }: { greeting: string; onWish?: () => void }) => <section>{greeting}{onWish ? <button onClick={onWish} type="button">Gửi lời chúc</button> : null}</section>,
}));
vi.mock("@/components/seasonal/new-year/mai/greeting", async () => {
  const { GreetingPopup } = await import("@/components/seasonal/new-year/shared/greeting-popup");
  return {
    default: ({ onShown, role }: { onShown: () => void; role: string }) => (
      <GreetingPopup onShown={onShown}>{({ titleId, close }) => <p><span id={titleId}>Chào {role}</span>{close}</p>}</GreetingPopup>
    ),
  };
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const dialog = () => screen.queryByRole("dialog", { name: "Chào teacher" });
/** Shows the home page and waits out the opening delay. */
async function open() {
  const view = render(<NewYearStaffSlot portal="lms" />, { wrapper: StrictMode });
  await act(() => vi.dynamicImportSettled());
  await wait(700);
  return view;
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 0, 1, 9) });
  season.phase = "day";
  season.maySend = true;
  season.lunar = false;
  // Watched already: these are about the greeting card (the question has its own tests with the gate).
  localStorage.setItem("erg-eve-2027-01-01", '["gv1"]');
});
afterEach(() => {
  cleanup();
  greetingShown();
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-erg-quiz-active");
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the greeting after a sign-in", () => {
  it("shows once per sign-in, not on a reload, and again after the next one", async () => {
    await open();
    expect(dialog()).toBeNull();
    cleanup();

    oweGreeting();
    await open();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Đóng" }));
    expect(greetingOwed()).toBe(false);
    await wait(6000);
    expect(dialog()).toBeNull();
    cleanup();
    await open();
    expect(dialog()).toBeNull();
    cleanup();

    oweGreeting();
    await open();
    expect(dialog()).not.toBeNull();
  });

  it("is not owed for a sign-in outside 1-3/1", () => {
    vi.setSystemTime(new Date(2026, 11, 31, 9));
    oweGreeting();
    expect(greetingOwed()).toBe(false);
  });

  it("counts down on the button, pausing in a hidden tab", async () => {
    oweGreeting();
    await open();
    const button = screen.getByRole("button", { name: "Đóng" });
    expect(button.textContent).toBe("Đóng (5s)");
    await wait(2000);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => void fireEvent(document, new Event("visibilitychange")));
    await wait(10_000);
    expect(button.textContent).toBe("Đóng (3s)");
    hidden.mockReturnValue(false);
    act(() => void fireEvent(document, new Event("visibilitychange")));
    await wait(3000);
    await wait(300);
    expect(dialog()).toBeNull();
  });

  it.each([
    ["the button", () => fireEvent.click(screen.getByRole("button", { name: "Đóng" }))],
    ["the backdrop", () => fireEvent.click(document.querySelector(".tet-scrim")!)],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
  ])("closes by %s, not by a click on the card, and returns focus", async (_, close) => {
    const before = document.body.appendChild(document.createElement("button"));
    before.focus();
    oweGreeting();
    await open();
    fireEvent.click(document.querySelector("[data-tet-card] p")!);
    expect(dialog()).not.toBeNull();
    act(() => void close());
    expect(document.activeElement).toBe(before);
    await wait(300);
    expect(dialog()).toBeNull();
  });

  it("waits for a quiz, and stays owed while it does", async () => {
    document.documentElement.setAttribute("data-erg-quiz-active", "");
    oweGreeting();
    await open();
    await wait(5000);
    expect(dialog()).toBeNull();
    expect(greetingOwed()).toBe(true);
    document.documentElement.removeAttribute("data-erg-quiz-active");
    await wait(1000);
    expect(dialog()).not.toBeNull();
  });
});

describe("the staff banner", () => {
  it("counts the days left and opens the compose screen with a greeting by name", async () => {
    season.phase = "countdown";
    vi.setSystemTime(new Date(2026, 11, 30, 9));
    await open();
    expect(document.querySelector("section")!.textContent).toContain("Còn 2 ngày nữa là đến năm 2027");
    fireEvent.click(screen.getByRole("button", { name: "Gửi lời chúc" }));
    expect(navigate).toHaveBeenCalledWith({ href: "/teacher/notifications/compose?greeting=new-year" });
  });

  it("offers no greeting without the send permission, and is absent out of season", async () => {
    season.maySend = false;
    await open();
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    season.phase = null;
    await open();
    expect(document.querySelector("section")).toBeNull();
  });

  it("offers no solar-year wish or popup at Tết Nguyên Đán", async () => {
    // Owed from 1/1, so only the lunar day itself keeps the popup away.
    oweGreeting();
    season.lunar = true;
    vi.setSystemTime(new Date(2027, 1, 6, 9));
    await open();
    expect(document.querySelector("section")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
