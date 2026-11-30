import { createElement } from "react";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import AppsRoundedIcon from "@mui/icons-material/AppsRounded";
import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import QrCode2RoundedIcon from "@mui/icons-material/QrCode2Rounded";
import QrCodeScannerRoundedIcon from "@mui/icons-material/QrCodeScannerRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import TableChartRoundedIcon from "@mui/icons-material/TableChartRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import BuildRoundedIcon from "@mui/icons-material/BuildRounded";

import type { MenuGroup, MenuItem } from "@/components/portal/ErgPortalLayout";
import type { ErgMobileDockItem } from "@/components/portal/erg-mobile-dock";
import type { AmsAccess } from "@/features/ams/hooks/use-ams-access";
import { amsPath } from "@/features/ams/utils/ams-format";

/** Who may see a menu entry; unlisted paths need only `ams.read`. Mirrors the permission matrix rows. */
const REQUIRES: Record<string, keyof Pick<AmsAccess, "canSeeCost" | "canManage" | "canAdmin">> = {
  "/ams/lots/new": "canManage",
  "/ams/onboard": "canManage",
  "/ams/handover/new": "canManage",
  "/ams/depreciation": "canSeeCost",
  "/ams/sheets": "canSeeCost",
  "/ams/roles": "canAdmin",
  "/ams/catalog": "canAdmin",
  "/ams/activity-log": "canAdmin",
};

const item = (id: string, label: string, path: string, icon: typeof HomeRoundedIcon): MenuItem => ({ id, label, path, icon: createElement(icon) });

/** Design Sidebar.dc.html: same groups, labels and order. */
export const AMS_MENU_GROUPS: MenuGroup[] = [
  { label: "", items: [item("ams-dash", "Bảng điều khiển", amsPath("/"), DashboardRoundedIcon)] },
  {
    label: "Tài sản",
    items: [
      item("ams-assets", "Danh sách tài sản", amsPath("/assets"), Inventory2RoundedIcon),
      item("ams-lot", "Nhập lô mua", amsPath("/lots/new"), ShoppingCartRoundedIcon),
      item("ams-labels", "Tem QR", amsPath("/labels"), QrCode2RoundedIcon),
      item("ams-onboard", "Nhập máy đang dùng", amsPath("/onboard"), FileDownloadRoundedIcon),
    ],
  },
  {
    label: "Trường học",
    items: [
      item("ams-schools", "Trường & phòng máy", amsPath("/schools"), SchoolRoundedIcon),
      item("ams-handover", "Bàn giao cho trường", amsPath("/handover/new"), LocalShippingRoundedIcon),
      item("ams-contracts", "Hợp đồng", amsPath("/contracts"), DescriptionRoundedIcon),
    ],
  },
  {
    label: "Vận hành",
    items: [
      item("ams-movements", "Cấp phát & thu hồi", amsPath("/movements"), SwapHorizRoundedIcon),
      item("ams-maintenance", "Bảo trì & sự cố", amsPath("/maintenance"), BuildRoundedIcon),
      item("ams-audit", "Kiểm kê", amsPath("/audit"), AssignmentTurnedInRoundedIcon),
    ],
  },
  { label: "Tài chính", items: [item("ams-depreciation", "Khấu hao & báo cáo", amsPath("/depreciation"), BarChartRoundedIcon)] },
  {
    label: "Nhân sự",
    items: [
      // Timekeeping lives in the teacher workspace until AMS gets its own screen.
      item("ams-timekeeping", "Chấm công", "/teacher/timekeeping", AccessTimeRoundedIcon),
      item("ams-roles", "Người dùng & quyền", amsPath("/roles"), PeopleAltRoundedIcon),
    ],
  },
  {
    label: "Hệ thống",
    items: [
      item("ams-sheets", "Google Sheets & xuất file", amsPath("/sheets"), TableChartRoundedIcon),
      item("ams-catalog", "Danh mục & quy tắc", amsPath("/catalog"), TuneRoundedIcon),
      item("ams-activity-log", "Nhật ký hoạt động", amsPath("/activity-log"), HistoryRoundedIcon),
    ],
  },
];

/** Drops entries the role cannot open, then groups left empty. */
export function amsMenuGroupsFor(access: AmsAccess): MenuGroup[] {
  return AMS_MENU_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((entry) => {
      const needs = entry.path ? REQUIRES[entry.path] : undefined;
      return !needs || access[needs];
    }),
  })).filter((group) => group.items.length > 0);
}

export type AmsDockId = "home" | "tasks" | "scan" | "school" | "menu";

export function amsMobileDockItems(initials: string): ReadonlyArray<ErgMobileDockItem<AmsDockId>> {
  return [
    { id: "home", label: "Trang chủ", path: amsPath("/m"), icon: HomeRoundedIcon },
    { id: "tasks", label: "Việc", path: amsPath("/m/tasks"), icon: AssignmentTurnedInRoundedIcon },
    { id: "scan", label: "Quét", path: amsPath("/m/scan"), icon: QrCodeScannerRoundedIcon },
    // Phone school screen needs a school id; the desktop list is the entry point until the user picks one.
    { id: "school", label: "Trường", path: amsPath("/schools"), icon: SchoolRoundedIcon },
    { id: "menu", label: "Menu", path: amsPath("/m/menu"), icon: AppsRoundedIcon, opensSheet: true, avatarInitials: initials },
  ];
}

export function resolveAmsDockId(pathname: string): AmsDockId | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/ams" || path === "/ams/m") return "home";
  if (path.startsWith("/ams/m/tasks")) return "tasks";
  if (path.startsWith("/ams/m/scan") || path.startsWith("/ams/m/a/")) return "scan";
  if (path.startsWith("/ams/m/school") || path.startsWith("/ams/schools")) return "school";
  if (path.startsWith("/ams/m/menu")) return "menu";
  return null;
}
