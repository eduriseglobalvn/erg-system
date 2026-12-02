import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";

import type { AmsAsset } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue } from "@/features/ams/components/ams-ui";
import { formatVnd } from "@/features/ams/utils/ams-format";

/** Straight-line figures derived from cost, category months and the book value the API returns. */
export function AssetDepreciationTab({ asset, months }: { asset: AmsAsset; months: number | null }) {
  const { cost, bookValue } = asset;
  const accumulated = cost != null && bookValue != null ? cost - bookValue : null;
  const pct = cost && accumulated != null ? Math.min(100, Math.round((accumulated / cost) * 100)) : 0;
  return (
    <AmsCard subtitle="Đường thẳng theo tháng, bắt đầu từ tháng sau ngày đưa vào sử dụng" title="Khấu hao">
      <AmsKeyValue label="Nguyên giá" value={formatVnd(cost)} />
      <AmsKeyValue label="Thời gian khấu hao" value={months ? `${months} tháng` : "—"} />
      <AmsKeyValue label="Mỗi tháng" value={cost != null && months ? formatVnd(Math.round(cost / months)) : "—"} />
      <AmsKeyValue label="Đã khấu hao" value={formatVnd(accumulated)} />
      <AmsKeyValue label="Còn lại" value={formatVnd(bookValue)} />
      <LinearProgress aria-label="Tỷ lệ đã khấu hao" sx={{ mt: 1.5 }} value={pct} variant="determinate" />
      <Typography color="text.secondary" variant="caption">Đã khấu hao {pct}%</Typography>
    </AmsCard>
  );
}
