import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";

import { ErgDataTableShell, ErgMetricStrip, ErgTable } from "@/components/erg-mui";
import { useAmsInvestment } from "@/features/ams/api/ams-query";
import type { AmsInvestment, AmsInvestmentLine } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { TruncatedName } from "@/features/ams/schools/schools-common";
import { formatVnd } from "@/features/ams/utils/ams-format";

/** "3 năm 2 tháng" for a number of months; "—" without one. */
export function paybackLabel(months: number | null): string {
  if (months == null) return "—";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest} tháng`;
  return rest === 0 ? `${years} năm` : `${years} năm ${rest} tháng`;
}

function MoneyCells({ line }: { line: AmsInvestmentLine }) {
  return (
    <>
      <TableCell align="right">{line.assetCount}</TableCell>
      <TableCell align="right">{formatVnd(line.cost)}</TableCell>
      <TableCell align="right">{formatVnd(line.accumulated)}</TableCell>
      <TableCell align="right">{formatVnd(line.bookValue)}</TableCell>
      <TableCell align="right">{line.repairCost > 0 ? formatVnd(line.repairCost) : "—"}</TableCell>
    </>
  );
}

function SchoolTable({ data }: { data: AmsInvestment }) {
  const navigate = useNavigate();
  return (
    <AmsCard padded={false} subtitle="Bấm vào một trường để xem phòng máy, hợp đồng và sự cố của trường đó" title="Theo trường">
      <ErgDataTableShell scrollLabel="Đầu tư theo trường">
        <ErgTable sx={{ "& th, & td": { whiteSpace: "nowrap" } }}>
          <TableHead>
            <TableRow>
              <TableCell>Trường</TableCell>
              <TableCell align="right">Thiết bị</TableCell>
              <TableCell align="right">Đã đầu tư</TableCell>
              <TableCell align="right">Đã khấu hao</TableCell>
              <TableCell align="right">Còn lại</TableCell>
              <TableCell align="right">Chi phí sửa</TableCell>
              <TableCell align="right">Thu mỗi tháng</TableCell>
              <TableCell align="right">Hoàn vốn sau</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.schools.map((s) => (
              <TableRow hover key={s.schoolId} onClick={() => void navigate({ to: "/ams/schools/$schoolId", params: { schoolId: s.schoolId } })} sx={{ cursor: "pointer" }}>
                <TableCell sx={{ maxWidth: 260 }}><TruncatedName name={s.schoolName} variant="body2" /></TableCell>
                <MoneyCells line={s.figures} />
                <TableCell align="right">{s.monthlyFee > 0 ? formatVnd(s.monthlyFee) : "—"}</TableCell>
                <TableCell align="right">{paybackLabel(s.paybackMonths)}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell>Trong kho</TableCell>
              <MoneyCells line={data.stock} />
              <TableCell align="right">—</TableCell>
              <TableCell align="right">—</TableCell>
            </TableRow>
            <TableRow sx={{ "& td": { fontWeight: "fontWeightBold" } }}>
              <TableCell>Tổng</TableCell>
              <MoneyCells line={data.total} />
              <TableCell align="right">{data.monthlyFee > 0 ? formatVnd(data.monthlyFee) : "—"}</TableCell>
              <TableCell align="right" />
            </TableRow>
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
    </AmsCard>
  );
}

export function InvestmentView() {
  const query = useAmsInvestment();
  return (
    <AmsPageFrame
      crumb="Tài chính"
      description="Tiền đã bỏ ra mua thiết bị cho từng trường, đã khấu hao bao nhiêu, tốn bao nhiêu tiền sửa và hợp đồng thu về mỗi tháng"
      title="Đầu tư theo trường"
    >
      <AmsQueryState query={query}>
        {(d) => (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <ErgMetricStrip
              items={[
                { label: "Đã đầu tư", value: formatVnd(d.total.cost), hint: `${d.total.assetCount} thiết bị đang có` },
                { label: "Đã khấu hao", value: formatVnd(d.total.accumulated) },
                { label: "Giá trị còn lại", value: formatVnd(d.total.bookValue) },
                { label: "Chi phí sửa chữa", value: formatVnd(d.total.repairCost) },
                { label: "Thu mỗi tháng", value: formatVnd(d.monthlyFee), hint: "Hợp đồng đang hiệu lực" },
              ]}
            />
            {d.total.uncostedCount > 0 ? (
              <Alert severity="warning">
                Còn {d.total.uncostedCount} thiết bị chưa nhập giá mua nên chưa tính vào các con số trên. Vào Danh sách tài sản, chọn máy rồi bấm Sửa hàng loạt để nhập giá.
              </Alert>
            ) : null}
            <SchoolTable data={d} />
            <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 2fr) minmax(0, 1fr)" } }}>
              <AmsCard padded={false} title="Theo loại thiết bị">
                <ErgDataTableShell scrollLabel="Đầu tư theo loại thiết bị">
                  <ErgTable size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Loại</TableCell>
                        <TableCell align="right">Thiết bị</TableCell>
                        <TableCell align="right">Đã đầu tư</TableCell>
                        <TableCell align="right">Còn lại</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.categories.map((c) => (
                        <TableRow key={c.categoryId}>
                          <TableCell>{c.categoryName ?? "—"}</TableCell>
                          <TableCell align="right">{c.figures.assetCount}</TableCell>
                          <TableCell align="right">{formatVnd(c.figures.cost)}</TableCell>
                          <TableCell align="right">{formatVnd(c.figures.bookValue)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </ErgTable>
                </ErgDataTableShell>
              </AmsCard>
              <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
                <AmsCard subtitle="Tính cả máy đã mất, thanh lý, bán" title="Tiền mua theo năm">
                  {d.years.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có máy nào có giá và ngày mua.</Typography> : null}
                  {d.years.map((y) => <AmsKeyValue key={y.year} label={`${y.year} · ${y.assetCount} thiết bị`} value={formatVnd(y.cost)} />)}
                </AmsCard>
                <AmsCard subtitle="Mất, thanh lý hoặc đã bán" title="Đã rời sổ">
                  <AmsKeyValue label="Số thiết bị" value={d.disposed.assetCount} />
                  <AmsKeyValue label="Nguyên giá" value={formatVnd(d.disposed.cost)} />
                  <AmsKeyValue label="Giá trị chưa khấu hao hết" value={formatVnd(d.disposed.bookValue)} />
                </AmsCard>
              </Box>
            </Box>
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
