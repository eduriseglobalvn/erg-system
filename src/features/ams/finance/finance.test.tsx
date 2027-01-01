import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsDepreciationRows, amsDepreciationSummary } from "@/test/fixtures/ams-fixtures";

const api = vi.hoisted(() => ({ depreciation: vi.fn(), closeDepreciation: vi.fn() }));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
const access = vi.hoisted(() => ({ money: true }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub(access) };
});

import { DepreciationView } from "./depreciation-view";

const result = (closed: boolean) => ({ summary: { ...amsDepreciationSummary("2026-11"), closed }, rows: amsDepreciationRows() });

beforeEach(() => {
  vi.clearAllMocks();
  access.money = true;
  api.depreciation.mockResolvedValue(result(false));
  api.closeDepreciation.mockResolvedValue(undefined);
});

describe("DepreciationView", () => {
  it("closes the month after confirming", async () => {
    renderWithQuery(<DepreciationView />);
    const btn = await screen.findByRole("button", { name: /^Chốt sổ tháng/ });
    await waitFor(() => expect((btn as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(btn);
    fireEvent.click(await screen.findByRole("button", { name: "Chốt sổ" }));
    await waitFor(() => expect(api.closeDepreciation).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}$/)));
  });

  it("shows Đã chốt and disables closing for a closed period", async () => {
    api.depreciation.mockResolvedValue(result(true));
    renderWithQuery(<DepreciationView />);
    expect(await screen.findByText("Đã chốt")).toBeTruthy();
    expect((screen.getByRole("button", { name: /^Chốt sổ tháng/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows a reader the figures without the button that closes the month", async () => {
    access.money = false;
    renderWithQuery(<DepreciationView />);
    expect(await screen.findByText("Giá trị còn lại")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Chốt sổ tháng/ })).toBeNull();
  });

  it("shows the error state and retries", async () => {
    api.depreciation.mockRejectedValueOnce(new Error("boom"));
    renderWithQuery(<DepreciationView />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Giá trị còn lại")).toBeTruthy();
  });
});
