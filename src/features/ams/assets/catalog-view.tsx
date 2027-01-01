import { useState } from "react";
import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDataTableShell, ErgStatusChip, ErgTable } from "@/components/erg-mui";
import { CategoryDialog } from "@/features/ams/assets/category-dialog";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { useAmsCategories } from "@/features/ams/api/ams-query";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { assetStatusLabel, assetStatusTone } from "@/features/ams/utils/ams-format";
import type { AmsCategory, AssetStatus } from "@/features/ams/api/ams-types";

const STATUS_HINT: Record<AssetStatus, string> = {
  in_stock: "Sẵn sàng, chưa giao ai",
  deployed: "Ở trường hoặc nhân viên giữ",
  in_repair: "Có sự cố đang xử lý",
  lent: "Đang cho mượn",
  lost: "Kiểm kê không thấy",
  retired: "Ra khỏi sổ, giữ lịch sử",
};

/** D19: kinds of equipment (editable) plus the money and operation rules (still fixed text). */
export function CatalogView() {
  const query = useAmsCategories();
  const { canManageSettings } = useAmsAccess();
  /** undefined: closed; null: new kind. */
  const [editing, setEditing] = useState<AmsCategory | null | undefined>(undefined);
  return (
    <AmsPageFrame
      actions={canManageSettings ? <ErgButton onClick={() => setEditing(null)} variant="contained">Thêm loại thiết bị</ErgButton> : undefined}
      crumb="Hệ thống"
      description="Chỉ Admin sửa. Thêm loại mới cho máy in, camera, UPS... Số tháng khấu hao mới áp dụng cho các kỳ chưa chốt"
      title="Danh mục & quy tắc"
    >
      {editing !== undefined ? <CategoryDialog category={editing} key={editing?.id ?? "new"} onClose={() => setEditing(undefined)} /> : null}
      <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
        <ErgDataTableShell scrollLabel="Loại tài sản">
          <AmsQueryState empty={{ title: "Chưa có loại tài sản" }} query={query}>
            {(rows) => (
              <ErgTable size="small">
                <TableHead><TableRow><TableCell>Loại</TableCell><TableCell>Tiền tố mã</TableCell><TableCell>Khấu hao mặc định</TableCell>{canManageSettings ? <TableCell /> : null}</TableRow></TableHead>
                <TableBody>
                  {rows.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell sx={{ maxWidth: 260 }}><Typography noWrap title={c.name} variant="body2">{c.name}</Typography></TableCell>
                      <TableCell>ERG-{c.code}-</TableCell>
                      <TableCell>{c.depreciationMonths} tháng</TableCell>
                      {canManageSettings ? <TableCell align="right"><ErgButton onClick={() => setEditing(c)} size="small" variant="text">Sửa</ErgButton></TableCell> : null}
                    </TableRow>
                  ))}
                </TableBody>
              </ErgTable>
            )}
          </AmsQueryState>
        </ErgDataTableShell>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" } }}>
          <AmsCard title="Quy tắc tiền">
            <AmsKeyValue label="Phương pháp khấu hao" value="Đường thẳng theo tháng" />
            <AmsKeyValue label="Bắt đầu tính từ" value="Tháng sau ngày đưa vào sử dụng" />
            <AmsKeyValue label="Ngừng tính" value="Sau tháng máy mất, thanh lý hoặc bán" />
            <AmsKeyValue label="Giá trị thu hồi cuối kỳ" value="0đ" />
            <AmsKeyValue label="Chi phí sửa cần duyệt" value="Trên 500.000đ" />
            <Typography color="warning.main" sx={{ mt: 1 }} variant="caption">Các con số này cần kế toán công ty xác nhận trước khi dùng thật; đây là mặc định đề xuất, không phải quy định thuế.</Typography>
          </AmsCard>
          <AmsCard title="Quy tắc vận hành">
            <AmsKeyValue label="Sự cố mới phải có người nhận trong" value="4 giờ làm việc" />
            <AmsKeyValue label="Nhắc bảo hành sắp hết trước" value="30 ngày" />
            <AmsKeyValue label="Nhắc hợp đồng sắp hết trước" value="90 ngày" />
            <AmsKeyValue label="Mượn quá số ngày này cần duyệt" value="14 ngày" />
            <AmsKeyValue label="Kiểm kê định kỳ" value="Cuối mỗi học kỳ" />
          </AmsCard>
          <AmsCard title="Trạng thái tài sản">
            {(Object.keys(STATUS_HINT) as AssetStatus[]).map((s) => (
              <Box key={s} sx={{ alignItems: "center", display: "flex", gap: 1.5, py: 0.5 }}>
                <ErgStatusChip label={assetStatusLabel(s)} tone={assetStatusTone(s)} />
                <Typography color="text.secondary" noWrap variant="caption">{STATUS_HINT[s]}</Typography>
              </Box>
            ))}
          </AmsCard>
        </Box>
      </Box>
    </AmsPageFrame>
  );
}
