import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsSchools } from "@/test/fixtures/ams-fixtures";

const api = vi.hoisted(() => ({ getSchool: vi.fn() }));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
const access = vi.hoisted(() => ({ open: true, money: true }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => ({ ...amsAccessStub({ money: access.money }), canOpen: () => access.open }) };
});

import { SchoolAssetsCard } from "./school-assets-card";

const school = amsSchools[0];

beforeEach(() => {
  vi.clearAllMocks();
  access.open = true;
  access.money = true;
  api.getSchool.mockResolvedValue(school);
});

describe("SchoolAssetsCard", () => {
  it("shows the school's machines and what was invested", async () => {
    renderWithQuery(<SchoolAssetsCard schoolId={school.id} />);
    expect(await screen.findByText("Thiết bị tại trường")).toBeTruthy();
    expect(screen.getByText("Đã đầu tư")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mở trong cổng Thiết bị" })).toBeTruthy();
  });

  it("leaves money out without the right to see it", async () => {
    access.money = false;
    api.getSchool.mockResolvedValue({ ...school, cost: null, bookValue: null });
    renderWithQuery(<SchoolAssetsCard schoolId={school.id} />);
    await screen.findByText("Thiết bị tại trường");
    expect(screen.queryByText("Đã đầu tư")).toBeNull();
  });

  it("is absent, and asks the server nothing, for an account outside the asset portal", () => {
    access.open = false;
    renderWithQuery(<SchoolAssetsCard schoolId={school.id} />);
    expect(screen.queryByText("Thiết bị tại trường")).toBeNull();
    expect(api.getSchool).not.toHaveBeenCalled();
  });
});
