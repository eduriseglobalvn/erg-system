import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { codeFromHash, CopyCodePage } from "@/platform/auth/components/copy-code-page";

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("codeFromHash", () => {
  it("reads the code after the hash", () => {
    expect(codeFromHash("#482913")).toBe("482913");
    expect(codeFromHash("#Tmp-Aa1%21")).toBe("Tmp-Aa1!");
  });

  it("rejects an empty, too short, too long, spaced or broken fragment", () => {
    expect(codeFromHash("")).toBeNull();
    expect(codeFromHash("#123")).toBeNull();
    expect(codeFromHash(`#${"1".repeat(65)}`)).toBeNull();
    expect(codeFromHash("#12 34 56")).toBeNull();
    expect(codeFromHash("#%E0%A4%A")).toBeNull();
    expect(codeFromHash("#mã-xác-minh")).toBeNull();
  });
});

describe("CopyCodePage", () => {
  it("shows the code, copies it on a tap and takes it out of the address bar", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);
    window.history.replaceState(null, "", "/copy-code#482913");

    render(<CopyCodePage />);

    expect(screen.getByLabelText("Mã xác minh")).toHaveTextContent("482913");
    expect(window.location.hash).toBe("");
    fireEvent.click(await screen.findByRole("button", { name: /sao chép/i }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Đã sao chép" })).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith("482913");
  });

  it("picks up a new code when only the fragment changes", async () => {
    stubClipboard(() => Promise.resolve());
    window.history.replaceState(null, "", "/copy-code#482913");
    render(<CopyCodePage />);

    window.history.replaceState(null, "", "/copy-code#771204");
    fireEvent(window, new HashChangeEvent("hashchange"));

    await waitFor(() => expect(screen.getByLabelText("Mã xác minh")).toHaveTextContent("771204"));
    expect(window.location.hash).toBe("");
  });

  it("stays quiet when the automatic copy is refused and explains a refused tap", async () => {
    stubClipboard(() => Promise.reject(new Error("NotAllowedError")));
    window.history.replaceState(null, "", "/copy-code#482913");

    render(<CopyCodePage />);

    expect(screen.queryByText(/không cho sao chép/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sao chép mã" }));
    expect(await screen.findByText(/không cho sao chép/i)).toBeInTheDocument();
  });

  it("renders markup in the fragment as text and a bad fragment as a warning", () => {
    stubClipboard(() => Promise.resolve());
    window.history.replaceState(null, "", "/copy-code#<img/src=x>");
    const { unmount } = render(<CopyCodePage />);
    expect(screen.getByLabelText("Mã xác minh")).toHaveTextContent("<img/src=x>");
    expect(document.querySelector("img[src='x']")).toBeNull();
    unmount();

    window.history.replaceState(null, "", "/copy-code");
    render(<CopyCodePage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Liên kết không chứa mã hợp lệ");
  });
});
