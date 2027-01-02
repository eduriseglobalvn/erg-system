import { CHAT_ENTRY_LABEL } from "@/features/elearning/chat/chat-flags";
import { type ElementType } from "react";
import AddTaskRoundedIcon from "@mui/icons-material/AddTaskRounded";
import AppsRoundedIcon from "@mui/icons-material/AppsRounded";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import ChatRoundedIcon from "@mui/icons-material/ChatRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CalendarViewMonthRoundedIcon from "@mui/icons-material/CalendarViewMonthRounded";
import DesktopWindowsRoundedIcon from "@mui/icons-material/DesktopWindowsRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import FingerprintRoundedIcon from "@mui/icons-material/FingerprintRounded";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import InboxRoundedIcon from "@mui/icons-material/InboxRounded";
import LeaderboardRoundedIcon from "@mui/icons-material/LeaderboardRounded";
import LibraryBooksRoundedIcon from "@mui/icons-material/LibraryBooksRounded";
import SportsEsportsRoundedIcon from "@mui/icons-material/SportsEsportsRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import TodayRoundedIcon from "@mui/icons-material/TodayRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import FileText from "@mui/icons-material/Description";

import type { MenuGroup } from "@/components/portal/ErgPortalLayout";
import type { ErgMobileDockItem } from "@/components/portal/erg-mobile-dock";
import type { ErgSheetTileItem } from "@/components/portal/erg-mobile-sheet-parts";
import { LEARNING_RESOURCE_WORKSPACE_LABEL, RESOURCES_COMING_SOON_BADGE, RESOURCES_ENABLED } from "@/components/learning-resources/learning-resource-workspace-labels";
import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

export type LmsSection = "home" | "homework" | "score" | "attendance" | "schedule" | "classLog" | "discussion" | "messages" | "resources" | "reports" | "leaderboard" | "reportedMessages" | "timekeeping" | "help";
export type LmsMobileSection = "home" | "calendar" | "learning" | "inbox" | "timekeeping" | "all";


type NavItem = {
  id: LmsSection;
  label: string;
  path: string;
  icon: ElementType;
};

export const lmsNavItems: NavItem[] = [
  { id: "home", label: "Hôm nay", path: teacherPath("/home"), icon: TodayRoundedIcon },
  { id: "homework", label: "Bài tập", path: teacherPath("/homework"), icon: AssignmentRoundedIcon },
  { id: "score", label: "Bảng điểm", path: teacherPath("/score"), icon: BarChartRoundedIcon },
  { id: "attendance", label: "Điểm danh", path: teacherPath("/attendance"), icon: EventAvailableRoundedIcon },
  { id: "schedule", label: "Lịch dạy", path: teacherPath("/calendar"), icon: CalendarMonthRoundedIcon },
  { id: "classLog", label: "Sổ đầu bài", path: teacherPath("/class-log"), icon: MenuBookRoundedIcon },
  { id: "discussion", label: "Thảo luận", path: teacherPath("/discussion"), icon: ForumRoundedIcon },
  { id: "messages", label: CHAT_ENTRY_LABEL, path: teacherPath("/messages"), icon: ChatRoundedIcon },
  { id: "resources", label: LEARNING_RESOURCE_WORKSPACE_LABEL, path: teacherPath("/resources"), icon: FolderRoundedIcon },
  { id: "reports", label: "Báo cáo lớp", path: teacherPath("/reports"), icon: FileText },
  { id: "leaderboard", label: "Thi đua", path: teacherPath("/leaderboard"), icon: LeaderboardRoundedIcon },
  { id: "timekeeping", label: "Chấm công", path: teacherPath("/timekeeping"), icon: FingerprintRoundedIcon },
  { id: "reportedMessages", label: "Tin bị báo cáo", path: teacherPath("/reported-messages"), icon: FlagRoundedIcon },
  { id: "help", label: "Hướng dẫn", path: teacherPath("/help"), icon: HelpOutlineRoundedIcon },
];

/** Homeroom teachers only: the navigation hook drops it for everyone else. */
export const REPORTED_MESSAGES_PATH = teacherPath("/reported-messages");

/** "Xem như học sinh". The navigation hook shows it to preview sessions only and adds the class of the header. */
export const STUDENT_PREVIEW_PATH = studentPath("/");

/** A tab of Thi đua. */
const PET_PATH = `${teacherPath("/leaderboard")}?view=pet`;

