import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const context = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const phone = vi.hoisted(() => ({ value: false }));
const canAccess = vi.hoisted(() => vi.fn((_path: string) => true));
const navigate = vi.hoisted(() => vi.fn());
const selectSchool = vi.hoisted(() => vi.fn());
const viewer = vi.hoisted(() => ({ readOnly: false }));
// A partner school's principal, as the server answers them; null = no answer, every button stays.
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  const { viewOnlySchoolAccess } = await import("@/test/fixtures/my-access-fixtures");
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.readOnly ? viewOnlySchoolAccess : null, {}) };
});

vi.mock("@mui/material/useMediaQuery", () => ({ default: () => phone.value }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/features/lcms/admin-shell-context", () => ({ useAdminShellModel: () => ({ canAccess }) }));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({ useSchoolManagementContext: () => context.value }));
vi.mock("@/features/lcms/school-management/components/school-form-dialog", () => ({ SchoolFormDialog: ({ onSave }: { onSave: (draft: object) => void }) => <div role="dialog"><button onClick={() => onSave({ name: "A" })}>gửi</button></div> }));
// The figures never arrive here: the list has to work without them.
vi.mock("@/features/lcms/school-management/monitoring/training-monitor-api", () => ({ trainingMonitorQuery: () => ({ queryFn: () => null, queryKey: ["monitor"] }) }));

import SchoolDirectoryScreen from "./school-directory-screen";

const school = (id: string, name: string, status: string, classCount: number, studentCount: number, district = "Quận 1") => ({
  id, name, status, classCount, studentCount, district, schoolType: "secondary", classes: [], subjects: [], principal: "", contactPhone: "",
});
const show = () => render(<SchoolDirectoryScreen />, { wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider> });
const names = () => within(screen.getByRole("table", { name: "Danh sách trường" })).getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("button")[0].textContent);
const search = (value: string) => fireEvent.change(screen.getByRole("textbox", { name: "Tìm trường" }), { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
  phone.value = false;
  viewer.readOnly = false;
  canAccess.mockImplementation(() => true);
  context.value = {
    error: null, isLoading: false, refetch: vi.fn(), saveSchool: vi.fn(), selectSchool,
    schools: [school("s1", "THCS Nguyễn Du", "active", 12, 410), school("s2", "THCS Lê Lợi", "onboarding", 3, 95, "Quận 3")],
  };
});

it("sums the working schools up and lists them", () => {
  show();
  expect(screen.getByRole("heading", { level: 1, name: "Danh sách trường" })).toBeInTheDocument();
  expect(screen.getByText("2 trường đang hợp tác · 505 học sinh · 15 lớp")).toBeInTheDocument();
  expect(names()).toEqual(["THCS Lê Lợi", "THCS Nguyễn Du"]);
});

it("narrows by name and by district, and opens a school from its row", () => {
  show();
  search("nguyen");
  expect(names()).toEqual(["THCS Nguyễn Du"]);
  search("");
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Quận" }));
  fireEvent.click(screen.getByRole("option", { name: "Quận 3" }));
  expect(names()).toEqual(["THCS Lê Lợi"]);

  fireEvent.click(screen.getByRole("button", { name: "THCS Lê Lợi" }));
  expect(selectSchool).toHaveBeenCalledWith("s2");
  expect(navigate).toHaveBeenCalledTimes(1);
  expect(navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s2" });
});

it("offers the school's other screens the session can open, without opening the row", () => {
  canAccess.mockImplementation((path: string) => !path.endsWith("/scores"));
  show();
  fireEvent.click(screen.getByRole("button", { name: "Mở mục khác của THCS Lê Lợi" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Người học", "Giáo viên phụ trách", "Giám sát đào tạo"]);
  expect(navigate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("menuitem", { name: "Giám sát đào tạo" }));
  expect(navigate).toHaveBeenCalledWith({ href: "/admin/schools/reports?schoolId=s2" });
});

it("shows cards and the tab row of the menu on a phone", () => {
  phone.value = true;
  show();
  expect(within(screen.getByRole("list", { name: "Danh sách trường" })).getAllByRole("listitem")).toHaveLength(2);
  const tabs = screen.getAllByRole("tab");
  expect(tabs.map((tab) => tab.textContent)).toEqual(["Danh sách trường", "Người học", "Giáo viên phụ trách", "Giám sát", "Bảng điểm"]);
  fireEvent.click(tabs[1]);
  expect(navigate).toHaveBeenCalledWith({ href: "/admin/schools/students" });
});

it("pages a long list by ten", () => {
  context.value = { ...context.value, schools: Array.from({ length: 23 }, (_, i) => school(`s${i}`, `Trường ${String(i + 1).padStart(2, "0")}`, "active", 1, 10)) };
  show();
  expect(names()).toHaveLength(10);
  expect(screen.getByText("1–10 / 23")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
  expect(names()[0]).toBe("Trường 11");
  search("trường 0");
  expect(screen.queryByRole("button", { name: "Trang sau" })).not.toBeInTheDocument();
  expect(names()[0]).toBe("Trường 01");
});

it("has exactly one contained button, which opens the add-school form", () => {
  const { container } = show();
  expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Thêm trường" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

it("says so when there is no school, when nothing matches and when loading failed", () => {
  const { rerender } = show();
  search("zzz");
  expect(screen.getByText("Không có trường nào khớp")).toBeInTheDocument();

  context.value = { ...context.value, schools: [] };
  rerender(<SchoolDirectoryScreen />);
  expect(screen.getByText("Chưa có trường nào")).toBeInTheDocument();

  context.value = { ...context.value, error: new Error("boom") };
  rerender(<SchoolDirectoryScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(context.value.refetch).toHaveBeenCalled();
});

it("shows working schools first and reaches paused or archived ones through the state switch", () => {
  context.value = { ...context.value, schools: [school("s1", "THCS Nguyễn Du", "active", 12, 410), school("s3", "THCS Cũ", "archived", 1, 5), school("s4", "THCS Nghỉ", "paused", 1, 5)] };
  show();
  expect(names()).toEqual(["THCS Nguyễn Du"]);
  fireEvent.click(screen.getByRole("button", { name: "Đã lưu trữ 1" }));
  expect(names()).toEqual(["THCS Cũ"]);
  fireEvent.click(screen.getByRole("button", { name: "Tạm dừng 1" }));
  expect(names()).toEqual(["THCS Nghỉ"]);
});

it("marks a school without a location, in the table and on the cards", () => {
  context.value = { ...context.value, schools: [{ ...school("s1", "THCS Nguyễn Du", "active", 1, 1), hasLocation: false }, { ...school("s2", "THCS Lê Lợi", "active", 1, 1), hasLocation: true }] };
  show();
  expect(screen.getAllByText("Chưa có vị trí")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Thẻ" }));
  expect(screen.getAllByText("Chưa có vị trí")).toHaveLength(1);
});

it("asks for no toast on what the create dialog says itself", () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Thêm trường" }));
  fireEvent.click(screen.getByRole("button", { name: "gửi" }));
  expect(context.value.saveSchool).toHaveBeenCalledWith({ name: "A" }, undefined, { conflictShownHere: true });
});

it("has no «Thêm trường» for a viewer, with or without schools", () => {
  viewer.readOnly = true;
  const { unmount } = show();
  expect(names()).toHaveLength(2);
  expect(screen.queryByRole("button", { name: "Thêm trường" })).toBeNull();
  expect(screen.getByRole("button", { name: "Xuất danh sách" })).toBeInTheDocument();
  unmount();
  context.value = { ...context.value, schools: [] };
  show();
  expect(screen.queryByText(/Thêm trường/)).toBeNull();
});
