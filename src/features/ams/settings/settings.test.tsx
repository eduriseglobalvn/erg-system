import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsRoleUsers, amsSheetLinks } from "@/test/fixtures/ams-fixtures";

const api = vi.hoisted(() => ({ listSheetLinks: vi.fn(), listRoleUsers: vi.fn() }));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));

import { RolesView } from "./roles-view";
import { SheetsView } from "./sheets-view";

beforeEach(() => {
  vi.clearAllMocks();
  api.listSheetLinks.mockResolvedValue(amsSheetLinks);
  api.listRoleUsers.mockResolvedValue(amsRoleUsers);
});

describe("SheetsView", () => {
  it("lists links with disabled write and export buttons", async () => {
    renderWithQuery(<SheetsView />);
    expect(await screen.findByText(amsSheetLinks[0].title)).toBeTruthy();
    expect((screen.getAllByRole("button", { name: "Ghi ngay" })[0] as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Sổ tài sản (.xlsx)" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("RolesView", () => {
  it("shows users and the permission matrix", async () => {
    renderWithQuery(<RolesView />);
    expect(await screen.findByText(amsRoleUsers[0].name)).toBeTruthy();
    expect(screen.getByText("Ma trận quyền")).toBeTruthy();
    expect(screen.getByText("In tem QR")).toBeTruthy();
  });

  it("shows the empty state without users", async () => {
    api.listRoleUsers.mockResolvedValue([]);
    renderWithQuery(<RolesView />);
    expect(await screen.findByText("Chưa có người dùng nào")).toBeTruthy();
  });
});
