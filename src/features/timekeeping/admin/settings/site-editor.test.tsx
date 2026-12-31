import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import type { SiteConfig } from "../../api/timekeeping-types";
import { BLANK_SITE, siteToForm, type SiteForm } from "./settings-model";
import { SettingsForm } from "./settings-form";
import { SiteEditor } from "./site-editor";

const canAccess = vi.hoisted(() => vi.fn(() => true));
const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("@/features/lcms/admin-shell-context", async () => ({ AdminShellContext: (await import("react")).createContext({ canAccess }) }));
vi.mock("@tanstack/react-router", () => ({ useBlocker: () => ({ status: "idle", proceed: undefined, reset: undefined }), useNavigate: () => navigate }));
vi.mock("@/lib/graphql-client", () => ({ getDefaultTenantId: () => "t1" }));
vi.mock("@/features/employee-management/hooks/use-employee-management", () => ({ useEmployees: () => ({ data: { users: [] }, isPending: false, isError: false }) }));
vi.mock("../../api/timekeeping-config-query", () => {
  const mutation = () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, isError: false, error: null, reset: vi.fn() });
  return {
    useRemoteRules: () => ({ data: [], isPending: false, isError: false, refetch: vi.fn() }),
    useDeleteRemoteRule: mutation,
    useDeleteSite: mutation,
    useSaveSite: mutation,
    useSaveRemoteRule: mutation,
  };
});

const SITE: SiteConfig = { id: "s1", schoolId: "sc1", name: "Cơ sở Cầu Giấy", address: "1 Duy Tân", lat: 21.03, lng: 105.78, radiusM: 150, active: true };

function Harness({ initial = siteToForm(SITE) }: { initial?: SiteForm }) {
  const [value, setValue] = useState(initial);
  return <SiteEditor onChange={(patch) => setValue({ ...value, ...patch })} showErrors value={value} />;
}

const renderForm = () =>
  render(<SettingsForm onReload={vi.fn()} onSelect={vi.fn()} schoolId="sc1" selectedId="s1" sites={[SITE]} />);
const saveButton = () => screen.getByRole("button", { name: "Lưu thay đổi" });

describe("SiteEditor", () => {
  it("rejects a radius outside 50-500 m and a latitude outside -90..90", () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Bán kính (m)"), { target: { value: "40" } });
    expect(screen.getByText("Bán kính từ 50 đến 500 m")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Vĩ độ/), { target: { value: "95" } });
    expect(screen.getByText("Vĩ độ từ -90 đến 90")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Kinh độ/), { target: { value: "181" } });
    expect(screen.getByText("Kinh độ từ -180 đến 180")).toBeInTheDocument();
  });

  it("opens Google Maps in a new tab without leaking the opener", () => {
    render(<Harness />);
    const link = screen.getByRole("link", { name: "Mở trên Google Maps" });
    expect(link).toHaveAttribute("href", "https://www.google.com/maps?q=21.03,105.78");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("still offers Maps for a new site without coordinates", () => {
    render(<Harness initial={BLANK_SITE} />);
    expect(screen.getByRole("link", { name: "Mở trên Google Maps" })).toHaveAttribute("href", "https://www.google.com/maps");
  });

  it("requires the address of a saved site too", () => {
    render(<Harness initial={{ ...siteToForm(SITE), address: " " }} />);
    expect(screen.getByText("Nhập địa chỉ")).toBeInTheDocument();
  });
});

describe("SettingsForm (per school)", () => {
  it("keeps Lưu thay đổi disabled until something changes", () => {
    renderForm();
    expect(saveButton()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Huỷ" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/^Tên địa điểm/), { target: { value: "Cơ sở mới" } });
    expect(saveButton()).toBeEnabled();
  });

  it("restores the loaded values on Huỷ", () => {
    renderForm();
    const name = screen.getByLabelText(/^Tên địa điểm/);
    fireEvent.change(name, { target: { value: "Cơ sở mới" } });
    fireEvent.change(screen.getByLabelText("Bán kính (m)"), { target: { value: "300" } });
    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    expect(screen.getByLabelText(/^Tên địa điểm/)).toHaveValue("Cơ sở Cầu Giấy");
    expect(screen.getByLabelText("Bán kính (m)")).toHaveValue("150");
    expect(saveButton()).toBeDisabled();
  });

  it("blocks saving an invalid radius", () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("Bán kính (m)"), { target: { value: "40" } });
    expect(screen.getByText("Bán kính từ 50 đến 500 m")).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("shows neither QR nor overtime anywhere in the first tab", () => {
    const { container } = renderForm();
    expect(container.textContent).not.toMatch(/\bQR\b|Làm thêm|\bOT\b/);
  });
});

describe("the main location", () => {
  const MAIN: SiteConfig = { ...SITE, main: true };
  const show = (sites: SiteConfig[]) => render(<SettingsForm onReload={vi.fn()} onSelect={vi.fn()} schoolId="sc1" selectedId="s1" sites={sites} />);
  const askDelete = () => fireEvent.click(screen.getByRole("button", { name: "Xoá địa điểm" }));

  it("is labelled and links to the school", () => {
    show([MAIN, { ...SITE, id: "s2", name: "Cơ sở 2" }]);
    expect(screen.getAllByText("Địa điểm chính")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Mở trang trường" })).toHaveAttribute("href", "/admin/schools/detail?schoolId=sc1&step=0");
    // Through the router, so the app is not loaded again.
    expect(fireEvent.click(screen.getByRole("link", { name: "Mở trang trường" }))).toBe(false);
    expect(navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=sc1&step=0" });
  });

  it("offers no link to someone who may not open the school", () => {
    canAccess.mockReturnValueOnce(false);
    show([MAIN]);
    expect(screen.queryByRole("link", { name: "Mở trang trường" })).not.toBeInTheDocument();
  });

  it("says another one takes over when it is deleted", () => {
    show([MAIN, { ...SITE, id: "s2", name: "Cơ sở 2" }]);
    askDelete();
    expect(screen.getByText(/Địa điểm khác sẽ thành địa điểm chính\./)).toBeInTheDocument();
  });

  it("says the school is left without a location when it was the only one", () => {
    show([MAIN]);
    askDelete();
    expect(screen.getByText(/Trường sẽ hiện «Chưa có vị trí»\./)).toBeInTheDocument();
  });
});
