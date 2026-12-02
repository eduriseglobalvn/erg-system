import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { amsAssetEvents, amsAssets, amsCategories, amsContracts, amsLots, amsSchools } from "@/test/fixtures/ams-fixtures";
import { renderWithQuery } from "./test-utils";

const mocks = vi.hoisted(() => ({
  access: { role: "admin", canSeeCost: true, canManage: true, canDelete: true, canAdmin: true },
  search: {} as Record<string, unknown>,
  navigate: vi.fn(),
  api: {} as Record<string, ReturnType<typeof vi.fn>>,
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="#x">{children}</a>,
  useNavigate: () => mocks.navigate,
  useSearch: () => mocks.search,
  useParams: () => ({}),
}));
vi.mock("@/features/ams/hooks/use-ams-access", () => ({ useAmsAccess: () => mocks.access }));
vi.mock("@/features/ams/api/ams-api", () => ({
  amsApi: new Proxy({}, { get: (_t, name: string) => (mocks.api[name] ??= vi.fn()) }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import { AssetBulkEditView } from "./asset-bulk-edit-view";
import { AssetDetailView } from "./asset-detail-view";
import { AssetListView } from "./asset-list-view";
import { CatalogView } from "./catalog-view";
import { PurchaseLotView } from "./purchase-lot-view";

const page = (items = amsAssets.slice(0, 3)) => ({ items, total: items.length, page: 0, size: 25 });

beforeEach(() => {
  mocks.access = { role: "admin", canSeeCost: true, canManage: true, canDelete: true, canAdmin: true };
  mocks.search = {};
  mocks.navigate.mockReset();
  for (const k of Object.keys(mocks.api)) mocks.api[k].mockReset();
  Object.assign(mocks.api, {
    listAssets: vi.fn().mockResolvedValue(page()),
    listCategories: vi.fn().mockResolvedValue(amsCategories),
    listSchools: vi.fn().mockResolvedValue(amsSchools),
    listContracts: vi.fn().mockResolvedValue(amsContracts),
    listLots: vi.fn().mockResolvedValue(amsLots),
    getAsset: vi.fn().mockResolvedValue(amsAssets[0]),
    assetEvents: vi.fn().mockResolvedValue(amsAssetEvents),
    listIncidents: vi.fn().mockResolvedValue([]),
    bulkUpdateAssets: vi.fn().mockResolvedValue(undefined),
  });
});

describe("AssetListView", () => {
  it("shows the first asset code and cost column for finance roles", async () => {
    renderWithQuery(<AssetListView />);
    expect(await screen.findByText(amsAssets[0].code)).toBeTruthy();
    expect(screen.getByText("Nguyên giá")).toBeTruthy();
  });

  it("shows ErgEmptyState for an empty list", async () => {
    mocks.api.listAssets.mockResolvedValue(page([]));
    renderWithQuery(<AssetListView />);
    expect(await screen.findByText("Chưa có tài sản phù hợp")).toBeTruthy();
  });

  it("shows an error with retry when the API fails", async () => {
    mocks.api.listAssets.mockRejectedValue(new Error("boom"));
    renderWithQuery(<AssetListView />);
    expect(await screen.findByText("Có lỗi xảy ra")).toBeTruthy();
    fireEvent.click(screen.getByText("Thử lại"));
    await waitFor(() => expect(mocks.api.listAssets.mock.calls.length).toBeGreaterThan(1));
  });

  it("hides the Nguyên giá column and cost totals when canSeeCost is false", async () => {
    mocks.access = { role: "it_staff", canSeeCost: false, canManage: false, canDelete: false, canAdmin: false };
    renderWithQuery(<AssetListView />);
    await screen.findByText(amsAssets[0].code);
    expect(screen.queryByText(/Nguyên giá/)).toBeNull();
    expect(screen.queryByText("Còn lại")).toBeNull();
  });

  it("sends selected ids to bulk edit", async () => {
    renderWithQuery(<AssetListView />);
    fireEvent.click(await screen.findByLabelText(`Chọn ${amsAssets[0].code}`));
    fireEvent.click(screen.getByText("Sửa hàng loạt"));
    expect(mocks.navigate).toHaveBeenCalledWith(expect.objectContaining({ to: "/ams/assets/bulk-edit", search: { ids: amsAssets[0].id } }));
  });
});

describe("AssetDetailView", () => {
  it("shows the model and the depreciation tab for finance roles", async () => {
    renderWithQuery(<AssetDetailView assetId={amsAssets[0].id} />);
    expect(await screen.findByText(amsAssets[0].model, { selector: "h1, h2, h3, h4, h5, h6" })).toBeTruthy();
    expect(screen.getByText("Khấu hao")).toBeTruthy();
  });

  it("hides the depreciation tab without cost access", async () => {
    mocks.access = { role: "it_staff", canSeeCost: false, canManage: false, canDelete: false, canAdmin: false };
    renderWithQuery(<AssetDetailView assetId={amsAssets[0].id} />);
    await screen.findByText("Tổng quan");
    expect(screen.queryByText("Khấu hao")).toBeNull();
  });
});

describe("AssetBulkEditView", () => {
  it("never offers school, room or seat and applies only changeable ids", async () => {
    mocks.search = { ids: `${amsAssets[0].id},${amsAssets[1].id}` };
    mocks.api.listAssets.mockResolvedValue(page(amsAssets.slice(0, 2).map((a) => ({ ...a, status: "deployed" as const, ownership: "unassigned" as const }))));
    renderWithQuery(<AssetBulkEditView />);
    expect(await screen.findByText("Sửa 2 tài sản cùng lúc")).toBeTruthy();
    expect(await screen.findByText(/Trường, phòng, vị trí không sửa ở đây/)).toBeTruthy();
    expect(screen.queryByLabelText(/Đổi (trường|phòng|vị trí)/i)).toBeNull();
    fireEvent.click(screen.getByLabelText("Đổi Thêm ghi chú"));
    fireEvent.change(screen.getByLabelText("Ghi chú mới"), { target: { value: "đợt 1" } });
    fireEvent.click(await screen.findByText("Áp dụng cho 2 tài sản"));
    await waitFor(() => expect(mocks.api.bulkUpdateAssets).toHaveBeenCalledWith({ assetIds: [amsAssets[0].id, amsAssets[1].id], changes: { note: "đợt 1" } }));
  });

  it("shows an empty state without ids", async () => {
    renderWithQuery(<AssetBulkEditView />);
    expect(await screen.findByText("Chưa chọn tài sản nào")).toBeTruthy();
  });
});

describe("PurchaseLotView and CatalogView", () => {
  it("renders the lot form and blocks an incomplete submit", async () => {
    renderWithQuery(<PurchaseLotView />);
    expect(await screen.findByText("Nhập lô mua")).toBeTruthy();
    fireEvent.click(screen.getByText("Nhập kho 0 tài sản"));
    expect((await screen.findAllByText("Bắt buộc")).length).toBeGreaterThan(0);
  });

  it("lists categories", async () => {
    renderWithQuery(<CatalogView />);
    expect(await screen.findByText(amsCategories[0].name)).toBeTruthy();
  });
});
