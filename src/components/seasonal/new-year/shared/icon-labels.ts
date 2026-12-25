/** Menu labels that have a Tet drawing; every theme draws the same names. */
const LABELS = {
  home: "Trang chủ|Tổng quan",
  calendar: "Lịch giảng dạy|Lịch dạy|Lịch",
  bell: "Thông báo",
  school: "Quản lý trường học|Danh sách trường|Trường học",
  content: "Nội dung|Tài nguyên",
  note: "Báo giảng|Đơn từ|Duyệt đơn",
  chat: "Thảo luận",
  support: "Hỗ trợ|Hỗ trợ IT|Hỗ trợ giáo viên|Giáo viên phụ trách",
  rank: "Thi đua|Rank",
  practice: "Tự ôn",
  staff: "Nhân sự|Người học theo khối/lớp|Tài khoản nhân sự",
  clock: "Chấm công|Cấu hình chấm công|Nhật ký hoạt động|Nhật ký truy cập|Nhật ký hệ thống|Hôm nay",
  lock: "Quyền & nhật ký|Vai trò & quyền",
  homework: "Hoạt động học tập|Danh sách hoạt động|Ngân hàng bài tập|Bài tập|Học tập",
  scores: "Bảng điểm|Bảng điểm lớp|Điểm số",
  attendance: "Điểm danh & KCT|Điểm danh|Công của tôi|Bảng công",
  classlog: "Sổ đầu bài",
  game: "Trò chơi",
  mail: "Hộp thư",
  send: "Gửi thông báo",
  report: "Báo cáo lớp học|Giám sát đào tạo",
  xp: "Chi tiết XP",
  books: "Bài tập & tài liệu|Cấu trúc môn học|Công tiết dạy|Chuẩn học liệu",
  question: "Ngân hàng câu hỏi|Kiểm tra & câu hỏi",
  plug: "Tích hợp|Kết nối hệ thống ngoài",
  help: "Hướng dẫn",
  shop: "Cửa hàng",
  settings: "Tài khoản & cài đặt",
  signout: "Đăng xuất",
} as const;

export type NewYearIconName = keyof typeof LABELS;

export const NEW_YEAR_LABELS: Record<string, NewYearIconName> = Object.fromEntries(
  Object.entries(LABELS).flatMap(([name, labels]) => labels.split("|").map((label) => [label, name as NewYearIconName] as const)),
);
