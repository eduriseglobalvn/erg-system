import type { ReactNode } from "react";

import type { MenuGroup, MenuItem } from "@/components/portal/ErgPortalLayout";

import { NoelIcon, type NoelIconName } from "./noel-icons";

/** Labels of the staff menus, the phone dock and the phone function sheets. */
const BY_LABEL: Record<string, NoelIconName> = {
  "Trang chủ": "home",
  "Hôm nay": "home",
  "Lịch": "calendar",
  "Lịch dạy": "calendar",
  "Lịch giảng dạy": "calendar",
  "Hộp thư": "mail",
  "Tin bị báo cáo": "flag",
  "Tin nhắn": "mail",
  "Hỗ trợ IT": "mail", // the same page while người–người chat is off
  "Thảo luận": "chat",
  "Điểm danh": "clipboard",
  "Sổ đầu bài": "note",
  "Giao bài": "gift",
  "Bài tập": "pencil",
  "Bài đã giao": "pencil",
  "Kho luyện tập": "books",
  "Đề thực hành Office": "note",
  "Trò chơi": "candy",
  "Tài nguyên": "gift",
  "Lớp học": "ginger",
  "Học sinh": "ginger",
  "Xem như học sinh": "ginger",
  "Nhóm học sinh": "bauble",
  "Bảng điểm": "ribbon",
  "Báo cáo lớp": "chart",
  "Thi đua": "cup",
  "Thi đua & PET": "cup",
  "Bảng xếp hạng": "cup",
  "Chi tiết XP": "star",
  "Trao đổi": "chat",
  "Sự kiện": "star",
  "PET của lớp": "tree",
  "PET học sinh": "tree",
  "Chấm công": "clock",
  "Chấm công hôm nay": "clock",
  "Công của tôi": "calendar",
  "Đơn từ": "tag",
  "Hướng dẫn": "star",
  "Trường học": "globe",
  "Trường & lớp": "globe",
  "Danh sách trường": "globe",
  "Người học": "ginger",
  "Giáo viên phụ trách": "mug",
  "Giám sát đào tạo": "chart",
  "Bảng điểm lớp": "ribbon",
  "Học tập": "books",
  "Cấu trúc môn học": "books",
  "Chủ đề tự ôn": "bauble",
  "Duyệt đơn": "clipboard",
  "Bảng công": "calendar",
  "Công tiết dạy": "books",
  "Cấu hình chấm công": "plug",
  "Hệ thống": "lock",
  "Tài khoản nhân sự": "ginger",
  "Quản lý truy cập": "lock",
  "Nhật ký đăng nhập": "clock",
  "Nhật ký hệ thống": "note",
  "Hỗ trợ": "mug",
  "Quản lý chat": "mail",
};

/** Christmas icon of a phone dock tab or sheet tile; undefined keeps the default. */
export function noelMobileIcon(label: string) {
  const name = BY_LABEL[label];
  return name ? <NoelIcon name={name} size={24} /> : undefined;
}

/** Staff menu rows swap their default icon for a season's; rows without a match keep theirs. */
export function swapIcons(groups: MenuGroup[], iconFor: (label: string) => ReactNode | undefined): MenuGroup[] {
  const swap = (item: MenuItem): MenuItem => ({ ...item, icon: iconFor(item.label) ?? item.icon, ...(item.children ? { children: item.children.map(swap) } : {}) });
  return groups.map((group) => ({ ...group, items: group.items.map(swap) }));
}

export const withNoelIcons = (groups: MenuGroup[]) =>
  swapIcons(groups, (label) => {
    const name = BY_LABEL[label];
    return name ? <NoelIcon name={name} /> : undefined;
  });
