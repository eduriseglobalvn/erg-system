import { ErgContentBand } from "@/components/erg-mui/erg-layout";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { AuditTrailWorkspace } from "@/features/audit/components/audit-trail-workspace";

/** Admin "Nhật ký hệ thống": who changed what, when, with what result. Needs `audit.read` (route matrix). */
export function AuditLogPage() {
  return (
    <ErgContentBand>
      <ErgPageHeader description="Thao tác thêm, sửa, xoá và đăng nhập, lọc theo người, thời gian, chức năng và kết quả. Hoạt động của học sinh mặc định được ẩn." title="Nhật ký hệ thống" />
      <AuditTrailWorkspace />
    </ErgContentBand>
  );
}
