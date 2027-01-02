import type { MenuGroup, MenuItem } from "@/components/portal/ErgPortalLayout";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import AutoStoriesRoundedIcon from "@mui/icons-material/AutoStoriesRounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import CalendarViewMonthRoundedIcon from "@mui/icons-material/CalendarViewMonthRounded";
import CelebrationRoundedIcon from "@mui/icons-material/CelebrationRounded";
import CoPresentRoundedIcon from "@mui/icons-material/CoPresentRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import FingerprintRoundedIcon from "@mui/icons-material/FingerprintRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import InboxRoundedIcon from "@mui/icons-material/InboxRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import LeaderboardRoundedIcon from "@mui/icons-material/LeaderboardRounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import MarkChatReadRoundedIcon from "@mui/icons-material/MarkChatReadRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import RuleRoundedIcon from "@mui/icons-material/RuleRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";

const defaultDescription =
  "Không gian Admin được tổ chức theo các nhóm vận hành, nội dung và phân quyền.";

function item(input: MenuItem): MenuItem {
  return input;
}

export function flattenMenuItems(groups: MenuGroup[]) {
  const output: MenuItem[] = [];

  function walk(items: MenuItem[], section: string) {
    for (const menuItem of items) {
      const withSection = { ...menuItem, section: menuItem.section ?? section };
      output.push(withSection);
      if (menuItem.children?.length) walk(menuItem.children, withSection.section ?? section);
    }
  }

  for (const group of groups) walk(group.items, group.label || "Tổng quan");
  return output;
}

/** Paths are workspace-relative; admin-content-menu.ts adds the content screens to "Học tập" and the /admin prefix. */
export const ADMIN_BASE_MENU_GROUPS: MenuGroup[] = [
  {
    label: "",
    items: [
      item({
        id: "admin-overview",
        label: "Trang chủ",
        tone: "blue",
        icon: <DashboardRoundedIcon />,
        path: "/",
        description: "Theo dõi nhanh dữ liệu hệ thống, lớp học, học viên và các việc quản trị cần xử lý.",
        section: "Tổng quan",
        variant: "admin-overview",
      }),
      item({ label: "Lịch giảng dạy", tone: "blue", icon: <EventAvailableRoundedIcon />, path: "/calendar" }),
      item({
        id: "admin-notifications",
        // Same name as the page title, the phone dock and the teacher menu.
        label: "Hộp thư",
        tone: "blue",
        icon: <InboxRoundedIcon />,
        path: "/notifications",
        description: "Đơn chờ duyệt và thông báo gửi đến bạn; soạn và gửi thông báo, thông báo đẩy cho giáo viên, học viên.",
      }),
    ],
  },
  {
    label: "Quản lý",
    items: [
      item({
        id: "school-management",
        label: "Trường & lớp",
        tone: "teal",
        icon: <SchoolRoundedIcon />,
        description: "Quản lý trường liên kết, khối lớp, môn học, học sinh, đánh giá và dữ liệu nhập hàng loạt.",
        children: [
          { label: "Danh sách trường", icon: <ApartmentRoundedIcon />, path: "/schools/list" },
          { label: "Người học", icon: <GroupsRoundedIcon />, path: "/schools/students" },
          { label: "Giáo viên phụ trách", icon: <CoPresentRoundedIcon />, path: "/schools/class-teachers" },
          { label: "Giám sát đào tạo", icon: <InsightsRoundedIcon />, path: "/schools/reports" },
          { label: "Bảng điểm lớp", icon: <FactCheckRoundedIcon />, path: "/schools/scores" },
        ],
      }),
      item({
        id: "admin-learning",
        label: "Học tập",
        tone: "purple",
        icon: <AutoStoriesRoundedIcon />,
        children: [
          {
            id: "admin-self-practice",
            label: "Chủ đề tự ôn",
            icon: <TaskAltRoundedIcon />,
            path: "/self-practice",
            description: "Chọn chủ đề của khung chương trình mà học sinh được tự ôn.",
          },
          {
            id: "admin-lesson-reports",
            label: "Sổ đầu bài",
            icon: <MenuBookRoundedIcon />,
            path: "/training/lesson-reports",
            description: "Theo dõi giáo viên đã và chưa ghi sổ đầu bài theo tuần.",
          },
          {
            id: "admin-discussion",
            label: "Thảo luận",
            icon: <ForumRoundedIcon />,
            path: "/discussion",
            description: "Xem bài viết và bình luận của học viên theo lớp; ẩn hoặc xoá nội dung không phù hợp.",
          },
          {
            id: "admin-chat",
            label: "Quản lý chat",
            tone: "blue",
            icon: <MarkChatReadRoundedIcon />,
            path: "/chat",
            description: "Xử lý tin nhắn bị báo cáo, khoá chat học sinh hoặc cả trường, danh sách từ cấm.",
          },
          {
            id: "admin-leaderboard",
            label: "Thi đua",
            tone: "orange",
            icon: <LeaderboardRoundedIcon />,
            path: "/leaderboard",
            description: "Xem bảng xếp hạng từng lớp, bật hoặc tắt xếp hạng với học sinh.",
          },
          {
            id: "admin-game-events",
            label: "Sự kiện",
            tone: "orange",
            icon: <CelebrationRoundedIcon />,
            path: "/leaderboard?view=settings",
            description: "Mở sự kiện nhân XP, tăng tỷ lệ trứng, ấp nhanh; đặt lại mùa; là tab Mùa & sự kiện của Thi đua.",
          },
          {
            id: "admin-pets",
            label: "PET học sinh",
            tone: "orange",
            icon: <PetsRoundedIcon />,
            path: "/leaderboard?view=pet",
            description: "Xem PET của học sinh toàn hệ thống; là một tab của Thi đua.",
          },
        ],
      }),
      item({
        id: "timekeeping",
        label: "Chấm công",
        tone: "green",
        icon: <FingerprintRoundedIcon />,
        children: [
          { id: "timekeeping-today", label: "Chấm công hôm nay", icon: <FingerprintRoundedIcon />, path: "/employees/timekeeping", description: "Ai đã chấm, ai chưa chấm và các trường hợp cần xử lý." },
          { id: "timekeeping-approvals", label: "Duyệt đơn", icon: <RuleRoundedIcon />, path: "/employees/teacher-absence", description: "Duyệt đơn nghỉ phép, giải trình, làm việc tại nhà và công tác." },
          { id: "timekeeping-timesheet", label: "Bảng công", icon: <CalendarViewMonthRoundedIcon />, path: "/employees/timesheet", description: "Bảng công tháng của nhân sự, chốt kỳ và xuất Excel." },
          { id: "timekeeping-teaching-hours", label: "Công tiết dạy", icon: <ScheduleRoundedIcon />, path: "/employees/teaching-hours", description: "Bảng công tiết dạy theo tháng, theo dõi giáo viên đã xác nhận và chốt tháng." },
          { id: "timekeeping-settings", label: "Cấu hình chấm công", icon: <TuneRoundedIcon />, path: "/employees/timekeeping-settings", description: "Địa điểm, ca làm, chính sách và ngày lễ." },
        ],
      }),
      item({
        id: "admin-system",
        label: "Hệ thống",
        tone: "indigo",
        icon: <SettingsRoundedIcon />,
        children: [
          {
            id: "employee-accounts",
            label: "Tài khoản nhân sự",
            icon: <BadgeRoundedIcon />,
            path: "/employees",
            description: "Quản lý hồ sơ, tài khoản, trạng thái và nhóm quyền của nhân sự.",
          },
          {
            id: "access-console",
            label: "Quản lý truy cập",
            icon: <AdminPanelSettingsRoundedIcon />,
            path: "/access",
            description: "Ai được làm gì, ở đâu: thành viên, nhóm, vai trò và quyền từng màn hình.",
          },
          {
            id: "employee-access-logs",
            label: "Nhật ký đăng nhập",
            icon: <LoginRoundedIcon />,
            path: "/employees/access-logs",
            description: "Theo dõi đăng nhập, phiên thiết bị và cảnh báo bảo mật của nhân sự.",
          },
          { label: "Nhật ký hệ thống", icon: <HistoryRoundedIcon />, path: "/settings/audit-log" },
          {
            id: "admin-support",
            label: "Hỗ trợ",
            icon: <SupportAgentRoundedIcon />,
            path: "/support",
            description: "Xử lý báo lỗi gửi cho IT, chọn ai là IT hỗ trợ.",
          },
          { id: "admin-help", label: "Hướng dẫn", icon: <HelpOutlineRoundedIcon />, path: "/help" },
        ],
      }),
    ],
  },
];

