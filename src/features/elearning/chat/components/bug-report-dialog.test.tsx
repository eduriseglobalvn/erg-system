import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSupport, type ChatConversation } from "../api/chat-api";
import { uploadChatImage } from "../api/chat-media";
import { BugReportDialog } from "./bug-report-dialog";
import { IosPushBanner } from "./ios-push-banner";

vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), createSupport: vi.fn() }));
vi.mock("../api/chat-media", () => ({ uploadChatImage: vi.fn() }));

const BANNER = "Máy này chưa nhận được thông báo đẩy. Mở ERG thường xuyên để xem tin mới.";
const onOpened = vi.fn();
const onClose = vi.fn();

function renderDialog(mobile = false) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <BugReportDialog mobile={mobile} onClose={onClose} onOpened={onOpened} open portal="elearning" />
    </QueryClientProvider>,
  );
  return invalidate;
}

const body = () => screen.getByRole("textbox", { name: "Nội dung" });
const send = () => screen.getByRole("button", { name: /^Gửi/ });
const png = (name: string) => new File(["x"], name, { type: "image/png" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createSupport).mockResolvedValue({ id: "s1" } as ChatConversation);
  vi.mocked(uploadChatImage).mockImplementation(async (_portal, file) => `id-${file.name}`);
  window.history.replaceState(null, "", "/student?tab=messages");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("bug report", () => {
  it.each([false, true])("bugReportRequiresDescription (mobile: %s)", (mobile) => {
    renderDialog(mobile);
    expect(screen.getByRole("dialog", { name: "Báo lỗi cho IT" })).toBeInTheDocument();
    expect(send()).toBeDisabled();
    fireEvent.change(body(), { target: { value: "   " } });
    expect(send()).toBeDisabled();
    fireEvent.change(body(), { target: { value: "a".repeat(4001) } });
    expect(send()).toBeDisabled();
    fireEvent.change(body(), { target: { value: "Không nộp được bài" } });
    expect(send()).toBeEnabled();
  });

  it("bugReportBlocksFourthImage", () => {
    renderDialog();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(input, { target: { files: [png("1"), png("2"), png("3"), png("4")] } });
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText("4")).not.toBeInTheDocument();
    expect(screen.getByText("3/3 ảnh · tối đa 5 MB/ảnh")).toBeInTheDocument();
    expect(input).toBeDisabled();
  });

  it("bugReportSendsContext", async () => {
    vi.stubGlobal("innerWidth", 375);
    vi.stubGlobal("innerHeight", 667);
    const invalidate = renderDialog();
    expect(screen.getByText("Thông tin máy sẽ gửi kèm")).toBeInTheDocument();
    expect(screen.getByText("Màn hình: 375x667")).toBeInTheDocument();
    fireEvent.change(body(), { target: { value: "  Không nộp được bài  " } });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [png("a")] } });
    fireEvent.click(send());
    await waitFor(() => expect(onOpened).toHaveBeenCalledWith("s1"));
    expect(createSupport).toHaveBeenCalledWith("elearning", {
      body: "Không nộp được bài",
      attachmentIds: ["id-a"],
      context: { userAgent: navigator.userAgent, screen: "375x667", appVersion: import.meta.env.VITE_APP_VERSION ?? "", path: "/student" },
      idempotencyKey: expect.any(String),
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["chat", "conversations"] });
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps the draft and the idempotency key when a send fails", async () => {
    vi.mocked(createSupport).mockRejectedValueOnce(new Error("offline"));
    renderDialog();
    fireEvent.change(body(), { target: { value: "Lỗi" } });
    fireEvent.click(send());
    expect(await screen.findByText(/Chưa gửi được/)).toBeInTheDocument();
    fireEvent.click(send());
    await waitFor(() => expect(createSupport).toHaveBeenCalledTimes(2));
    const [first, second] = vi.mocked(createSupport).mock.calls.map(([, input]) => input.idempotencyKey);
    expect(second).toBe(first);
  });
});

describe("iOS push banner", () => {
  const onIphone = () => vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X)");

  it("shows on an iPhone without PushManager", () => {
    onIphone();
    render(<IosPushBanner />);
    expect(screen.getByText(BANNER)).toBeInTheDocument();
  });

  it("iosBannerHiddenWhenPushManagerExists", () => {
    onIphone();
    vi.stubGlobal("PushManager", function PushManager() {});
    render(<IosPushBanner />);
    expect(screen.queryByText(BANNER)).not.toBeInTheDocument();
  });
});
