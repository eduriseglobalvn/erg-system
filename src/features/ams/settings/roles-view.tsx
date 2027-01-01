import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgDataTableShell, ErgTable } from "@/components/erg-mui";
import { useAmsRoleUsers } from "@/features/ams/api/ams-query";
import type { AmsRoleUser } from "@/features/ams/api/ams-types";
import { AmsCard, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { TruncatedName } from "@/features/ams/schools/schools-common";

const ROLE_LABEL: Record<AmsRoleUser["role"], string> = { admin: "Admin", manager: "Quản lý", it_staff: "Nhân viên IT" };

export function RolesView() {
  const query = useAmsRoleUsers();
  const { canReadRoles } = useAmsAccess();
  const navigate = useNavigate();
  return (
    <AmsPageFrame
      // Which role may do what is set in one place for every portal, so this page keeps no table of its own.
      actions={canReadRoles ? <ErgButton onClick={() => void navigate({ href: "/admin/access?tab=roles" })} variant="contained">Xem và sửa quyền từng vai trò</ErgButton> : undefined}
      crumb="Nhân sự"
      description="Tài khoản là tài khoản LMS. Vai trò và quyền từng thao tác quản lý ở «Quản lý truy cập»"
      title="Người dùng & quyền"
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <AmsCard padded={false} title="Người có quyền vào cổng">
          <AmsQueryState empty={{ title: "Chưa có người dùng nào" }} query={query}>
            {(users) => (
              <ErgDataTableShell>
                <ErgTable>
                  <TableHead>
                    <TableRow>
                      <TableCell>Nhân viên</TableCell>
                      <TableCell>Vai trò</TableCell>
                      <TableCell>Trường được phân</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell sx={{ maxWidth: 240 }}><TruncatedName name={u.name} variant="body2" /></TableCell>
                        <TableCell>{ROLE_LABEL[u.role]}</TableCell>
                        <TableCell sx={{ maxWidth: 320 }}><TruncatedName name={u.schoolNames.join(", ") || "Tất cả"} variant="body2" /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </ErgTable>
              </ErgDataTableShell>
            )}
          </AmsQueryState>
        </AmsCard>
      </Box>
    </AmsPageFrame>
  );
}
