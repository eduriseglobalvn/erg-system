import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { MobileBottomSheet } from "./mobile-bottom-sheet";

describe("MobileBottomSheet", () => {
  it("uses a focus-managed MUI drawer without legacy styling", () => {
    const source = readFileSync(resolve("src/features/lms/mobile/components/mobile-bottom-sheet.tsx"), "utf8");
    expect(source).not.toContain("lucide-react");
    expect(source).not.toContain("className=");
  });

  it("renders an accessible dialog and closes from its command", () => {
    const onOpenChange = vi.fn();
    render(
      <MobileBottomSheet open title="Phạm vi giảng dạy" onOpenChange={onOpenChange}>
        Nội dung
      </MobileBottomSheet>,
    );

    expect(screen.getByRole("dialog", { name: "Phạm vi giảng dạy" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes when the handle is dragged down far enough, and springs back for a short pull", () => {
    const onOpenChange = vi.fn();
    render(
      <MobileBottomSheet open title="Phạm vi giảng dạy" onOpenChange={onOpenChange}>
        Nội dung
      </MobileBottomSheet>,
    );
    const heading = screen.getByText("Phạm vi giảng dạy");

    fireEvent.pointerDown(heading, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(heading, { clientY: 115, pointerId: 1 });
    fireEvent.pointerUp(heading, { clientY: 115, pointerId: 1 });
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(heading, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(heading, { clientY: 260, pointerId: 1 });
    fireEvent.pointerUp(heading, { clientY: 260, pointerId: 1 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  // A long list used to squeeze the title row, and a tall header slid under the list.
  it("lets only the list shrink", () => {
    render(
      <MobileBottomSheet open title="Menu" onOpenChange={vi.fn()} header={<span>Tên giáo viên</span>}>
        Nội dung
      </MobileBottomSheet>,
    );
    expect(getComputedStyle(screen.getByText("Tên giáo viên").parentElement!).flexShrink).toBe("0");
    const list = screen.getByText("Nội dung");
    expect(getComputedStyle(list).minHeight).toBe("0px");
    expect(getComputedStyle(list).overflowY).toBe("auto");
  });
});
