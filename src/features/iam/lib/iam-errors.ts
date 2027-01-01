import { isForbiddenError, rateLimitMessage } from "@/lib/api-client/errors";

/** Vietnamese text for each stable error code of the access console API. */
const IAM_ERROR_TEXT: Record<string, string> = {
  ROLE_LOCKED: "Vai trò này bị khoá, không ai sửa được.",
  ROLE_VERSION_CONFLICT: "Vai trò vừa được người khác sửa. Tải lại bản mới rồi chỉnh lại.",
  ROLE_IN_USE: "Còn lượt cấp quyền đang dùng vai trò này. Thu hồi hết các lượt cấp đó rồi mới xoá được.",
  SCOPE_NOT_ALLOWED_FOR_ROLE: "Vai trò này không cấp được ở loại phạm vi đã chọn. Chọn phạm vi khác.",
  SCOPE_NOT_FOUND: "Không tìm thấy phạm vi đã chọn trong tổ chức. Chọn lại trung tâm, trường hoặc lớp.",
  EXPIRY_REQUIRED_FOR_EXTERNAL: "Đây là tài khoản ngoài tổ chức nên phải có ngày hết hạn.",
  WRITE_ROLE_FOR_EXTERNAL: "Vai trò này có việc thêm, sửa hoặc xoá mà người nhận là tài khoản ngoài tổ chức.",
  GRANT_EXCEEDS_OWN_ACCESS: "Vai trò này có việc mà chính bạn chưa được làm, nên bạn không cấp được.",
  EXCLUSIVE_ROLE_CONFLICT: "Vai trò này không giữ kèm vai trò khác. Thu hồi vai trò đang có trước khi cấp.",
  DUPLICATE_GRANT: "Người hoặc nhóm này đã có đúng vai trò và phạm vi đó.",
  LAST_ADMIN: "Đây là người cuối cùng có toàn quyền, không thu hồi được. Cấp cho người khác trước.",
  // Sent by the backend on top of the codes in the written contract.
  ROLE_NOT_CUSTOM: "Chỉ xoá được vai trò tự tạo.",
  ROLE_NOT_BUILT_IN: "Chỉ vai trò có sẵn mới khôi phục được mặc định.",
  ROLE_LABEL_TAKEN: "Đã có vai trò tên này. Đặt tên khác.",
  UNKNOWN_ACTION: "Danh mục quyền vừa thay đổi. Tải lại trang rồi chỉnh lại.",
  SCOPE_TYPE_INVALID: "Loại phạm vi không hợp lệ. Chọn lại phạm vi.",
  EXPIRY_IN_PAST: "Ngày hết hạn phải sau hôm nay.",
  SELF_GRANT_NOT_ALLOWED: "Bạn không tự đổi quyền của chính mình được. Nhờ một quản trị viên khác.",
  GRANT_NOT_EDITABLE: "Lượt cấp này không đổi thời hạn được. Thu hồi rồi cấp lại với thời hạn mới.",
  GROUP_NAME_TAKEN: "Đã có nhóm tên này. Đặt tên khác.",
  ROLE_NOT_FOR_GROUPS: "Giáo viên và Học sinh phải cấp cho từng người, không cấp qua nhóm.",
  ROLE_HELD_BY_EXTERNAL:
    "Vai trò này đang có tài khoản ngoài tổ chức giữ nên chỉ được xem. Thu hồi của họ trước rồi mới bật được việc thêm, sửa, xoá.",
  NETWORK_ERROR: "Mạng yếu hoặc mất kết nối, thao tác chưa gửi được. Vui lòng thử lại.",
  REQUEST_TIMEOUT: "Mạng yếu hoặc mất kết nối, thao tác chưa gửi được. Vui lòng thử lại.",
};

export const iamErrorCode = (error: unknown) => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : "";
};

export function iamErrorText(error: unknown): string {
  const known = IAM_ERROR_TEXT[iamErrorCode(error)];
  if (known) return known;
  if (isForbiddenError(error)) return "Bạn không có quyền thực hiện thao tác này.";
  return rateLimitMessage(error) || "Thao tác không thành công. Vui lòng thử lại.";
}
