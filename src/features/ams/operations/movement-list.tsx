import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgDataTableShell, ErgMetricStrip, ErgSearchField, ErgStatusChip, ErgTable, ergChipTabsSx } from "@/components/erg-mui";
import { todayInput } from "@/domain/formatters/format-date";
import { useAmsMovements } from "@/features/ams/api/ams-query";
import type { AmsMovement } from "@/features/ams/api/ams-types";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { dateOrDash, TruncatedName } from "@/features/ams/schools/schools-common";
import { movementStatusLabel, type AmsTone } from "@/features/ams/utils/ams-format";

const STATUS_TONE: Record<AmsMovement["status"], AmsTone> = {
  draft: "neutral",
  pending_approval: "warning",
  approved: "info",
  installing: "info",
  signed: "success",
  cancelled: "error",
};
// Design copy (D09): the tab/column wording differs from the shared kind labels.
const KIND_LABEL: Record<AmsMovement["kind"], string> = { handover: "Bàn giao", recall: "Thu hồi", transfer: "Luân chuyển", lend: "Mượn trả" };
const KINDS = Object.keys(KIND_LABEL) as AmsMovement["kind"][];

type Filter = "all" | "pending" | AmsMovement["kind"];

const matches = (m: AmsMovement, f: Filter) => (f === "all" ? true : f === "pending" ? m.status === "pending_approval" : m.kind === f);
const sumAssets = (list: AmsMovement[], kind: AmsMovement["kind"], month: string) =>
  list.filter((m) => m.kind === kind && m.createdAt.startsWith(month)).reduce((n, m) => n + m.assetCount, 0);

export function MovementList() {
  const query = useAmsMovements();
  const { canManageMovements } = useAmsAccess();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  return (
    <AmsPageFrame
      actions={canManageMovements ? <ErgButton onClick={() => void navigate({ to: "/ams/handover/new" })} variant="contained">Tạo phiếu bàn giao</ErgButton> : undefined}
      crumb="Vận hành"
      description="Mọi lần tài sản đổi chỗ hoặc đổi người giữ đều là một phiếu, có biên bản tự đánh số theo năm"
      title="Cấp phát & thu hồi"
    >
      <AmsQueryState empty={{ title: "Chưa có phiếu nào" }} query={query}>
        {(movements) => {
          const month = todayInput().slice(0, 7);
          const count = (f: Filter) => movements.filter((m) => matches(m, f)).length;
          const needle = q.trim().toLowerCase();
          const rows = movements.filter(
            (m) => matches(m, filter) && (!needle || [m.code, m.fromLabel, m.toLabel, m.createdByName].some((s) => s.toLowerCase().includes(needle))),
          );
          return (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <ErgMetricStrip
                items={[
                  { label: "Bàn giao tháng này", value: sumAssets(movements, "handover", month) },
                  { label: "Thu hồi tháng này", value: sumAssets(movements, "recall", month) },
                  { label: "Luân chuyển tháng này", value: sumAssets(movements, "transfer", month) },
                  { label: "Chờ duyệt", value: count("pending") },
                ]}
              />
              <Tabs onChange={(_, v: Filter) => setFilter(v)} scrollButtons={false} sx={ergChipTabsSx} value={filter} variant="scrollable">
                <Tab label={`Tất cả ${count("all")}`} value="all" />
                {KINDS.map((k) => <Tab key={k} label={`${KIND_LABEL[k]} ${count(k)}`} value={k} />)}
                <Tab label={`Chờ duyệt ${count("pending")}`} value="pending" />
              </Tabs>
              <ErgSearchField onChange={(e) => setQ(e.target.value)} placeholder="Tìm tài sản, trường, người" slotProps={{ htmlInput: { "aria-label": "Tìm tài sản, trường, người" } }} sx={{ maxWidth: 320 }} value={q} />
              <ErgDataTableShell footer={<Typography variant="body2">Hiển thị {rows.length} trong {movements.length} phiếu</Typography>}>
                <ErgTable>
                  <TableHead>
                    <TableRow>
                      <TableCell>Ngày, số phiếu</TableCell>
                      <TableCell>Loại</TableCell>
                      <TableCell>Tài sản</TableCell>
                      <TableCell>Từ</TableCell>
                      <TableCell>Đến</TableCell>
                      <TableCell>Người làm</TableCell>
                      <TableCell>Trạng thái</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <Typography variant="body2">{dateOrDash(m.createdAt)}</Typography>
                          <Typography color="text.secondary" sx={{ fontFamily: "monospace" }} variant="caption">{m.code}</Typography>
                        </TableCell>
                        <TableCell>{KIND_LABEL[m.kind]}</TableCell>
                        <TableCell>{m.assetCount} thiết bị</TableCell>
                        <TableCell sx={{ maxWidth: 200 }}><TruncatedName name={m.fromLabel} variant="body2" /></TableCell>
                        <TableCell sx={{ maxWidth: 240 }}><TruncatedName name={m.toLabel} variant="body2" /></TableCell>
                        <TableCell>{m.createdByName}</TableCell>
                        <TableCell><ErgStatusChip label={movementStatusLabel(m.status)} tone={STATUS_TONE[m.status]} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </ErgTable>
              </ErgDataTableShell>
            </Box>
          );
        }}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