/** Drops "Chấm công" entries the session cannot open and shows the pending-approval count on "Duyệt đơn" and the unconfirmed-teacher count on "Công tiết dạy". */
export function withTimekeepingMenuState(groups: MenuGroup[], canAccess: (path: string) => boolean, pendingApprovals = 0, unconfirmedTeachers = 0): MenuGroup[] {
  const badgeOf = (count: number) => (count > 99 ? "99+" : String(count));
  const refine = (menuItem: MenuItem): MenuItem[] => {
    if (menuItem.id !== "timekeeping") return [menuItem];
    const children = (menuItem.children ?? [])
      .filter((child) => !child.path || canAccess(child.path))
      .map((child) => {
        if (child.id === "timekeeping-approvals" && pendingApprovals > 0) return { ...child, badge: badgeOf(pendingApprovals) };
        if (child.id === "timekeeping-teaching-hours" && unconfirmedTeachers > 0) return { ...child, badge: badgeOf(unconfirmedTeachers) };
        return child;
      });
    return children.length ? [{ ...menuItem, children }] : [];
  };
  return groups.map((group) => ({ ...group, items: group.items.flatMap(refine) }));
}

/** Shows what waits in the inbox (unread messages and requests to approve) on the top-level "Hộp thư" item. */
export function withNotificationBadge(groups: MenuGroup[], count = 0): MenuGroup[] {
  if (count <= 0) return groups;
  const badge = count > 99 ? "99+" : String(count);
  return groups.map((group) => ({ ...group, items: group.items.map((menuItem) => (menuItem.id === "admin-notifications" ? { ...menuItem, badge } : menuItem)) }));
}

/** Shows how many reported messages wait on "Quản lý chat". */
export function withChatReportBadge(groups: MenuGroup[], count = 0): MenuGroup[] {
  if (count <= 0) return groups;
  const badge = count > 99 ? "99+" : String(count);
  const mark = (menuItem: MenuItem): MenuItem => (menuItem.id === "admin-chat" ? { ...menuItem, badge } : menuItem.children ? { ...menuItem, children: menuItem.children.map(mark) } : menuItem);
  return groups.map((group) => ({ ...group, items: group.items.map(mark) }));
}

// Báo cáo (7 màn), Tổng đài, Zalo và API key bị ẩn: backend chưa có API đọc/ghi tương ứng (KE_HOACH 7.6). Chỉ thêm lại khi có endpoint thật.
// Ẩn tiếp (#391, route và màn vẫn còn): Tích hợp (chưa có gói/connector nào), "Kiểm tra & câu hỏi" của trường (chờ API khảo thí), "Nhật ký hoạt động" của trường (trùng "Nhật ký hệ thống").

export function getMenuItemDescription(menuItem: MenuItem) {
  return menuItem.description ?? defaultDescription;
}
