import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import SchoolProfileScreen from "./school-profile-screen";

const school = { id: "s1", name: "Trường A", address: "Số 1", district: "", principal: "", contactPhone: "", contactEmail: "", academicYear: "2026–2027", schoolType: "primary", status: "active" };
const { navigate, saveSchool } = vi.hoisted(() => ({ navigate: vi.fn(), saveSchool: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({ useSchoolManagementContext: () => ({ saveSchool, selectedSchool: school }) }));
vi.mock("@/features/lcms/school-management/components/school-page-shell", () => ({ SchoolPageShell: ({ action, children }: { action: React.ReactNode; children: React.ReactNode }) => <>{action}{children}</> }));

it("leaves the address to the information step and links to it", () => {
  render(<SchoolProfileScreen />);
  expect(screen.queryByLabelText(/Địa chỉ/)).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /sửa ở bước «Thông tin trường»/ })).toHaveAttribute("href", "/admin/schools/detail?schoolId=s1&step=0");
});

it("sends no address and no location, so it can neither blank one nor be refused for it", () => {
  render(<SchoolProfileScreen />);
  fireEvent.change(screen.getByLabelText(/Điện thoại/), { target: { value: "0900" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  expect(saveSchool).toHaveBeenCalledWith(expect.objectContaining({ address: "", lat: "", lng: "", contactPhone: "0900" }), "s1");
});

it("opens the information step through the router, without loading the app again", () => {
  render(<SchoolProfileScreen />);
  fireEvent.click(screen.getByRole("link", { name: /sửa ở bước «Thông tin trường»/ }));
  expect(navigate).toHaveBeenCalledWith({ href: "/admin/schools/detail?schoolId=s1&step=0" });
});
