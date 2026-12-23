import type { MenuGroup, MenuItem } from "@/components/portal/ErgPortalLayout";
import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";
import AutoStoriesRoundedIcon from "@mui/icons-material/AutoStoriesRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import ExtensionRoundedIcon from "@mui/icons-material/ExtensionRounded";
import FingerprintRoundedIcon from "@mui/icons-material/FingerprintRounded";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import HowToRegRoundedIcon from "@mui/icons-material/HowToRegRounded";
import LeaderboardRoundedIcon from "@mui/icons-material/LeaderboardRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import { ADMIN_ENTERPRISE_CONNECTORS_PATH, ADMIN_LEARNING_STANDARDS_PATH } from "@/app/portal-route-registry";

const defaultDescription =
  "Không gian Admin được tổ chức theo các nhóm vận hành, nội dung và phân quyền.";

function item(input: MenuItem): MenuItem {
  return input;
}

const schoolManagementMenuItem = item({
  id: "school-management",
  label: "Quản lý trường học",
  icon: <SchoolRoundedIcon sx={{ fontSize: 24 }} />,
  description: "Quản lý trường liên kết, khối lớp, môn học, học sinh, đánh giá và dữ liệu nhập hàng loạt.",
  children: [
    { label: "Danh sách trường", path: "/schools/list" },
    { label: "Giáo viên phụ trách", path: "/schools/class-teachers" },
    { label: "Người học theo khối/lớp", path: "/schools/students" },
    { label: "Giám sát đào tạo", path: "/schools/reports" },
    { label: "Bảng điểm lớp", path: "/schools/scores" },
    { label: "Kiểm tra & câu hỏi", path: "/schools/assessments" },
    { label: "Nhật ký hoạt động", path: "/schools/audit-log" },
  ],
});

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

