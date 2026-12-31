import { Component, type ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { softChunks } from "@/domain/seasonal/new-year-season";
import AdminPage from "./admin-page";

const h = vi.hoisted(() => ({ softWhileLoading: -1 }));
// The popup's chunk does not arrive (offline, or a deploy removed it).
vi.mock("@/features/lcms/admin-punch-reminder", async () => {
  const { softChunks } = await import("@/domain/seasonal/new-year-season");
  h.softWhileLoading = softChunks.loading;
  throw new Error("Failed to fetch dynamically imported module");
});
vi.mock("@/features/lcms", () => ({ AdminErgPortalShell: () => <p>Trang quản trị</p>, AdminPortalShell: () => null }));
vi.mock("@/features/elearning/chat/components/support-popup", () => ({ SupportPopup: () => null }));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p>Lỗi trang</p> : this.props.children;
  }
}

it("keeps the admin page, and does not reload it, when the punch popup fails to load", async () => {
  render(<Boundary><AdminPage /></Boundary>);
  await waitFor(() => expect(h.softWhileLoading).toBeGreaterThanOrEqual(0));
  await new Promise((done) => setTimeout(done, 300));
  expect(screen.queryByText("Lỗi trang")).toBeNull();
  expect(screen.getByText("Trang quản trị")).toBeTruthy();
  expect(h.softWhileLoading).toBe(1);
  expect(softChunks.loading).toBe(0);
});
