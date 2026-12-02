import { useState } from "react";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import LinearProgress from "@mui/material/LinearProgress";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Typography from "@mui/material/Typography";
import PrintIcon from "@mui/icons-material/Print";
import { useParams } from "@tanstack/react-router";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsAssets, useAmsPrintJob } from "@/features/ams/api/ams-query";
import type { AmsPrintJob } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { buildLabelCells } from "@/features/ams/labels/print-cells";
import { PrintSheet } from "@/features/ams/labels/print-sheet";

const ORDERS: Array<{ value: AmsPrintJob["order"]; title: string; hint: string }> = [
  { value: "seat", title: "Theo chỗ lắp: phòng → số máy", hint: "Cầm cuộn tem đi dọc dãy bàn là dán được" },
  { value: "code", title: "Theo mã tài sản", hint: "PC trước, màn hình sau. Hợp khi dán tại kho lúc còn trong thùng" },
  { value: "serial", title: "Theo thứ tự serial trong lô", hint: "Khớp với thứ tự thùng nhà cung cấp giao" },
];
const OPTIONS = ["In tem ngăn đầu mỗi dãy bàn", 'In dòng nhỏ "dán vào Máy 01" ở mép tem, xé bỏ sau khi dán', "Máy và màn hình cùng số nằm cạnh nhau", "In thêm 5% tem dự phòng (tem trắng, gán sau)"];

function JobBody({ job }: { job: AmsPrintJob }) {
  const [order, setOrder] = useState(job.order);
  const [options, setOptions] = useState([true, true, true, true]);
  const assets = useAmsAssets({ size: 200 });
  const { cells, separatorCount } = buildLabelCells((assets.data?.items ?? []).slice(0, job.labelCount), order, options[0]);
  const progress = job.labelCount ? Math.round((job.pairedCount / job.labelCount) * 100) : 0;
  const matched = Math.max(job.pairedCount - job.damagedCount, 0);
  return (
    <AmsPageFrame
      actions={<ErgButton leadingIcon={<PrintIcon />} onClick={() => window.print()}>{`In ${job.labelCount} tem + ${separatorCount} tem ngăn`}</ErgButton>}
      crumb={`Tem QR / Lượt in ${job.code}`}
      description="In theo thứ tự lắp để dán không phải tìm"
      title={job.title}
    >
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1fr 2fr 1fr" } }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <AmsCard title="Thứ tự in">
            <RadioGroup onChange={(e) => setOrder(e.target.value as AmsPrintJob["order"])} value={order}>
              {ORDERS.map((o) => (
                <FormControlLabel control={<Radio />} key={o.value} label={<><Typography variant="subtitle2">{o.title}</Typography><Typography color="text.secondary" variant="caption">{o.hint}</Typography></>} value={o.value} />
              ))}
            </RadioGroup>
          </AmsCard>
          <AmsCard title="Giúp dán đúng">
            {OPTIONS.map((label, i) => (
              <FormControlLabel control={<Checkbox checked={options[i]} onChange={() => setOptions(options.map((v, j) => (j === i ? !v : v)))} />} key={label} label={label} sx={{ display: "flex" }} />
            ))}
          </AmsCard>
        </Box>
        <AmsCard subtitle="A4 đề can 65 tem · 38×21 mm" title="Xem trước tờ 1">
          <AmsQueryState empty={{ title: "Chưa có tem để xem trước" }} query={assets}>
            <PrintSheet cells={cells.slice(0, 30)} />
          </AmsQueryState>
        </AmsCard>
        <AmsCard title="Tiến độ lượt này">
          <AmsKeyValue label="Đã in" value={job.printedAt ? formatDateTimeVi(job.printedAt) : "Chưa in"} />
          <AmsKeyValue label="Đã dán và đối chiếu" value={`${job.pairedCount}/${job.labelCount}`} />
          <LinearProgress sx={{ my: 1 }} value={progress} variant="determinate" />
          <AmsKeyValue label="Khớp ngay" value={<ErgStatusChip label={String(matched)} tone="success" />} />
          <AmsKeyValue label="Tem hỏng, cần in lại" value={<ErgStatusChip label={String(job.damagedCount)} tone="error" />} />
          <ErgButton disabled={job.damagedCount === 0} onClick={() => window.print()} sx={{ mt: 1.5 }} variant="outlined">{`In lại ${job.damagedCount} tem hỏng`}</ErgButton>
        </AmsCard>
      </Box>
    </AmsPageFrame>
  );
}

export function PrintJobView() {
  const { jobId = "" } = useParams({ strict: false });
  const query = useAmsPrintJob(jobId);
  return <AmsQueryState query={query}>{(job) => <JobBody job={job} />}</AmsQueryState>;
}