/** Compatibility menu definition. Admin presentation is composed in admin-content-menu.ts. */
export const ADMIN_BASE_MENU_GROUPS: MenuGroup[] = [
  {
    label: "",
    items: [
      item({
        id: "admin-overview",
        label: "Trang chủ",
        icon: <DashboardRoundedIcon sx={{ fontSize: 24 }} />,
        path: "/",
        description: "Theo dõi nhanh dữ liệu hệ thống, lớp học, học viên và các việc quản trị cần xử lý.",
        section: "Tổng quan",
        variant: "admin-overview",
      }),
      item({
        label: "Lịch giảng dạy",
        icon: <EventAvailableRoundedIcon sx={{ fontSize: 24 }} />,
        path: "/calendar",
      }),
      item({
        id: "admin-notifications",
        // Same name as the page title, the phone dock and the teacher menu.
        label: "Hộp thư",
        icon: <NotificationsRoundedIcon />,
        path: "/notifications",
        description: "Hộp thư thông báo; soạn và gửi thông báo, thông báo đẩy cho giáo viên, học viên.",
      }),
    ],
  },
  {
    label: "",
    items: [schoolManagementMenuItem],
  },
  {
    label: "Giảng dạy",
    items: [
      item({
        label: "Bài tập & tài liệu",
        icon: <FolderRoundedIcon sx={{ fontSize: 24 }} />,
        children: [
          {
            id: "quiz-bank",
            label: "Ngân hàng bài tập",
            path: "/quiz-bank",
            description: "Quản lý quiz Train/Test đã đóng gói để giáo viên giao lại trong LMS.",
            variant: "quiz-bank",
          },
        ],
      }),
      item({
        id: "course-modules",
        label: "Ngân hàng câu hỏi",
        icon: <ArticleRoundedIcon sx={{ fontSize: 24 }} />,
        path: "/quiz-editor",
        description: "Soạn, nhập và quản lý câu hỏi theo chủ đề; bốc ngẫu nhiên và tạo gói bài tập.",
        variant: "quiz-editor",
      }),
      item({
        id: "admin-learning-resources",
        label: "Tài nguyên",
        icon: <FolderRoundedIcon sx={{ fontSize: 24 }} />,
        path: "/resources",
        description: "Tra cứu, mở và quản lý tài nguyên học tập dùng chung cho các lớp học.",
        variant: "admin-internal-docs",
      }),
      item({
        id: "admin-lesson-reports",
        label: "Báo giảng",
        icon: <ArticleRoundedIcon />,
        path: "/training/lesson-reports",
        description: "Theo dõi giáo viên đã và chưa báo giảng theo tuần.",
        section: "Giảng dạy",
      }),
      item({
        id: "admin-discussion",
        label: "Thảo luận",
        icon: <ForumRoundedIcon />,
        path: "/discussion",
        description: "Xem bài viết và bình luận của học viên theo lớp; ẩn hoặc xoá nội dung không phù hợp.",
      }),
      item({
        id: "admin-support",
        label: "Hỗ trợ",
        icon: <SupportAgentRoundedIcon />,
        path: "/support",
        description: "Xử lý báo lỗi gửi cho IT và tin nhắn bị báo cáo.",
      }),
      item({
        id: "admin-leaderboard",
        label: "Thi đua",
        icon: <LeaderboardRoundedIcon />,
        path: "/leaderboard",
        description: "Xem bảng xếp hạng từng lớp và bật hoặc tắt xếp hạng với học sinh.",
      }),
      item({
        id: "admin-self-practice",
        label: "Tự ôn",
        icon: <AutoStoriesRoundedIcon />,
        path: "/self-practice",
        description: "Chọn chủ đề của khung chương trình mà học sinh được tự ôn.",
      }),
    ],
  },
  {
    label: "",
    items: [
      item({
        label: "Nhân sự",
        icon: <HowToRegRoundedIcon sx={{ fontSize: 24 }} />,
        children: [
          {
            id: "employee-accounts",
            label: "Tài khoản nhân sự",
            path: "/employees",
            description: "Quản lý hồ sơ, tài khoản, trạng thái và nhóm quyền của nhân sự.",
          },
          {
            id: "employee-access-logs",
            label: "Nhật ký truy cập",
            path: "/employees/access-logs",
            description: "Theo dõi đăng nhập, phiên thiết bị và cảnh báo bảo mật của nhân sự.",
          },
        ],
      }),
      item({
        id: "timekeeping",
        label: "Chấm công",
        icon: <FingerprintRoundedIcon />,
        children: [
          { id: "timekeeping-today", label: "Hôm nay", path: "/employees/timekeeping", description: "Ai đã chấm, ai chưa chấm và các trường hợp cần xử lý." },
          { id: "timekeeping-timesheet", label: "Bảng công", path: "/employees/timesheet", description: "Bảng công tháng của nhân sự, chốt kỳ và xuất Excel." },
          { id: "timekeeping-teaching-hours", label: "Công tiết dạy", path: "/employees/teaching-hours", description: "Bảng công tiết dạy theo tháng, theo dõi giáo viên đã xác nhận và chốt tháng." },
          { id: "timekeeping-approvals", label: "Duyệt đơn", path: "/employees/teacher-absence", description: "Duyệt đơn nghỉ phép, giải trình, làm việc tại nhà và công tác." },
          { id: "timekeeping-settings", label: "Cấu hình chấm công", path: "/employees/timekeeping-settings", description: "Địa điểm, ca làm, chính sách và ngày lễ." },
        ],
      }),
    ],
  },
  {
    label: "",
    items: [
      item({
        label: "Quyền & nhật ký",
        icon: <SettingsRoundedIcon sx={{ fontSize: 24 }} />,
        children: [
          { label: "Vai trò & quyền", path: "/settings/roles" },
          { label: "Nhật ký hệ thống", path: "/settings/audit-log" },
        ],
      }),
      item({
        label: "Tích hợp",
        icon: <ExtensionRoundedIcon sx={{ fontSize: 24 }} />,
        children: [
          { label: "Chuẩn học liệu", path: ADMIN_LEARNING_STANDARDS_PATH, description: "Gói SCORM, LTI 1.3 và xAPI; trạng thái do máy chủ xác nhận." },
          { label: "Kết nối hệ thống ngoài", path: ADMIN_ENTERPRISE_CONNECTORS_PATH, description: "Kết nối SIS, HRIS, SCIM: chạy thử, đồng bộ và thu hồi tài khoản." },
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

/** Shows the unread inbox count on the top-level "Hộp thư" item. */
export function withNotificationBadge(groups: MenuGroup[], unread = 0): MenuGroup[] {
  if (unread <= 0) return groups;
  const badge = unread > 99 ? "99+" : String(unread);
  return groups.map((group) => ({ ...group, items: group.items.map((menuItem) => (menuItem.id === "admin-notifications" ? { ...menuItem, badge } : menuItem)) }));
}

// Báo cáo (7 màn), Tổng đài, Zalo và API key bị ẩn: backend chưa có API đọc/ghi tương ứng (KE_HOACH 7.6). Chỉ thêm lại khi có endpoint thật.
export const LCMS_MENU_GROUPS = ADMIN_BASE_MENU_GROUPS;

export function getMenuItemDescription(menuItem: MenuItem) {
  return menuItem.description ?? defaultDescription;
}
