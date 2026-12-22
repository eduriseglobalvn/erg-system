import type { MenuGroup, MenuItem } from "@/components/portal/ErgPortalLayout";

import { NoelIcon, type NoelIconName } from "./noel-icons";

const BY_LABEL: Record<string, NoelIconName> = {
  "Trang chủ": "home",
  "Lịch giảng dạy": "calendar",
  "Thông báo": "bell",
  "Quản lý trường học": "globe",
  "Nội dung": "gift",
  "Báo giảng": "note",
  "Thảo luận": "chat",
  "Hỗ trợ giáo viên": "mug",
  "Thi đua": "cup",
  "Tài nguyên": "gift",
  "Nhân sự": "ginger",
  "Tự ôn": "bauble",
  "Hoạt động học tập": "pencil",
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
};

/** Top-level staff menu rows swap their default icon for a Christmas one; rows without a match keep theirs. */
export function withNoelIcons(groups: MenuGroup[]): MenuGroup[] {
  return groups.map((group) => ({
    ...group,
    items: group.items.map((item: MenuItem) => {
      const name = BY_LABEL[item.label];
      return name ? { ...item, icon: <NoelIcon name={name} /> } : item;
    }),
  }));
}
