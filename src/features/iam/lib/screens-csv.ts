import type { CatalogIndex } from "@/features/iam/lib/role-draft";
import { requirementText } from "@/features/iam/lib/screen-reach";
import type { AccessScreen } from "@/features/iam/types/iam-types";

const HEADERS = ["Cổng", "Nhóm", "Màn hình", "Đường dẫn", "Loại", "Mục", "Cần việc", "Vai trò"];

/** Quoted when needed; a leading = + - @ is defused, so a label cannot run as a formula in Excel. */
function cell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** One line per screen, button and widget. Starts with a BOM so Excel reads the Vietnamese. */
export function buildScreensCsv(screens: AccessScreen[], index: CatalogIndex) {
  const rows = screens.flatMap((screen) => {
    const place = [screen.portalLabel, screen.group, screen.label, screen.path];
    return [
      [...place, "Mở màn hình", "", requirementText(screen.requires, index), screen.roles.join("; ")],
      ...screen.buttons.map((item) => [...place, "Nút", item.label, [item.permission, ...item.also].map(index.permissionLabel).join(" và "), item.roles.join("; ")]),
      ...screen.widgets.map((item) => [...place, "Biểu đồ, ô số", item.label, index.permissionLabel(item.permission), item.roles.join("; ")]),
    ];
  });
  return `\uFEFF${[HEADERS, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
