import type { AuditEntry } from "@/features/audit/types/audit-types";
import { getRoleMeta, ROLE_DISPLAY_CATALOG } from "@/platform/auth/permissions/role-display-catalog";

/**
 * Vietnamese names of the action codes seen most often. REST codes are built from the route
 * (`notification-campaigns.send`), GraphQL ones are the mutation name (`feedPet`); a code without a label shows as is.
 */
const ACTION_LABEL: Record<string, string> = {
  "auth.login.success": "Đăng nhập thành công",
  "auth.login.failed": "Đăng nhập thất bại",
  "lms.games.rooms.join.create": "Vào phòng trò chơi",
  "lms.games.rooms.create": "Tạo phòng trò chơi",
  approveLessonLogWeek: "Phòng đào tạo xác nhận sổ đầu bài",
  approveSchoolStudent: "Duyệt học sinh vào lớp",
  archiveSchoolClass: "Lưu trữ lớp",
  archiveSchoolStudent: "Lưu trữ học sinh",
  askTeacherAboutQuestion: "Hỏi giáo viên về câu hỏi",
  bulkEnrollSchoolStudents: "Xếp lớp hàng loạt",
  buyPetEgg: "Mua trứng PET",
  buyPetItem: "Mua vật phẩm PET",
  chatMarkRead: "Đọc tin nhắn",
  chatSend: "Gửi tin nhắn",
  choosePet: "Chọn PET",
  confirmLessonLogWeek: "Xác nhận sổ đầu bài tuần",
  createSchoolClass: "Tạo lớp",
  createSchoolStudent: "Tạo học sinh",
  createStudentDiscussion: "Đăng bài thảo luận",
  declineLessonLogReopen: "Từ chối yêu cầu sửa sổ đầu bài",
  deleteGradebookScore: "Xoá điểm",
  enrollSchoolStudent: "Xếp học sinh vào lớp",
  feedPet: "Cho PET ăn",
  importSchoolStudents: "Nhập danh sách học sinh",
  incubatePetEgg: "Ấp trứng PET",
  markStudentAnnouncementRead: "Đọc thông báo",
  markStudentQuestionThreadRead: "Đọc trả lời của giáo viên",
  openPetEgg: "Mở trứng PET",
  rejectSchoolStudent: "Từ chối học sinh vào lớp",
  reopenLessonLogWeek: "Mở lại sổ đầu bài đã khoá",
  replyStudentDiscussion: "Trả lời thảo luận",
  requestLessonLogReopen: "Xin sửa sổ đầu bài đã khoá",
  saveAttendanceAndLog: "Lưu điểm danh và sổ đầu bài",
  selectFrame: "Đổi khung ảnh đại diện",
  setMyLeaderboardHidden: "Ẩn/hiện mình trên bảng xếp hạng",
  setMyTheme: "Đổi giao diện",
  setSchoolTeacherClasses: "Phân công giáo viên cho lớp",
  setStudentDiscussionReaction: "Thả cảm xúc bài thảo luận",
  updateLessonLogEntry: "Sửa sổ đầu bài",
  updateSchoolClass: "Sửa lớp",
  updateSchoolStudent: "Sửa học sinh",
  upsertAttendance: "Điểm danh",
  upsertGradebookScore: "Nhập điểm",
  wearPetItems: "Đổi trang phục PET",
};

export const auditActionLabel = (action: string) => ACTION_LABEL[action] ?? action;

/** `resourceType` is the first route segment in capitals, or GRAPHQL for every mutation. */
const RESOURCE_LABEL: Record<string, string> = {
  GRAPHQL: "Thao tác trong ứng dụng",
  SCHOOL: "Trường học",
  TENANT: "Tổ chức",
  USER: "Tài khoản",
};

export const auditResourceLabel = (type?: string) => (type ? RESOURCE_LABEL[type.toUpperCase()] ?? type : "-");

export type AuditGroup = "admin" | "login" | "student";

const strings = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);

/** The backend stores the actor's roles (writes) or the portal (sign-ins) in `details`; that is all the list has to tell a student from staff. */
export function auditGroup(entry: Pick<AuditEntry, "action" | "details">): AuditGroup {
  const who = [...strings(entry.details.roles), typeof entry.details.portal === "string" ? entry.details.portal : ""].join(" ");
  if (/learner|student/i.test(who)) return "student";
  return entry.action.startsWith("auth.") ? "login" : "admin";
}

/** Highest role of the actor (catalog order), "" when the event carries none. */
export function auditActorRole(entry: Pick<AuditEntry, "details">) {
  const roles = strings(entry.details.roles);
  const top = Object.keys(ROLE_DISPLAY_CATALOG).find((known) => roles.some((role) => role.trim().toLowerCase() === known)) ?? roles[0];
  return top ? getRoleMeta(top).label : "";
}
