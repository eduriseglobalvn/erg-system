import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgMetricStrip, type ErgMetricItem } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsDashboard } from "@/features/ams/api/ams-query";
import type { AmsDashboard } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { formatVnd } from "@/features/ams/utils/ams-format";

function metrics(d: AmsDashboard, canSeeTotals: boolean): ErgMetricItem[] {
  const items: ErgMetricItem[] = [
    { label: "Đang quản lý", value: d.assetTotal },
    { label: "Đang ở trường", value: d.deployed },
    { label: "Trong kho", value: d.inStock },
    { label: "Cần xử lý", value: d.openIncidents, hint: `${d.inRepair} đang sửa` },
  ];
  if (canSeeTotals) {
    items.push({ label: "Đã đầu tư", value: formatVnd(d.cost), hint: "Nguyên giá tài sản đang có" });
    items.push({ label: "Giá trị còn lại", value: formatVnd(d.bookValue) });
  }
  return items;
}

const percent = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0);

/** What the three counts leave out, so the bars always add up to the total. */
const elsewhere = (d: AmsDashboard) => d.assetTotal - d.deployed - d.inStock - d.inRepair;

function StatusBar({ label, value, total }: { label: string; value: number; total: number }) {
  return (
    <Box sx={{ mb: 1.5 }}>
      <AmsKeyValue label={label} value={value} />
      <LinearProgress aria-label={label} value={percent(value, total)} variant="determinate" />
    </Box>
  );
}

export function DashboardView() {
  const query = useAmsDashboard();
  const { canManageMovements, canSeeTotals } = useAmsAccess();
  const navigate = useNavigate();
  return (
    <AmsPageFrame
      actions={canManageMovements ? <ErgButton onClick={() => void navigate({ to: "/ams/handover/new" })} variant="contained">Bàn giao cho trường</ErgButton> : undefined}
      crumb="Tổng quan"
      description="Số liệu tài sản CNTT theo thời gian thực"
      title="Bảng điều khiển"
    >
      <AmsQueryState query={query}>
        {(d) => (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <ErgMetricStrip items={metrics(d, canSeeTotals)} />
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" } }}>
              <AmsCard subtitle={`${d.assetTotal} tài sản`} title="Tình trạng tài sản">
                <StatusBar label="Đang ở trường" total={d.assetTotal} value={d.deployed} />
                <StatusBar label="Trong kho" total={d.assetTotal} value={d.inStock} />
                <StatusBar label="Đang sửa chữa" total={d.assetTotal} value={d.inRepair} />
                {elsewhere(d) > 0 ? <StatusBar label="Cho mượn, mất hoặc thanh lý" total={d.assetTotal} value={elsewhere(d)} /> : null}
              </AmsCard>
              <AmsCard subtitle={`${d.schoolsOnboarded}/${d.schoolsTotal} trường đã nghiệm thu`} title="Tiến độ đưa trường vào sổ">
                <LinearProgress aria-label="Tiến độ trường" value={percent(d.schoolsOnboarded, d.schoolsTotal)} variant="determinate" />
              </AmsCard>
            </Box>
            <AmsCard title="Hoạt động gần đây">
              {d.recentEvents.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có hoạt động nào</Typography> : null}
              {d.recentEvents.map((e) => (
                <Box key={e.id} sx={{ py: 0.75 }}>
                  <Typography noWrap title={e.title} variant="body2">{e.title}</Typography>
                  <Typography color="text.secondary" variant="caption">{e.actorName} · {formatDateTimeVi(e.at) || "—"}</Typography>
                </Box>
              ))}
            </AmsCard>
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
