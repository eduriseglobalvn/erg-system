import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsActivityLog, amsRoleUsers, amsSheetLinks } from "@/test/fixtures/ams-fixtures";

const api = vi.hoisted(() => ({ listSheetLinks: vi.fn(), listRoleUsers: vi.fn(), listActivityLog: vi.fn() }));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));

import { ActivityLogView } from "./activity-log-view";
import { RolesView } from "./roles-view";
import { SheetsView } from "./sheets-view";

beforeEach(() => {
  vi.clearAllMocks();
  api.listSheetLinks.mockResolvedValue(amsSheetLinks);
  api.listRoleUsers.mockResolvedValue(amsRoleUsers);
  api.listActivityLog.mockResolvedValue({ items: amsActivityLog, total: amsActivityLog.length });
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
    expect(screen.getByText("In tem QR, ghép tem")).toBeTruthy();
  });

  it("shows the empty state without users", async () => {
    api.listRoleUsers.mockResolvedValue([]);
    renderWithQuery(<RolesView />);
    expect(await screen.findByText("Chưa có người dùng nào")).toBeTruthy();
  });
});

describe("ActivityLogView", () => {
  it("lists entries and asks the server to filter by actor", async () => {
    renderWithQuery(<ActivityLogView />);
    expect(await screen.findByText(amsActivityLog[0].summary)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Người thực hiện"), { target: { value: "Hằng" } });
    await waitFor(() => expect(api.listActivityLog).toHaveBeenLastCalledWith(expect.objectContaining({ actor: "Hằng", page: 0 })));
  });
});