const resourcesEntry = RESOURCES_ENABLED ? [{ id: "resources", label: LEARNING_RESOURCE_WORKSPACE_LABEL, path: teacherPath("/resources") }] : [];

/** Daily screens on top, then one section per kind of work with every screen in view. */
export const LMS_MENU_GROUPS: MenuGroup[] = [
  {
    label: "",
    items: [
      { id: "lms-home", label: "Hôm nay", tone: "blue", icon: <TodayRoundedIcon />, path: teacherPath("/home") },
      { id: "schedule", label: "Lịch dạy", tone: "blue", icon: <CalendarMonthRoundedIcon />, path: teacherPath("/calendar") },
      { id: "attendance", label: "Điểm danh", tone: "blue", icon: <EventAvailableRoundedIcon />, path: teacherPath("/attendance") },
      { id: "class-log", label: "Sổ đầu bài", tone: "blue", icon: <MenuBookRoundedIcon />, path: teacherPath("/class-log") },
      // BUG-077: the inbox carries the "Soạn thông báo" button, for teachers who may send.
      { id: "notifications-inbox", label: "Hộp thư", tone: "blue", icon: <InboxRoundedIcon />, path: teacherPath("/notifications") },
      { id: "reported-messages", label: "Tin bị báo cáo", tone: "blue", icon: <FlagRoundedIcon />, path: teacherPath("/reported-messages") },
      { id: "student-preview", label: "Xem như học sinh", tone: "blue", icon: <VisibilityRoundedIcon />, path: STUDENT_PREVIEW_PATH },
    ],
  },
  {
    label: "Giảng dạy",
    items: [
      {
        id: "learning-activities",
        label: "Bài tập",
        tone: "purple",
        icon: <AssignmentRoundedIcon />,
        // The progress of one activity opens from its row in the list, so it has no entry of its own.
        children: [
          { id: "assign-homework", label: "Giao bài", icon: <AddTaskRoundedIcon />, path: teacherPath("/homework/assign") },
          { id: "homework-list", label: "Bài đã giao", icon: <AssignmentRoundedIcon />, path: teacherPath("/homework") },
          { id: "exercise-bank", label: "Kho luyện tập", icon: <LibraryBooksRoundedIcon />, path: teacherPath("/homework/exercise-bank") },
          { id: "office-exams", label: "Đề thực hành Office", icon: <DesktopWindowsRoundedIcon />, path: teacherPath("/homework/office-exams") },
          { id: "games", label: "Trò chơi", icon: <SportsEsportsRoundedIcon />, path: teacherPath("/games") },
          { id: "resources", label: LEARNING_RESOURCE_WORKSPACE_LABEL, icon: <FolderRoundedIcon />, path: teacherPath("/resources"), ...(RESOURCES_ENABLED ? {} : { badge: RESOURCES_COMING_SOON_BADGE }) },
        ],
      },
      {
        id: "classes",
        label: "Lớp học",
        tone: "teal",
        icon: <GroupsRoundedIcon />,
        children: [
          { id: "class-management", label: "Học sinh", icon: <SchoolRoundedIcon />, path: teacherPath("/homework/class") },
          { id: "student-groups", label: "Nhóm học sinh", icon: <GroupsRoundedIcon />, path: teacherPath("/homework/student-groups") },
          { id: "score", label: "Bảng điểm", icon: <FactCheckRoundedIcon />, path: teacherPath("/score") },
          { id: "reports", label: "Báo cáo lớp", icon: <BarChartRoundedIcon />, path: teacherPath("/reports") },
        ],
      },
      {
        id: "competition",
        label: "Thi đua & PET",
        tone: "orange",
        icon: <LeaderboardRoundedIcon />,
        // Three tabs of one page.
        children: [
          { id: "leaderboard", label: "Bảng xếp hạng", icon: <LeaderboardRoundedIcon />, path: teacherPath("/leaderboard") },
          { id: "xp-detail", label: "Chi tiết XP", icon: <BoltRoundedIcon />, path: `${teacherPath("/leaderboard")}?view=detail` },
          { id: "class-pets", label: "PET của lớp", icon: <PetsRoundedIcon />, path: PET_PATH },
        ],
      },
      {
        id: "talk",
        label: "Trao đổi",
        tone: "pink",
        icon: <ForumRoundedIcon />,
        children: [
          { id: "discussion", label: "Thảo luận", icon: <ForumRoundedIcon />, path: teacherPath("/discussion") },
          { id: "messages", label: CHAT_ENTRY_LABEL, icon: <ChatRoundedIcon />, path: teacherPath("/messages") },
        ],
      },
      {
        id: "timekeeping",
        label: "Chấm công",
        tone: "green",
        icon: <FingerprintRoundedIcon />,
        children: [
          { id: "timekeeping-today", label: "Chấm công hôm nay", icon: <FingerprintRoundedIcon />, path: teacherPath("/timekeeping") },
          { id: "timekeeping-timesheet", label: "Công của tôi", icon: <CalendarViewMonthRoundedIcon />, path: teacherPath("/timekeeping/timesheet") },
          { id: "timekeeping-requests", label: "Đơn từ", icon: <FileText />, path: teacherPath("/timekeeping/requests") },
        ],
      },
    ],
  },
  { label: "Trợ giúp", items: [{ id: "help", label: "Hướng dẫn", tone: "indigo", icon: <HelpOutlineRoundedIcon />, path: teacherPath("/help") }] },
];

