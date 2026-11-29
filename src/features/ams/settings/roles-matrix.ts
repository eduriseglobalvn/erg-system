const Y = "Có";
const N = "Không";

/** [action, admin, manager, it_staff] - read-only copy of design D18. */
export const ROLE_MATRIX: ReadonlyArray<readonly [string, string, string, string]> = [
  ["Xem tài sản, quét QR", Y, Y, "Trường được phân + kho"],
  ["Xem giá mua, khấu hao", Y, Y, N],
  ["Nhập lô mua, sửa giá", Y, "Nhập; sửa giá cần Admin", N],
  ["Sửa thông tin kỹ thuật (serial, cấu hình)", Y, Y, Y],
  ["In tem QR", Y, Y, Y],
  ["Lập đợt bàn giao cho trường", Y, Y, "Lập, chờ duyệt"],
  ["Duyệt bàn giao, luân chuyển, thu hồi", Y, Y, N],
  ["Lắp máy, quét vào phòng, lấy chữ ký", Y, Y, Y],
  ["Đổi vị trí trong cùng phòng", Y, Y, Y],
  ["Báo sự cố", Y, Y, Y],
  ["Nhận việc, ghi kết quả sửa, chi phí", Y, Y, "Việc của mình"],
  ["Duyệt chi phí sửa trên 500.000đ", Y, Y, N],
  ["Kiểm kê trên điện thoại", Y, Y, "Phòng được giao"],
  ["Áp dụng chênh lệch kiểm kê vào sổ", Y, Y, N],
  ["Thanh lý, bán, đánh dấu thất lạc", Y, "Đề nghị", N],
  ["Hợp đồng", Y, Y, "Xem, không thấy tiền"],
  ["Báo cáo, xuất Excel, Google Sheets", Y, "Xem và xuất", "Xuất không có giá"],
  ["Chấm công", "Tất cả", "Duyệt nhóm mình", "Của mình"],
  ["Phân quyền, danh mục, mẫu biên bản", Y, N, N],
  ["Xoá tài sản nhập nhầm", "Trong 24 giờ, có nhật ký", N, N],
];

export const cellTone = (v: string): "success" | "neutral" | "warning" => (v === Y ? "success" : v === N ? "neutral" : "warning");
