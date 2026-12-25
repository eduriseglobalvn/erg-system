import type { ReactNode } from "react";

import type { MenuGroup } from "@/components/portal/ErgPortalLayout";

import { NoelIcon, type NoelIconName } from "./noel-icons";

const BY_LABEL: Record<string, NoelIconName> = {
  "Trang chủ": "home",
  "Lịch giảng dạy": "calendar",
  "Thông báo": "bell",
  "Quản lý trường học": "globe",
  "Nội dung": "gift",
  "Báo giảng": "note",
  "Thảo luận": "chat",
  "Tin nhắn": "mail",
  "Hỗ trợ IT": "mail", // the same page while người–người chat is off
  "Hỗ trợ": "mug",
  "Thi đua": "cup",
  "Tài nguyên": "gift",
  "Nhân sự": "ginger",
  "Tự ôn": "bauble",
  "Hoạt động học tập": "pencil",
  "Lớp & nhóm": "ginger",
  "Bảng điểm": "ribbon",
  "Điểm danh & KCT": "clipboard",
  "Lịch dạy": "calendar",
  "Sổ đầu bài": "note",
  "Trò chơi": "candy",
  "Hộp thư": "mail",
  "Gửi thông báo": "bell",
  "Báo cáo lớp học": "chart",
  "Chi tiết XP": "ribbon",
  "Chấm công": "clock",
  "Bài tập & tài liệu": "books",
  "Ngân hàng câu hỏi": "tag",
  "Quyền & nhật ký": "lock",
  "Tích hợp": "plug",
  "Hướng dẫn": "star",
  // Entries of the phone function sheets.
  "Danh sách hoạt động": "pencil",
  "Điểm danh": "clipboard",
  "Đơn từ": "note",
  "Công của tôi": "clipboard",
  "Danh sách trường": "globe",
  "Giáo viên phụ trách": "mug",
  "Người học theo khối/lớp": "ginger",
  "Giám sát đào tạo": "chart",
  "Bảng điểm lớp": "ribbon",
  "Kiểm tra & câu hỏi": "tag",
  "Nhật ký hoạt động": "clock",
  "Cấu trúc môn học": "books",
  "Ngân hàng bài tập": "pencil",
  "Bài tập": "pencil",
  "Tài khoản nhân sự": "ginger",
  "Nhật ký truy cập": "clock",
  "Hôm nay": "clock",
  "Bảng công": "clipboard",
  "Công tiết dạy": "books",
  "Duyệt đơn": "note",
  "Cấu hình chấm công": "clock",
  "Vai trò & quyền": "lock",
  "Nhật ký hệ thống": "clock",
  "Chuẩn học liệu": "books",
  "Kết nối hệ thống ngoài": "plug",
};

/** Dock tabs whose label means something else than in the menus. */
const IN_DOCK: Record<string, NoelIconName> = { "Hôm nay": "home", "Lịch": "calendar", "Học tập": "pencil", "Trường học": "globe" };

/** Christmas icon of a phone dock tab or sheet tile; undefined keeps the default. */
export function noelMobileIcon(label: string, dock = false) {
  const name = (dock ? IN_DOCK[label] : undefined) ?? BY_LABEL[label];
  return name ? <NoelIcon name={name} size={24} /> : undefined;
}

/** Top-level staff menu rows swap their default icon for a season's; rows without a match keep theirs. */
export function swapIcons(groups: MenuGroup[], iconFor: (label: string) => ReactNode | undefined): MenuGroup[] {
  return groups.map((group) => ({
    ...group,
    items: group.items.map((item) => {
      const icon = iconFor(item.label);
      return icon ? { ...item, icon } : item;
    }),
  }));
}

export const withNoelIcons = (groups: MenuGroup[]) =>
  swapIcons(groups, (label) => {
    const name = BY_LABEL[label];
    return name ? <NoelIcon name={name} /> : undefined;
  });
