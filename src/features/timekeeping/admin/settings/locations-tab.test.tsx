import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { LocationsTab } from "./locations-tab";

vi.mock("../../api/timekeeping-config-query", () => ({ useDeleteSite: () => ({}) }));
vi.mock("./remote-work-panel", () => ({ RemoteWorkPanel: () => null }));

const blank = { name: "Cổng", address: "", lat: "", lng: "", radiusM: "100" };
const sites = ["a", "b"].map((id) => ({ id, name: id, address: "", lat: 10, lng: 106, radiusM: 100 }));
const tab = (selectedId: string) => <LocationsTab onDeleted={vi.fn()} onSelect={vi.fn()} onSiteChange={vi.fn()} schoolId="s" selectedId={selectedId} site={blank} siteDirty={false} sites={sites as never} />;

it("does not open another location already in red", () => {
  const view = render(tab("a"));
  fireEvent.blur(screen.getByLabelText(/^Địa chỉ/));
  expect(screen.getByText("Nhập địa chỉ")).toBeInTheDocument();
  view.rerender(tab("b"));
  expect(screen.queryByText("Nhập địa chỉ")).toBeNull();
});
