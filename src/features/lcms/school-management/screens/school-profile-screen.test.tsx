import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import SchoolProfileScreen from "./school-profile-screen";

const school = { id: "s1", name: "Trường A", address: "Số 1", district: "", principal: "", contactPhone: "", contactEmail: "", academicYear: "2026–2027", schoolType: "primary", status: "active" };
vi.mock("@/features/lcms/school-management/components/school-management-context", () => ({ useSchoolManagementContext: () => ({ saveSchool: vi.fn(), selectedSchool: school }) }));
vi.mock("@/features/lcms/school-management/components/school-page-shell", () => ({ SchoolPageShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

it("leaves the address to the information step and links to it", () => {
  render(<SchoolProfileScreen />);
  expect(screen.queryByLabelText(/Địa chỉ/)).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /sửa ở bước «Thông tin trường»/ })).toHaveAttribute("href", "/admin/schools/detail?schoolId=s1&step=0");
});
