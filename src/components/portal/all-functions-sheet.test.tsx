import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AllFunctionsSheet } from "./all-functions-sheet";

describe("AllFunctionsSheet search", () => {
  it("finds a function typed without tone marks (#546)", () => {
    const menuGroups = [{ items: [{ label: "Điểm danh", path: "/diem-danh" }, { label: "Lịch dạy", path: "/lich" }], label: "Lớp học" }];
    render(<AllFunctionsSheet menuGroups={menuGroups as never} onClose={vi.fn()} onNavigate={vi.fn()} open />);
    fireEvent.change(screen.getByLabelText("Tìm chức năng"), { target: { value: "diem danh" } });
    expect(screen.getByText("Điểm danh")).toBeInTheDocument();
    expect(screen.queryByText("Lịch dạy")).not.toBeInTheDocument();
  });
});
