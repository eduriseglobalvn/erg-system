/** Menu labels that have a Tet drawing; every theme draws the same names. */
const LABELS = {
  home: "Trang chủ|Tổng quan|Hôm nay",
  calendar: "Lịch giảng dạy|Lịch dạy|Lịch",
  bell: "Thông báo",
  school: "Trường & lớp|Danh sách trường|Trường học",
  content: "Tài nguyên|Giao bài",
  note: "Báo giảng|Đơn từ|Duyệt đơn",
  chat: "Trao đổi|Thảo luận|Tin nhắn|Quản lý chat",
  support: "Hỗ trợ|Hỗ trợ IT|Hỗ trợ giáo viên|Giáo viên phụ trách",
  rank: "Thi đua|Thi đua & PET|Bảng xếp hạng|Rank",
  practice: "Tự ôn|Chủ đề tự ôn",
  staff: "Lớp học|Học sinh|Xem như học sinh|Nhóm học sinh|Người học|Tài khoản nhân sự",
  clock: "Chấm công|Chấm công hôm nay|Nhật ký đăng nhập|Nhật ký hệ thống",
  lock: "Hệ thống|Quản lý truy cập",
  homework: "Bài đã giao|Bài tập|Học tập",
  scores: "Bảng điểm|Bảng điểm lớp|Điểm số",
  attendance: "Điểm danh|Công của tôi|Bảng công",
  classlog: "Sổ đầu bài",
  game: "Trò chơi",
  mail: "Hộp thư",
  flag: "Tin bị báo cáo",
  send: "Gửi thông báo",
  report: "Báo cáo lớp|Giám sát đào tạo",
  xp: "Chi tiết XP|Sự kiện",
  books: "Kho luyện tập|Đề thực hành Office|Cấu trúc môn học|Công tiết dạy",
  question: "Ngân hàng câu hỏi",
  plug: "Cấu hình chấm công",
  help: "Hướng dẫn",
  shop: "Cửa hàng|PET của lớp|PET học sinh",
  settings: "Tài khoản & cài đặt",
  signout: "Đăng xuất",
} as const;

export type NewYearIconName = keyof typeof LABELS;

export const NEW_YEAR_LABELS: Record<string, NewYearIconName> = Object.fromEntries(
  Object.entries(LABELS).flatMap(([name, labels]) => labels.split("|").map((label) => [label, name as NewYearIconName] as const)),
);
