import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";

import { ErgDataTableShell, ErgTable, ErgTextField } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsActivityLog } from "@/features/ams/api/ams-query";
import type { AmsActivityLogFilter } from "@/features/ams/api/ams-types";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { TruncatedName } from "@/features/ams/schools/schools-common";

const field = { flex: "1 1 160px", maxWidth: 240, minWidth: 0 } as const;
const shrink = { inputLabel: { shrink: true } } as const;

/** Admin-only trail of who changed what in AMS. Filters are applied by the server. */
export function ActivityLogView() {
  const [filter, setFilter] = useState<AmsActivityLogFilter>({ page: 0, size: 25 });
  const query = useAmsActivityLog(filter);
  const patch = (p: Partial<AmsActivityLogFilter>) => setFilter((f) => ({ ...f, ...p, page: 0 }));

  const toolbar = (
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, p: 2 }}>
      <ErgTextField label="Người thực hiện" onChange={(e) => patch({ actor: e.target.value || undefined })} size="small" sx={field} value={filter.actor ?? ""} />
      <ErgTextField label="Từ ngày" onChange={(e) => patch({ from: e.target.value || undefined })} size="small" slotProps={shrink} sx={field} type="date" value={filter.from ?? ""} />
      <ErgTextField label="Đến ngày" onChange={(e) => patch({ to: e.target.value || undefined })} size="small" slotProps={shrink} sx={field} type="date" value={filter.to ?? ""} />
    </Box>
  );

  return (
    <AmsPageFrame crumb="Hệ thống" description="Mọi thay đổi trong cổng tài sản, chỉ quản trị viên xem được" title="Nhật ký hoạt động">
      <ErgDataTableShell scrollLabel="Nhật ký hoạt động" toolbar={toolbar}>
        <AmsQueryState empty={{ title: "Chưa có hoạt động phù hợp", description: "Thử đổi người thực hiện hoặc khoảng ngày." }} query={query}>
          {(page) => (
            <>
              <ErgTable size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Thời gian</TableCell>
                    <TableCell>Người thực hiện</TableCell>
                    <TableCell>Hành động</TableCell>
                    <TableCell>Đối tượng</TableCell>
                    <TableCell>Nội dung</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {page.items.map((e) => (
                    <TableRow hover key={e.id}>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTimeVi(e.at)}</TableCell>
                      <TableCell sx={{ maxWidth: 200 }}><TruncatedName name={e.actorName} variant="body2" /></TableCell>
                      <TableCell>{e.action}</TableCell>
                      <TableCell>{e.targetType} · {e.targetId}</TableCell>
                      <TableCell sx={{ maxWidth: 360 }}><TruncatedName name={e.summary} variant="body2" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </ErgTable>
              <TablePagination
                component="div"
                count={page.total}
                labelRowsPerPage="Số dòng"
                onPageChange={(_, p) => setFilter((f) => ({ ...f, page: p }))}
                onRowsPerPageChange={(e) => setFilter((f) => ({ ...f, size: Number(e.target.value), page: 0 }))}
                page={filter.page ?? 0}
                rowsPerPage={filter.size ?? 25}
                rowsPerPageOptions={[25, 50, 100]}
              />
            </>
          )}
        </AmsQueryState>
      </ErgDataTableShell>
    </AmsPageFrame>
  );
}
