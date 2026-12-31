import { useState } from "react";
import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgButton, ErgConfirmDialog, ErgDataTableShell, ErgMetricStrip, ErgStatusChip, ErgTable, ErgTextField } from "@/components/erg-mui";
import { todayInput } from "@/domain/formatters/format-date";
import { useAmsCloseDepreciationMutation, useAmsDepreciation } from "@/features/ams/api/ams-query";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { TruncatedName } from "@/features/ams/schools/schools-common";
import { formatVnd } from "@/features/ams/utils/ams-format";

const monthLabel = (period: string) => `${period.slice(5, 7)}/${period.slice(0, 4)}`;

export function DepreciationView() {
  const [period, setPeriod] = useState(() => todayInput().slice(0, 7));
  const [confirming, setConfirming] = useState(false);
  const query = useAmsDepreciation(period);
  const { canCloseDepreciation } = useAmsAccess();
  const close = useAmsCloseDepreciationMutation();
  const closed = query.data?.summary.closed ?? false;
  return (
    <AmsPageFrame
      actions={
        canCloseDepreciation ? (
          <ErgButton disabled={!query.data || closed} onClick={() => setConfirming(true)} variant="contained">
            Chốt sổ tháng {period.slice(5, 7)}
          </ErgButton>
        ) : undefined
      }
      crumb="Tài chính"
      description="Khấu hao đường thẳng theo tháng"
      title="Khấu hao & báo cáo"
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 2, mb: 2 }}>
        <ErgTextField
          compact
          label="Kỳ khấu hao"
          onChange={(e) => e.target.value && setPeriod(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ maxWidth: 200 }}
          type="month"
          value={period}
        />
        {query.data ? <ErgStatusChip label={closed ? "Đã chốt" : "Chưa chốt"} tone={closed ? "success" : "warning"} /> : null}
      </Box>
      <AmsQueryState empty={{ title: "Chưa có dữ liệu khấu hao" }} query={query}>
        {({ summary, rows }) => (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <ErgMetricStrip
              items={[
                { label: "Nguyên giá", value: formatVnd(summary.totalCost) },
                { label: "Đã khấu hao", value: formatVnd(summary.accumulated) },
                { label: "Giá trị còn lại", value: formatVnd(summary.bookValue) },
                { label: `Trích tháng ${monthLabel(summary.period)}`, value: formatVnd(summary.thisMonth) },
              ]}
            />
            <ErgDataTableShell>
              <ErgTable>
                <TableHead>
                  <TableRow>
                    <TableCell>Mã</TableCell>
                    <TableCell>Loại</TableCell>
                    <TableCell>Nơi đặt</TableCell>
                    <TableCell align="right">Nguyên giá</TableCell>
                    <TableCell align="right">Trích / tháng</TableCell>
                    <TableCell align="right">Đã khấu hao</TableCell>
                    <TableCell align="right">Còn lại</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.assetId}>
                      <TableCell sx={{ fontFamily: "monospace" }}>{r.assetCode}</TableCell>
                      <TableCell>{r.categoryName}</TableCell>
                      <TableCell sx={{ maxWidth: 220 }}><TruncatedName name={r.schoolName ?? "Kho"} variant="body2" /></TableCell>
                      <TableCell align="right">{formatVnd(r.cost)}</TableCell>
                      <TableCell align="right">{formatVnd(r.monthly)}</TableCell>
                      <TableCell align="right">{formatVnd(r.accumulated)}</TableCell>
                      <TableCell align="right">{formatVnd(r.bookValue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </ErgTable>
            </ErgDataTableShell>
          </Box>
        )}
      </AmsQueryState>
      <ErgConfirmDialog
        confirmLabel="Chốt sổ"
        description="Sau khi chốt, số liệu tháng này được khoá để kế toán đối chiếu."
        loading={close.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => close.mutate(period, { onSettled: () => setConfirming(false) })}
        open={confirming}
        title={`Chốt sổ tháng ${monthLabel(period)}?`}
      />
    </AmsPageFrame>
  );
}
