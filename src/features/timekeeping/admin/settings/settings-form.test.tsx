import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client";

import type { SiteConfig } from "../../api/timekeeping-types";
import { SettingsForm } from "./settings-form";

const { saveSite } = vi.hoisted(() => ({ saveSite: vi.fn() }));
vi.mock("../../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: { saveSite } }));
vi.mock("./remote-work-panel", () => ({ RemoteWorkPanel: () => null }));
vi.mock("@tanstack/react-router", () => ({ useBlocker: () => ({ status: "idle" }), useNavigate: () => vi.fn() }));

const SITE = { id: "a", name: "Cổng", address: "Số 1", lat: 10.5, lng: 106.5, radiusM: 100, main: true, revision: "r1" } as SiteConfig;
const moved = { ...SITE, radiusM: 250, revision: "r2" };
const onReload = vi.fn(async () => [moved]);

function show(sites: SiteConfig[] = [SITE]) {
  const client = new QueryClient();
  const form = (list: SiteConfig[]) => <QueryClientProvider client={client}><SettingsForm onReload={onReload} onSelect={vi.fn()} schoolId="s" selectedId="a" sites={list} /></QueryClientProvider>;
  const view = render(form(sites));
  return (list: SiteConfig[]) => view.rerender(form(list));
}
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
const sent = (call: number) => saveSite.mock.calls[call][1];

beforeEach(() => { saveSite.mockReset().mockResolvedValue({ id: "a" }); onReload.mockClear(); });

it("sends back the revision the values were read at", async () => {
  show();
  type(/^Địa chỉ/, "Số 2");
  save();
  await waitFor(() => expect(sent(0)).toMatchObject({ address: "Số 2", revision: "r1" }));
});

it("sends the newest revision for an edit started after the data was read again", async () => {
  const reread = show();
  type(/^Địa chỉ/, "Số 2");
  save();
  await waitFor(() => expect(saveSite).toHaveBeenCalledTimes(1));
  reread([{ ...SITE, address: "Số 2", revision: "r2" }]);
  type(/^Địa chỉ/, "Số 3");
  save();
  await waitFor(() => expect(sent(1)).toMatchObject({ address: "Số 3", revision: "r2" }));
});

it("shows the school form's banner when the place moved elsewhere, keeps what was typed, and loads the new one on request", async () => {
  saveSite.mockRejectedValueOnce(new ApiClientError("moved", "CONFLICT", 409, "SCHOOL_LOCATION_CHANGED"));
  show();
  type(/^Địa chỉ/, "Số 2");
  save();
  expect(await screen.findByText(/vừa được đổi ở nơi khác/)).toBeInTheDocument();
  expect(screen.queryByText("moved")).toBeNull();
  expect((screen.getByLabelText(/^Địa chỉ/) as HTMLInputElement).value).toBe("Số 2");
  fireEvent.click(screen.getByRole("button", { name: "Tải dữ liệu mới" }));
  await waitFor(() => expect((screen.getByLabelText("Bán kính (m)") as HTMLInputElement).value).toBe("250"));
  expect((screen.getByLabelText(/^Địa chỉ/) as HTMLInputElement).value).toBe("Số 1");
  expect(screen.queryByText(/ở nơi khác/)).toBeNull();
});
