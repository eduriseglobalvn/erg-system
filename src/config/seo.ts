/** Canonical address for every page: lcms.erg.edu.vn and other old hosts must not become their own search result. */
export const SITE_ORIGIN = "https://lms.erg.edu.vn";

export const ERG_ASSETS = {
  // The logo is served from the site itself (192 px, 54 KB, precached). The media copy
  // (media.erg.edu.vn/logo/pwa.png) is 1.2 MB, half of a first page load, for a 40 px image and a tab icon.
  logo: "/android-chrome-192x192.png",
  mobileLogo: "/android-chrome-192x192.png",
  favicon: "/android-chrome-192x192.png",
  appleTouchIcon: "/apple-touch-icon.png",
  ogImage: "https://media.erg.edu.vn/logo/og-image.jpg",
};

// Keep in step with the static copy in index.html, which is what link previews and non-JS crawlers read.
export const SITE_SEO = {
  title: "ERG LMS – Ôn luyện MOS & IC3 trực tuyến | Trung tâm ERG",
  shortName: "ERG LMS",
  description: "Hệ thống ôn luyện và thi thử MOS, IC3 GS6, IC3 Spark trực tuyến của Trung tâm Ngoại ngữ - Tin học ERG. Đăng nhập bằng tài khoản do ERG hoặc nhà trường cấp.",
  keywords: [
    "ERG LMS",
    "đăng nhập LMS ERG",
    "ôn thi IC3 GS6 online",
    "luyện thi IC3 Spark",
    "kiểm tra tin học trực tuyến",
    "ôn tập MOS online",
    "hệ thống học tập học sinh ERG",
    "học tin học trực tuyến",
  ],
  ogImage: ERG_ASSETS.ogImage,
  ogImageAlt: "Trung tâm Ngoại ngữ - Tin học ERG",
};

/** Only these are public; everything else sits behind sign-in and must stay out of search results. */
const INDEXABLE_PATHS = new Set(["/", "/login"]);

/** Tab titles by path. A path without a row takes its closest parent's title. */
const PAGE_TITLES: Record<string, string> = {
  "/access-denied": "Không có quyền truy cập",
  "/copy-code": "Sao chép mã xác minh",
  "/onboarding": "Thiết lập tài khoản",

  "/student": "Học sinh",

  "/teacher": "Giáo viên",
  "/teacher/home": "Hôm nay",
  "/teacher/dashboard": "Tổng quan",
  "/teacher/attendance": "Điểm danh",
  "/teacher/calendar": "Lịch dạy",
  "/teacher/class-log": "Sổ đầu bài",
  "/teacher/score": "Bảng điểm",
  "/teacher/homework": "Bài đã giao",
  "/teacher/homework/assign": "Giao bài",
  "/teacher/homework/exercise-bank": "Kho luyện tập",
  "/teacher/homework/office-exams": "Đề thực hành Office",
  "/teacher/games": "Trò chơi",
  "/teacher/homework/progress": "Tiến độ bài tập",
  "/teacher/homework/student-groups": "Nhóm học sinh",
  "/teacher/reports": "Báo cáo lớp",
  "/teacher/resources": "Tài nguyên",
  "/teacher/timekeeping": "Chấm công",
  "/teacher/timekeeping/requests": "Đơn từ",
  "/teacher/timekeeping/timesheet": "Công của tôi",
  "/teacher/account": "Tài khoản",
  "/teacher/account/login-logs": "Nhật ký đăng nhập",

  "/admin": "Quản trị",
  "/admin/calendar": "Lịch giảng dạy",
  "/admin/schools": "Trường & lớp",
  "/admin/schools/list": "Danh sách trường",
  "/admin/schools/academic-years": "Năm học & học kỳ",
  "/admin/schools/class-teachers": "Giáo viên phụ trách",
  "/admin/schools/students": "Người học",
  "/admin/schools/reports": "Giám sát đào tạo",
  "/admin/schools/scores": "Bảng điểm lớp",
  "/admin/schools/assessments": "Kiểm tra & câu hỏi",
  "/admin/schools/audit-log": "Nhật ký hoạt động",
  "/admin/content": "Nội dung",
  "/admin/content/structure": "Cấu trúc môn học",
  "/admin/content/quiz-bank": "Bài tập",
  "/admin/content/quiz-editor": "Soạn bài tập",
  "/admin/content/resources": "Tài nguyên",
  "/admin/training/lesson-reports": "Sổ đầu bài",
  "/admin/support": "Hỗ trợ",
  "/admin/employees": "Tài khoản nhân sự",
  "/admin/employees/access-logs": "Nhật ký đăng nhập",
  "/admin/employees/timekeeping": "Chấm công",
  "/admin/employees/timesheet": "Bảng công",
  "/admin/employees/teaching-hours": "Công tiết dạy",
  "/admin/employees/teacher-absence": "Duyệt đơn",
  "/admin/employees/timekeeping-settings": "Cấu hình chấm công",
  "/admin/access": "Quản lý truy cập",
  "/admin/settings": "Cài đặt",
  "/admin/settings/roles": "Vai trò & quyền",
  "/admin/settings/permissions": "Vai trò & quyền",
  "/admin/settings/audit-log": "Nhật ký hệ thống",
  "/admin/integrations": "Tích hợp",
  "/admin/integrations/learning-standards": "Chuẩn học liệu",
  "/admin/integrations/enterprise-connectors": "Kết nối hệ thống ngoài",
};

/** The same page under /admin, /teacher and /student (and /profile at the root). */
const SHARED_PAGE_TITLES: Record<string, string> = {
  "/help": "Hướng dẫn",
  "/profile": "Hồ sơ",
  "/notifications": "Hộp thư",
  "/notifications/compose": "Soạn thông báo",
  "/discussion": "Thảo luận",
  "/leaderboard": "Thi đua",
  "/self-practice": "Chủ đề tự ôn",
  "/learning-outcomes": "Chuẩn đầu ra",
  "/question-types": "Demo dạng câu hỏi",
  "/exams/portable": "Bài thi ngoại tuyến",
  "/downloads/desktop": "Tải ứng dụng máy tính",
};

function pageTitle(pathname: string) {
  for (let path = pathname.replace(/\/+$/, ""); path; path = path.slice(0, path.lastIndexOf("/"))) {
    const title = PAGE_TITLES[path] ?? SHARED_PAGE_TITLES[path.replace(/^\/(admin|teacher|student)(?=\/)/, "")];
    if (title) return title;
  }
  return undefined;
}

export const formatPageTitle = (page: string) => `${page} | ${SITE_SEO.shortName}`;

export function getSeoForLocation(pathname: string) {
  const page = pageTitle(pathname);
  return {
    ...SITE_SEO,
    title: page ? formatPageTitle(page) : SITE_SEO.title,
    indexable: INDEXABLE_PATHS.has(pathname.replace(/\/+$/, "") || "/"),
  };
}