const lmsMobileDockItems: Array<ErgMobileDockItem<LmsMobileSection>> = [
  { id: "home", label: "Hôm nay", path: teacherPath("/"), icon: TodayRoundedIcon },
  { id: "calendar", label: "Lịch", path: teacherPath("/calendar"), icon: CalendarMonthRoundedIcon },
  { id: "learning", label: "Học tập", path: teacherPath("/learning"), icon: SchoolRoundedIcon },
  { id: "inbox", label: "Hộp thư", path: teacherPath("/notifications"), icon: InboxRoundedIcon },
  { id: "timekeeping", label: "Chấm công", path: teacherPath("/timekeeping"), icon: FingerprintRoundedIcon },
  // Opens the function sheet in LmsMobileShell; never permission-gated here, the sheet filters its own entries.
  { id: "all", label: "Tất cả", path: teacherPath("/account"), icon: AppsRoundedIcon, opensSheet: true },
];

export function visibleLmsDockItems(canAccess: (path: string) => boolean): Array<ErgMobileDockItem<LmsMobileSection>> {
  return lmsMobileDockItems.filter((item) => item.opensSheet || canAccess(item.path));
}

export type LmsMobileMoreItem = ErgSheetTileItem & { group: "Hằng ngày" | "Bài tập" | "Lớp học" };

/** "Tất cả" tiles: every screen the dock does not already open. */
export const lmsMobileMoreItems: LmsMobileMoreItem[] = [
  { group: "Hằng ngày", icon: <EventAvailableRoundedIcon />, label: "Điểm danh", path: teacherPath("/attendance") },
  { group: "Hằng ngày", icon: <MenuBookRoundedIcon />, label: "Sổ đầu bài", path: teacherPath("/class-log") },
  { group: "Hằng ngày", icon: <CalendarViewMonthRoundedIcon />, label: "Công của tôi", path: teacherPath("/timekeeping/timesheet") },
  { group: "Hằng ngày", icon: <FileText />, label: "Đơn từ", path: teacherPath("/timekeeping/requests") },
  { group: "Hằng ngày", icon: <FlagRoundedIcon />, label: "Tin bị báo cáo", path: teacherPath("/reported-messages") },
  { group: "Hằng ngày", icon: <VisibilityRoundedIcon />, label: "Xem như học sinh", path: STUDENT_PREVIEW_PATH },
  { group: "Bài tập", icon: <AddTaskRoundedIcon />, label: "Giao bài", path: teacherPath("/homework/assign") },
  { group: "Bài tập", icon: <AssignmentRoundedIcon />, label: "Bài đã giao", path: teacherPath("/homework") },
  { group: "Bài tập", icon: <LibraryBooksRoundedIcon />, label: "Kho luyện tập", path: teacherPath("/homework/exercise-bank") },
  { group: "Bài tập", icon: <DesktopWindowsRoundedIcon />, label: "Đề thực hành Office", path: teacherPath("/homework/office-exams") },
  { group: "Bài tập", icon: <SportsEsportsRoundedIcon />, label: "Trò chơi", path: teacherPath("/games") },
  ...resourcesEntry.map(({ label, path }) => ({ group: "Bài tập" as const, icon: <FolderRoundedIcon />, label, path })),
  { group: "Lớp học", icon: <SchoolRoundedIcon />, label: "Học sinh", path: teacherPath("/homework/class") },
  { group: "Lớp học", icon: <GroupsRoundedIcon />, label: "Nhóm học sinh", path: teacherPath("/homework/student-groups") },
  { group: "Lớp học", icon: <FactCheckRoundedIcon />, label: "Bảng điểm", path: teacherPath("/score") },
  { group: "Lớp học", icon: <BarChartRoundedIcon />, label: "Báo cáo lớp", path: teacherPath("/reports") },
  { group: "Lớp học", icon: <LeaderboardRoundedIcon />, label: "Thi đua", path: teacherPath("/leaderboard") },
  { group: "Lớp học", icon: <PetsRoundedIcon />, label: "PET của lớp", path: PET_PATH },
  { group: "Lớp học", icon: <ForumRoundedIcon />, label: "Thảo luận", path: teacherPath("/discussion") },
  { group: "Lớp học", icon: <ChatRoundedIcon />, label: CHAT_ENTRY_LABEL, path: teacherPath("/messages") },
];

