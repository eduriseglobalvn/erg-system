const Y = "Có";
const N = "Không";

/** [action, admin, manager, it_staff]. Mirrors ams.read / manage / delete / finance / admin as granted to each role. */
export const ROLE_MATRIX: ReadonlyArray<readonly [string, string, string, string]> = [
  ["Xem tài sản, quét QR", Y, Y, Y],
  ["Xem giá mua, khấu hao, báo cáo tài chính", Y, Y, N],
  ["Chốt kỳ khấu hao, Google Sheets & xuất file", Y, Y, N],
  ["Thêm, sửa tài sản; nhập lô mua; sửa hàng loạt", Y, Y, Y],
  ["In tem QR, ghép tem", Y, Y, Y],
  ["Bàn giao, luân chuyển, thu hồi", Y, Y, Y],
  ["Nhập máy đang dùng", Y, Y, Y],
  ["Báo sự cố, ghi kết quả sửa", Y, Y, Y],
  ["Kiểm kê trên điện thoại, áp dụng chênh lệch", Y, Y, Y],
  ["Xoá (tài sản nhập nhầm, lô, phiếu)", Y, Y, N],
  ["Chấm công", Y, Y, Y],
  ["Danh mục & quy tắc, mẫu biên bản", Y, N, N],
  ["Người dùng & quyền", Y, N, N],
  ["Nhật ký hoạt động", Y, N, N],
];

export const cellTone = (v: string): "success" | "neutral" | "warning" => (v === Y ? "success" : v === N ? "neutral" : "warning");
