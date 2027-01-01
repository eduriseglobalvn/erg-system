import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsInvestment } from "@/test/fixtures/ams-fixtures";

const api = vi.hoisted(() => ({ investment: vi.fn() }));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

import { InvestmentView, paybackLabel } from "./investment-view";

beforeEach(() => {
  vi.clearAllMocks();
  api.investment.mockResolvedValue(amsInvestment);
});

describe("paybackLabel", () => {
  it("writes months as years and months", () => {
    expect(paybackLabel(null)).toBe("—");
    expect(paybackLabel(7)).toBe("7 tháng");
    expect(paybackLabel(24)).toBe("2 năm");
    expect(paybackLabel(38)).toBe("3 năm 2 tháng");
  });
});

describe("InvestmentView", () => {
  it("lists every school, the stock row and the total", async () => {
    const data = amsInvestment;
    renderWithQuery(<InvestmentView />);
    expect(await screen.findByText("Theo trường")).toBeTruthy();
    for (const school of data.schools) expect(screen.getAllByText(school.schoolName).length).toBeGreaterThan(0);
    expect(screen.getByText("Trong kho")).toBeTruthy();
    expect(screen.getByText("Tổng")).toBeTruthy();
  });

  it("warns when some machines have no purchase price", async () => {
    const data = amsInvestment;
    api.investment.mockResolvedValue({ ...data, total: { ...data.total, uncostedCount: 4 } });
    renderWithQuery(<InvestmentView />);
    expect(await screen.findByText(/Còn 4 thiết bị chưa nhập giá mua/)).toBeTruthy();
  });
});
