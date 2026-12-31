import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { SchoolPunchDialog } from "./school-punch-dialog";

vi.mock("../../api/school-punch-api", () => ({
  schoolPunchApi: { candidates: () => Promise.resolve([]), periodOptions: () => Promise.resolve({ hasSite: true, slots: [] }) },
}));

// The real DatePicker: the other dialog tests stub it, so they cannot see its own red state.
it("keeps the picker's own red state before save is pressed", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SchoolPunchDialog
        assignment={{ id: "a1", userId: "u1", userName: "Nguyễn A", schoolId: "s1", from: "2099-03-01", to: "2099-02-01", status: "UPCOMING", slots: [] }}
        onAddSite={vi.fn()}
        onClose={vi.fn()}
        schoolId="s1"
        schools={[{ id: "s1", name: "Cơ sở A" }]}
      />
    </QueryClientProvider>,
  );
  expect(screen.getByRole("group", { name: "Đến ngày" }).closest(".Mui-error")).not.toBeNull();
  expect(screen.getByRole("group", { name: "Từ ngày" }).closest(".Mui-error")).toBeNull();
});
