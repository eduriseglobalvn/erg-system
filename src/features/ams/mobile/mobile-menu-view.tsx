import Avatar from "@mui/material/Avatar";
import Typography from "@mui/material/Typography";

import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileRow, useGo } from "@/features/ams/mobile/mobile-ui";
import { useMobileUser } from "@/features/ams/mobile/use-mobile-user";
import { logoutAccount } from "@/platform/auth/api/auth-storage";
import { logoutStudentSession } from "@/platform/auth/api/student-auth-storage";

const GROUPS: Array<{ label: string; items: Array<{ label: string; path: string; needs?: "canManageMovements" | "canReportIncident" | "canRunAudit" }> }> = [
  {
    label: "Làm tại trường",
    items: [
      { label: "Kiểm kê", path: "/ams/m/audit", needs: "canRunAudit" },
      { label: "Thu hồi, luân chuyển, đổi vị trí", path: "/ams/m/move", needs: "canManageMovements" },
      { label: "Ghi sự cố, ghi bảo trì", path: "/ams/m/scan", needs: "canReportIncident" },
    ],
  },
  { label: "Tra cứu", items: [{ label: "Tìm tài sản", path: "/ams/m/search" }] },
  {
    label: "Cá nhân",
    items: [
      { label: "Chấm công, đơn từ, bảng công", path: "/ams/timekeeping" },
      { label: "Đồng bộ và dữ liệu trong máy", path: "/ams/m/sync" },
    ],
  },
];

export function MobileMenuView() {
  const go = useGo();
  const user = useMobileUser();
  const access = useAmsAccess();
  const groups = GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.needs || access[item.needs]) })).filter((group) => group.items.length > 0);
  const signOut = () => {
    logoutStudentSession();
    logoutAccount();
    window.location.reload();
  };
  return (
    <>
      <MobileTopBar leading={<Avatar sx={{ bgcolor: "primary.main", height: 40, width: 40 }}>{user.initials}</Avatar>} subtitle={user.email} title={user.name} />
      {groups.map((g) => (
        <MobileCard key={g.label} title={g.label}>
          {g.items.map((i) => (
            <MobileRow key={i.path} onClick={() => go(i.path)} title={i.label} />
          ))}
        </MobileCard>
      ))}
      <MobileCard>
        <MobileRow onClick={signOut} title="Đăng xuất" />
      </MobileCard>
      <Typography align="center" color="text.secondary" variant="caption">Giá mua, khấu hao, hợp đồng, phân quyền chỉ có trên bản desktop.</Typography>
    </>
  );
}
