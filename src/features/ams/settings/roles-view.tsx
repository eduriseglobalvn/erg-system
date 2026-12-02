import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgDataTableShell, ErgStatusChip, ErgTable } from "@/components/erg-mui";
import { useAmsRoleUsers } from "@/features/ams/api/ams-query";
import type { AmsRoleUser } from "@/features/ams/api/ams-types";
import { AmsCard, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { TruncatedName } from "@/features/ams/schools/schools-common";
import { cellTone, ROLE_MATRIX } from "@/features/ams/settings/roles-matrix";

const ROLE_LABEL: Record<AmsRoleUser["role"], string> = { admin: "Admin", manager: "Quản lý", it_staff: "Nhân viên IT" };

export function RolesView() {
  const query = useAmsRoleUsers();
  return (
    <AmsPageFrame crumb="Nhân sự" description="Tài khoản là tài khoản LMS. Ở đây chỉ gán vai trò cổng tài sản và trường được phân" title="Người dùng & quyền">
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
        <AmsCard padded={false} subtitle="Quyền kiểm ở máy chủ cho từng thao tác, không chỉ ẩn nút trên màn hình" title="Ma trận quyền">
          <ErgDataTableShell>
            <ErgTable>
              <TableHead>
                <TableRow>
                  <TableCell>Việc</TableCell>
                  <TableCell>Admin</TableCell>
                  <TableCell>Quản lý</TableCell>
                  <TableCell>Nhân viên IT</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ROLE_MATRIX.map(([label, ...cells]) => (
                  <TableRow key={label}>
                    <TableCell>{label}</TableCell>
                    {cells.map((c, i) => (
                      <TableCell key={i}><ErgStatusChip dot={false} label={c} tone={cellTone(c)} /></TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </ErgTable>
          </ErgDataTableShell>
        </AmsCard>
      </Box>
    </AmsPageFrame>
  );
}
