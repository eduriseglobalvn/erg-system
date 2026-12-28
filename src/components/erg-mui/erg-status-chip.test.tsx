import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { DashboardStatusBadge } from "@/components/dashboard/dashboard-page-shell";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";

test("renders every tone with its label", () => {
  render(
    <>
      {(["success", "warning", "error", "info", "neutral"] as const).map((tone) => (
        <ErgStatusChip key={tone} label={`label-${tone}`} tone={tone} />
      ))}
    </>,
  );
  for (const tone of ["success", "warning", "error", "info", "neutral"]) {
    expect(screen.getByText(`label-${tone}`)).toBeInTheDocument();
  }
});

test("dot can be turned off", () => {
  const { container } = render(<ErgStatusChip dot={false} label="x" tone="success" />);
  expect(container.querySelector(".MuiChip-icon")).toBeNull();
});

test("gives Vietnamese status labels a line box tall enough for diacritics", () => {
  const { container } = render(<ErgStatusChip label="Đang mở" />);
  const chip = container.querySelector(".MuiChip-root")!;
  const fontSize = Number.parseFloat(getComputedStyle(chip).fontSize);
  const rawLineHeight = getComputedStyle(chip).lineHeight;
  const lineHeight = rawLineHeight.endsWith("px") ? Number.parseFloat(rawLineHeight) : Number.parseFloat(rawLineHeight) * fontSize;
  expect(lineHeight, `line-height ${rawLineHeight} at ${fontSize}px font`).toBeGreaterThanOrEqual(fontSize * 1.4);
  expect(lineHeight).toBeLessThanOrEqual(22);
});

test("truncates long status labels inside the chip", () => {
  const { container } = render(<ErgStatusChip label="Tên cơ sở rất dài cần được rút gọn trong chip" />);
  const label = container.querySelector(".MuiChip-label")!;
  expect(getComputedStyle(label).overflow).toBe("hidden");
  expect(getComputedStyle(label).textOverflow).toBe("ellipsis");
});

test("legacy DashboardStatusBadge delegates to the same chip", () => {
  const { container } = render(<DashboardStatusBadge label="Quá hạn" tone="danger" />);
  expect(screen.getByText("Quá hạn")).toBeInTheDocument();
  expect(container.querySelector(".MuiChip-root")).not.toBeNull();
});
