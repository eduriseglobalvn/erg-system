import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgDataTableShell, ErgStatusChip, ErgTable, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsMovements } from "@/features/ams/api/ams-query";
import type { AmsMovement } from "@/features/ams/api/ams-types";
import { AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { dateOrDash, TruncatedName } from "@/features/ams/schools/schools-common";
import { movementKindLabel, movementStatusLabel, type AmsTone } from "@/features/ams/utils/ams-format";

const STATUS_TONE: Record<AmsMovement["status"], AmsTone> = {
  draft: "neutral",
  pending_approval: "warning",
  approved: "info",
  installing: "info",
  signed: "success",
  cancelled: "error",
};
const KINDS: AmsMovement["kind"][] = ["handover", "recall", "transfer", "lend"];

type Filter = "all" | AmsMovement["kind"];

export function MovementList() {
  const query = useAmsMovements();
  const { canManage } = useAmsAccess();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  return (
    <AmsPageFrame
      actions={canManage ? <ErgButton onClick={() => void navigate({ to: "/ams/handover/new" })} variant="contained">Tạo phiếu bàn giao</ErgButton> : undefined}
      crumb="Vận hành"
      description="Mọi lần thiết bị đổi chỗ đều có một phiếu; phiếu đã ký sinh biên bản"
      title="Cấp phát & thu hồi"
    >
      <AmsQueryState empty={{ title: "Chưa có phiếu nào" }} query={query}>
        {(movements) => {
          const count = (f: Filter) => (f === "all" ? movements.length : movements.filter((m) => m.kind === f).length);
          const rows = filter === "all" ? movements : movements.filter((m) => m.kind === filter);
          return (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Tabs onChange={(_, v: Filter) => setFilter(v)} scrollButtons={false} sx={ergChipTabsSx} value={filter} variant="scrollable">
                <Tab label={`Tất cả ${count("all")}`} value="all" />
                {KINDS.map((k) => <Tab key={k} label={`${movementKindLabel(k)} ${count(k)}`} value={k} />)}
              </Tabs>
              <ErgDataTableShell>
                <ErgTable>
                  <TableHead>
                    <TableRow>
                      <TableCell>Mã phiếu</TableCell>
                      <TableCell>Loại</TableCell>
                      <TableCell>Từ</TableCell>
                      <TableCell>Đến</TableCell>
                      <TableCell align="right">Thiết bị</TableCell>
                      <TableCell>Ngày tạo</TableCell>
                      <TableCell>Trạng thái</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell sx={{ fontFamily: "monospace" }}>{m.code}</TableCell>
                        <TableCell>{movementKindLabel(m.kind)}</TableCell>
                        <TableCell sx={{ maxWidth: 200 }}><TruncatedName name={m.fromLabel} variant="body2" /></TableCell>
                        <TableCell sx={{ maxWidth: 240 }}><TruncatedName name={m.toLabel} variant="body2" /></TableCell>
                        <TableCell align="right">{m.assetCount}</TableCell>
                        <TableCell>{dateOrDash(m.createdAt)}</TableCell>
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
