import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PUNCH_REMINDER_ATTRIBUTE, QUIZ_ACTIVE_ATTRIBUTE } from "@/features/notifications/push/push-floating-model";
import { COMPANY_TODAY } from "@/test/fixtures/timekeeping-punch-fixtures";
import { PunchReminderDialog } from "./punch-reminder-dialog";

const api = vi.hoisted(() => ({ today: vi.fn() }));
const auth = vi.hoisted(() => ({ accountId: "" }));
vi.mock("../../api/timekeeping-api", () => ({ timekeepingApi: api }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getAuthScope: () => ({ accountId: auth.accountId }) }));

const IN = { ...COMPANY_TODAY, reminder: "IN" as const };
const OUT = { ...COMPANY_TODAY, reminder: "OUT" as const };
const TITLE_IN = "Bạn chưa chấm vào";

// "Để sau" lives for the whole app open, so each test is its own account.
let seq = 0;
beforeEach(() => {
  auth.accountId = `acc-${++seq}`;
  api.today.mockReset().mockResolvedValue(IN);
});
afterEach(() => {
  document.documentElement.removeAttribute(QUIZ_ACTIVE_ATTRIBUTE);
  Object.defineProperty(document, "fullscreenElement", { configurable: true, value: null });
});

function setup(props: { enabled?: boolean; pathname?: string } = {}) {
  const onOpen = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = (pathname: string) => (
    <QueryClientProvider client={client}>
      <PunchReminderDialog enabled={props.enabled ?? true} onOpen={onOpen} pathname={pathname} />
    </QueryClientProvider>
  );
  const view = render(ui(props.pathname ?? "/teacher"));
  return { client, onOpen, unmount: view.unmount, go: (pathname: string) => view.rerender(ui(pathname)) };
}

const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
/** Lets the query settle before asserting that nothing opened. */
async function expectNoDialog() {
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
}

