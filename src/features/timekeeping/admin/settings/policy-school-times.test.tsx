import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import type { CompanySettings } from "../../api/timekeeping-types";
import { PolicyPanel } from "./policy-panel";

const h = vi.hoisted(() => ({ api: { companySettings: vi.fn(), saveCompanySettings: vi.fn() } }));
vi.mock("../../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.api }));
vi.mock("@tanstack/react-router", () => ({ useBlocker: () => ({ status: "idle" }) }));

const OLD = {
  lateToleranceMin: 5, lateBlockMin: 15, explanationsPerMonth: 3, explanationWindowDays: 3, annualLeaveDays: 12, seniorityStepYears: 5,
  lockDayOfMonth: 1, inOpensBeforeMin: 120, outClosesAtMin: 1440, inRemindAfterStartMin: 30, outRemindAfterEndMin: 90,
  updatedAt: "2026-12-31T07:00:00+07:00",
};
const SETTINGS: CompanySettings = { policy: { ...OLD, schoolInOpensBeforeMin: 60, schoolInRemindBeforeMin: 30, schoolOutClosesAfterMin: 60 }, shifts: [] };

const OPEN = "Mở chấm vào trước tiết đầu";
const REMIND = "Nhắc chấm vào trước tiết đầu";
const CLOSE = "Đóng chấm ra sau tiết cuối";
const TOO_EARLY = "Nhắc chấm vào không được sớm hơn giờ mở chấm vào";

const open = (settings = SETTINGS) => {
  h.api.companySettings.mockResolvedValue(settings);
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>
      <PolicyPanel settings={settings} />
    </QueryClientProvider>,
  );
};
const field = (label: string) => screen.getByLabelText(label);
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const save = () => screen.getByRole("button", { name: "Lưu thay đổi" });
const example = () => screen.getByText(/^Tiết 14:00–15:30:/);

beforeEach(() => {
  vi.clearAllMocks();
  h.api.saveCompanySettings.mockResolvedValue(SETTINGS);
});

describe("the three times of the punch at school", () => {
  it("loads them in their own group, with a live example", () => {
    open();
    expect(screen.getByRole("heading", { name: "Chấm tại trường" })).toBeInTheDocument();
    expect(field(OPEN)).toHaveValue(60);
    expect(field(REMIND)).toHaveValue(30);
    expect(field(CLOSE)).toHaveValue(60);
    expect(example()).toHaveTextContent("Tiết 14:00–15:30: chấm vào từ 13:00, nhắc lúc 13:30, chấm ra tới 16:30");
  });

  it("follows what is typed and saves it", async () => {
    open();
    type(OPEN, "90");
    type(REMIND, "0");
    type(CLOSE, "240");
    expect(example()).toHaveTextContent("chấm vào từ 12:30, nhắc lúc 14:00, chấm ra tới 19:30");
    fireEvent.click(save());
    await waitFor(() => expect(h.api.saveCompanySettings).toHaveBeenCalled());
    expect(h.api.saveCompanySettings.mock.calls[0][0]).toMatchObject({ schoolInOpensBeforeMin: 90, schoolInRemindBeforeMin: 0, schoolOutClosesAfterMin: 240 });
  });

  it.each([
    [OPEN, "4", `${OPEN} phải từ 5 đến 240`],
    [OPEN, "241", `${OPEN} phải từ 5 đến 240`],
    [CLOSE, "4", `${CLOSE} phải từ 5 đến 240`],
    [CLOSE, "241", `${CLOSE} phải từ 5 đến 240`],
    [REMIND, "-1", `${REMIND} phải từ 0 đến 240`],
    [OPEN, "", `${OPEN} phải từ 5 đến 240`],
    [REMIND, "", `${REMIND} phải từ 0 đến 240`],
    [CLOSE, "", `${CLOSE} phải từ 5 đến 240`],
    [REMIND, "61", TOO_EARLY],
    [OPEN, "10.5", `${OPEN} phải từ 5 đến 240`],
  ])("refuses %s = «%s»", (label, value, message) => {
    open();
    type(label, value);
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(field(label)).toHaveAttribute("aria-invalid", "true");
    expect(save()).toBeDisabled();
    expect(screen.queryByText(/^Tiết 14:00–15:30:/)).not.toBeInTheDocument();
  });

  it.each([[OPEN, "5"], [OPEN, "240"], [CLOSE, "5"], [CLOSE, "240"], [REMIND, "60"], [REMIND, "0"]])("accepts %s = %s", (label, value) => {
    open();
    if (label === OPEN && value === "5") type(REMIND, "5");
    type(label, value);
    expect(field(label)).toHaveAttribute("aria-invalid", "false");
    expect(save()).toBeEnabled();
  });

  it("flags the reminder once the opening is lowered under it", () => {
    open();
    type(OPEN, "20");
    expect(screen.getByText(TOO_EARLY)).toBeInTheDocument();
    expect(field(REMIND)).toHaveAttribute("aria-invalid", "true");
    expect(save()).toBeDisabled();
  });

  it("keeps the example when only another field is refused", () => {
    open();
    type("Dung sai đi muộn", "61");
    expect(save()).toBeDisabled();
    expect(example()).toBeInTheDocument();
  });

  it("keeps what was typed when saving fails", async () => {
    h.api.saveCompanySettings.mockRejectedValue(new ApiClientError("Không lưu được", "X", 500));
    open();
    type(OPEN, "90");
    fireEvent.click(save());
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(field(OPEN)).toHaveValue(90);
    expect(save()).toBeEnabled();
  });

  it("has no group, and sends none of them, with an older server", async () => {
    h.api.saveCompanySettings.mockResolvedValue({ policy: OLD });
    open({ policy: OLD, shifts: [] });
    expect(screen.queryByRole("heading", { name: "Chấm tại trường" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(OPEN)).not.toBeInTheDocument();
    type("Dung sai đi muộn", "6");
    fireEvent.click(save());
    await waitFor(() => expect(h.api.saveCompanySettings).toHaveBeenCalled());
    expect(Object.keys(h.api.saveCompanySettings.mock.calls[0][0]).filter((key) => key.startsWith("school"))).toEqual([]);
  });
});