function matchesWorkspacePath(pathname: string, canonicalPath: string) {
  const legacyPath = canonicalPath.replace(/^\/teacher(?=\/|$)/, "") || "/";
  return [canonicalPath, legacyPath].some((candidate) => pathname === candidate || pathname.startsWith(`${candidate}/`));
}

export function resolveSection(pathname: string): LmsSection {
  if (pathname === "/" || pathname === "/teacher" || pathname === "/home" || pathname === "/dashboard" || pathname === teacherPath("/home") || pathname === teacherPath("/dashboard")) return "home";
  return lmsNavItems.find((item) => matchesWorkspacePath(pathname, item.path))?.id ?? "homework";
}

/** Dock tab to light: every screen lights the tab it belongs to, the ones only the sheet opens light "Tất cả". */
export function resolveLmsMobileSection(pathname: string): LmsMobileSection | null {
  if (["/", "/home", "/dashboard", teacherPath("/"), teacherPath("/home"), teacherPath("/dashboard")].includes(pathname)) return "home";
  const sections: Array<[LmsMobileSection, string[]]> = [
    ["calendar", ["/calendar", "/attendance", "/class-log"]],
    ["learning", ["/learning", "/homework", "/games", "/score", "/reports", "/leaderboard", "/xp-detail", "/resources"]],
    ["inbox", ["/notifications", "/messages", "/discussion"]],
    ["timekeeping", ["/timekeeping"]],
    ["all", ["/account", "/profile", "/help", "/reported-messages"]],
  ];
  return sections.find(([, paths]) => paths.some((path) => matchesWorkspacePath(pathname, teacherPath(path))))?.[0] ?? null;
}

const MOBILE_TITLES: Array<[string, string]> = [
  ["/homework/assign", "Giao bài"],
  ["/homework/exercise-bank", "Kho luyện tập"],
  ["/homework/office-exams", "Đề thực hành Office"],
  ["/games", "Trò chơi"],
  ["/messages", CHAT_ENTRY_LABEL],
  ["/homework/progress", "Tiến độ học tập"],
  ["/homework/student-groups", "Nhóm học sinh"],
  ["/homework/class", "Học sinh"],
  ["/attendance", "Điểm danh"],
  ["/timekeeping/timesheet", "Công của tôi"],
  ["/reports", "Báo cáo lớp"],
  ["/reported-messages", "Tin bị báo cáo"],
  ["/notifications/compose", "Gửi thông báo"],
  ["/notifications", "Hộp thư"],
  ["/account", "Tài khoản"],
  ["/profile", "Hồ sơ"],
  ["/help", "Hướng dẫn"],
  // Last: it prefixes the /homework/* screens above.
  ["/homework", "Bài đã giao"],
];

/** Top-bar title on mobile: specific screen name first, then the dock label on the tab's own page, then the menu label. */
export function resolveMobileTitle(pathname: string, section: LmsMobileSection | null, sectionLabel: string) {
  const specific = MOBILE_TITLES.find(([path]) => matchesWorkspacePath(pathname, teacherPath(path)));
  if (specific) return specific[1];
  return lmsMobileDockItems.find((item) => item.id === section && item.path === pathname)?.label ?? sectionLabel;
}