describe("PunchReminderDialog", () => {
  it("marks the page while open, so the push cards wait, and unmarks it on close or removal", async () => {
    const marked = () => document.documentElement.hasAttribute(PUNCH_REMINDER_ATTRIBUTE);
    const first = setup();
    await screen.findByRole("dialog");
    expect(marked()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Để sau" }));
    expect(marked()).toBe(false);
    first.unmount();
    auth.accountId = `acc-${++seq}`;
    const second = setup();
    await waitFor(() => expect(marked()).toBe(true));
    second.unmount();
    expect(marked()).toBe(false);
  });

  it("says the check-in is missing, with the shift and both buttons, none of them focused", async () => {
    setup();
    expect(await screen.findByRole("dialog", { name: TITLE_IN })).toBeInTheDocument();
    expect(screen.getByText("Ca hành chính, 08:00 – 17:00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Để sau" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chấm ngay" })).toBeInTheDocument();
    // Someone typing when it opens must not punch with Enter or Space.
    expect(document.activeElement?.closest("button")).toBeNull();
  });

  it("says the check-out is missing", async () => {
    api.today.mockResolvedValue(OUT);
    setup();
    expect(await screen.findByRole("dialog", { name: "Bạn chưa chấm ra" })).toBeInTheDocument();
  });

  it("Chấm ngay opens the punch page and closes; leaving it without punching reminds again", async () => {
    const { go, onOpen } = setup();
    fireEvent.click(await screen.findByRole("button", { name: "Chấm ngay" }));
    expect(onOpen).toHaveBeenCalledOnce();
    await gone();
    go("/teacher/timekeeping");
    await expectNoDialog();
    go("/teacher");
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it.each([
    ["Để sau", () => fireEvent.click(screen.getByRole("button", { name: "Để sau" }))],
    ["Escape", () => fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })],
    ["a click outside", () => {
      const backdrop = document.querySelector(".MuiDialog-container") as Element;
      fireEvent.mouseDown(backdrop);
      fireEvent.click(backdrop);
    }],
  ])("stays away for this app open after %s", async (_, dismiss) => {
    const { go } = setup();
    await screen.findByRole("dialog");
    dismiss();
    await gone();
    go("/teacher/schedule");
    await expectNoDialog();
  });

  it("dismissing the check-in reminder keeps the check-out one", async () => {
    const { client } = setup();
    fireEvent.click(await screen.findByRole("button", { name: "Để sau" }));
    await gone();
    api.today.mockResolvedValue(OUT);
    await act(() => client.refetchQueries());
    expect(await screen.findByRole("dialog", { name: "Bạn chưa chấm ra" })).toBeInTheDocument();
  });

  it("another account on the same machine is still reminded", async () => {
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Để sau" }));
    await gone();
    auth.accountId = `other-${seq}`;
    setup();
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("closes by itself once the server stops asking", async () => {
    const { client } = setup();
    await screen.findByRole("dialog");
    api.today.mockResolvedValue({ ...COMPANY_TODAY, reminder: null });
    await act(() => client.refetchQueries());
    await gone();
  });

  it.each([
    ["no reminder field", () => api.today.mockResolvedValue(COMPANY_TODAY), {}],
    ["a null reminder", () => api.today.mockResolvedValue({ ...COMPANY_TODAY, reminder: null }), {}],
    ["a failing API", () => api.today.mockRejectedValue(new Error("down")), {}],
    ["no permission", () => {}, { enabled: false }],
    ["the teacher punch page", () => {}, { pathname: "/teacher/timekeeping/punch" }],
    ["the AMS attendance page", () => {}, { pathname: "/ams/timekeeping" }],
    ["a running quiz", () => document.documentElement.setAttribute(QUIZ_ACTIVE_ATTRIBUTE, ""), {}],
  ])("stays closed with %s", async (_, arrange, props) => {
    arrange();
    setup(props);
    await expectNoDialog();
  });

  it("does not ask on a punch page, and asks again after leaving it", async () => {
    const { go } = setup({ pathname: "/teacher/timekeeping" });
    await expectNoDialog();
    expect(api.today).not.toHaveBeenCalled();
    go("/teacher");
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(api.today).toHaveBeenCalledOnce();
  });

  it("waits for full screen to end", async () => {
    Object.defineProperty(document, "fullscreenElement", { configurable: true, value: document.body });
    setup();
    await expectNoDialog();
    Object.defineProperty(document, "fullscreenElement", { configurable: true, value: null });
    act(() => { document.dispatchEvent(new Event("fullscreenchange")); });
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});

describe("the reminder at a school (#584)", () => {
  const SCHOOL = { schoolId: "s1", schoolName: "Cơ sở A", periodStart: "2027-01-06T14:00:00+07:00", periodEnd: "2027-01-06T15:30:00+07:00", reminder: "IN" as const };

  it("comes before the daily one, says it is at the school and opens that block", async () => {
    api.today.mockResolvedValue({ ...IN, schoolPunches: [SCHOOL] });
    const { onOpen } = setup();
    expect(await screen.findByRole("dialog", { name: "Bạn chưa chấm vào tại trường" })).toBeInTheDocument();
    expect(screen.getByText("Cơ sở A · tiết 14:00–15:30")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Chấm ngay" }));
    expect(onOpen).toHaveBeenCalledWith("#tai-truong-s1");
  });

  it("is put off per school, then the daily one shows", async () => {
    api.today.mockResolvedValue({ ...IN, schoolPunches: [{ ...SCHOOL, reminder: "OUT" }, { ...SCHOOL, schoolId: "s2", schoolName: "Cơ sở B" }] });
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Để sau" }));
    expect(screen.getByRole("dialog", { name: "Bạn chưa chấm vào tại trường" })).toBeInTheDocument();
    expect(screen.getByText("Cơ sở B · tiết 14:00–15:30")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Để sau" }));
    await waitFor(() => expect(screen.getByRole("dialog", { name: TITLE_IN })).toBeInTheDocument());
  });

  it("is never derived: an open punch without the server's reminder shows nothing", async () => {
    api.today.mockResolvedValue({ ...COMPANY_TODAY, schoolPunches: [{ ...SCHOOL, reminder: undefined, nextDirection: "OUT" }] });
    setup();
    await expectNoDialog();
  });

  it("opens the daily screen without a hash for the daily reminder", async () => {
    api.today.mockResolvedValue({ ...IN, schoolPunches: [] });
    const { onOpen } = setup();
    fireEvent.click(await screen.findByRole("button", { name: "Chấm ngay" }));
    expect(onOpen).toHaveBeenCalledWith("");
  });
});
