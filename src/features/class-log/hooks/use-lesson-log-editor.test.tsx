import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ClassLogPeriod, ClassLogWeek } from "../api/class-log-api";

const h = vi.hoisted(() => ({ toast: { error: vi.fn(), warning: vi.fn() }, update: vi.fn() }));
vi.mock("sonner", () => ({ toast: h.toast }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getCurrentAccountId: () => "gv1" }));
vi.mock("../api/class-log-api", () => ({ updateLessonLogEntry: h.update }));

import { readEntryDrafts, replayEntryDrafts } from "./lesson-log-drafts";
import { useLessonLogEditor } from "./use-lesson-log-editor";

const KEY = ["class-log", "week"];
const PERIOD = { eventId: "e1", date: "2026-11-09", periodNo: 1, actualPeriod: 3, extraPeriods: [], comment: null, version: 1 } as unknown as ClassLogPeriod;
const WEEK = { days: [{ date: "2026-11-09", periods: [PERIOD] }] } as unknown as ClassLogWeek;

function mount() {
  const client = new QueryClient();
  client.setQueryData(KEY, WEEK);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useLessonLogEditor(KEY, WEEK), { wrapper });
}
const type = (view: ReturnType<typeof mount>, comment: string) => act(() => view.result.current.edit(PERIOD, { comment }));
const stored = () => Object.values(readEntryDrafts())[0];

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
  h.update.mockReset().mockImplementation((input: object) => Promise.resolve({ ...PERIOD, ...input, version: 2 }));
});

describe("useLessonLogEditor", () => {
  it("keeps what was typed when the network fails, across a reload, and sends it on the next visit", async () => {
    h.update.mockRejectedValue(new TypeError("Failed to fetch"));
    const view = mount();
    type(view, "Lớp ngoan");
    await waitFor(() => expect(h.toast.warning).toHaveBeenCalled(), { timeout: 3000 });
    expect(stored()).toMatchObject({ actualPeriod: 3, baseVersion: 1, comment: "Lớp ngoan" });
    view.unmount();

    h.update.mockImplementation((input: object) => Promise.resolve({ ...PERIOD, ...input, version: 2 }));
    mount();
    await waitFor(() => expect(readEntryDrafts()).toEqual({}));
    expect(h.update).toHaveBeenLastCalledWith(expect.objectContaining({ comment: "Lớp ngoan", expectedVersion: 1 }));
  });

  it("keeps the text of a stale save and lets the teacher send it over the newer version", async () => {
    h.update.mockRejectedValueOnce(Object.assign(new Error("STALE_VERSION"), { code: "STALE_VERSION", status: 409 }));
    type(mount(), "Bản của tôi");
    await waitFor(() => expect(h.toast.error).toHaveBeenCalled(), { timeout: 3000 });
    const options = h.toast.error.mock.calls[0]?.[1] as { action: { onClick: () => void }; description: string };
    expect(options.description).toContain("Bản của tôi");
    expect(stored()).toMatchObject({ comment: "Bản của tôi" });
    act(() => options.action.onClick());
    await waitFor(() => expect(readEntryDrafts()).toEqual({}));
  });

  it("gives the text back when the lesson can no longer be written", async () => {
    h.update.mockRejectedValueOnce(Object.assign(new Error("LOCKED"), { code: "LOCKED", status: 409 }));
    type(mount(), "Đã khoá");
    await waitFor(() => expect(h.toast.error).toHaveBeenCalled(), { timeout: 3000 });
    expect((h.toast.error.mock.calls[0]?.[1] as { description: string }).description).toContain("Đã khoá");
    expect(readEntryDrafts()).toEqual({});
  });

  it("is sent from any page, but never while an editor holds it", async () => {
    h.update.mockRejectedValue(new TypeError("Failed to fetch"));
    const view = mount();
    type(view, "Gửi sau");
    await waitFor(() => expect(h.toast.warning).toHaveBeenCalled(), { timeout: 3000 });
    h.update.mockClear().mockImplementation((input: object) => Promise.resolve({ ...PERIOD, ...input, version: 2 }));
    expect(await replayEntryDrafts()).toEqual({ refused: 0, sent: 0 });
    h.update.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    view.unmount(); // leaving flushes once more, and that fails too
    await waitFor(() => expect(h.update).toHaveBeenCalledTimes(1));
    expect(await replayEntryDrafts()).toEqual({ refused: 0, sent: 1 });
    expect(h.update).toHaveBeenLastCalledWith(expect.objectContaining({ comment: "Gửi sau", date: "2026-11-09", eventId: "e1", periodNo: 1 }));
  });
});
