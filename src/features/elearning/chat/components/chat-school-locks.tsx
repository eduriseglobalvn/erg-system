import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Switch from "@mui/material/Switch";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { ErgErrorState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { ErgDataTableShell, ErgTable, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ChatPeerLock } from "../api/chat-api";
import { LockRow } from "./chat-peer-locks";
import { LOCK_HINT, lockCardSx, usePeerLocks } from "./use-peer-locks";

const wide = { display: { xs: "none", md: "table-cell" } };

/** Admin: whether students may chat, for the whole system, per school, and per class of a school. */
export function ChatSchoolLocks() {
  const { locks, change } = usePeerLocks(true);
  const [school, setSchool] = useState<ChatPeerLock | null>(null);
  if (locks.isLoading) return <ContentPendingSkeleton />;
  if (!locks.data) return <ErgErrorState action={<Button onClick={() => void locks.refetch()} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách khoá chat" />;
  const system = locks.data.find((row) => row.scope === "TENANT");
  const schools = locks.data.filter((row) => row.scope === "SCHOOL");

  const status = (row: ChatPeerLock) => {
    const closed = row.locked || Boolean(row.lockedAbove);
    const by = row.lockedAbove ? "Đang khoá toàn hệ thống" : row.locked ? [row.lockedByName, formatDateTimeVi(row.lockedAt)].filter(Boolean).join(" · ") : "";
    return (
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <ErgStatusChip dot={false} label={closed ? "Đang khoá" : "Đang mở"} tone={closed ? "error" : "success"} />
        {by ? <Typography color="text.secondary" variant="caption">{by}</Typography> : null}
      </Box>
    );
  };
  const classes = (row: ChatPeerLock) => (
    <Typography component="span" variant="body2">
      {row.locked || row.lockedAbove ? `${row.classCount ?? 0} lớp` : `${row.lockedClassCount ?? 0} / ${row.classCount ?? 0} lớp`}
      {" · "}
      <Link aria-label={`Xem lớp của ${row.name}`} component="button" onClick={() => setSchool(row)} type="button" underline="hover" variant="body2">Xem lớp</Link>
    </Typography>
  );

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Typography color="text.secondary" variant="body2">{LOCK_HINT}</Typography>
      {system ? <Box sx={lockCardSx}><LockRow change={change} openNote="Tắt để khoá chat phòng lớp và nhóm của mọi trường" row={system} title="Toàn hệ thống" /></Box> : null}
      <ErgDataTableShell sx={{ borderRadius: `${t.radius.card}px` }} toolbar={<ErgTableToolbar title={`Theo trường · ${schools.length} trường`} />}>
        <ErgTable>
          <TableHead><TableRow><TableCell>Trường</TableCell><TableCell sx={wide}>Trạng thái</TableCell><TableCell sx={wide}>Lớp bị khoá riêng</TableCell><TableCell align="right">Cho nhắn</TableCell></TableRow></TableHead>
          <TableBody>
            {schools.map((row) => (
              <TableRow key={row.scopeId}>
                <TableCell>
                  <Typography variant="subtitle2">{row.name}</Typography>
                  <Box sx={{ display: { xs: "grid", md: "none" }, gap: 0.5, mt: 0.5 }}>{status(row)}{classes(row)}</Box>
                </TableCell>
                <TableCell sx={wide}>{status(row)}</TableCell>
                <TableCell sx={wide}>{classes(row)}</TableCell>
                <TableCell align="right">
                  <Switch
                    checked={!row.locked && !row.lockedAbove} color="success" disabled={Boolean(row.lockedAbove) || change.isPending}
                    onChange={(event) => change.mutate({ rows: [row], locked: !event.target.checked })}
                    slotProps={{ input: { "aria-label": `Cho học sinh nhắn trong phòng lớp và nhóm: ${row.name}` } }}
                  />
                </TableCell>
              </TableRow>
            ))}
            {schools.length ? null : <TableRow><TableCell colSpan={4}><Typography color="text.secondary" variant="body2">Chưa có trường nào đang có lớp.</Typography></TableCell></TableRow>}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
      <ErgDialog onClose={() => setSchool(null)} open={school !== null} title={school ? `Khoá chat từng lớp · ${school.name}` : ""}>
        {school ? <SchoolClasses schoolId={school.scopeId} /> : null}
      </ErgDialog>
    </Box>
  );
}

function SchoolClasses({ schoolId }: { schoolId: string }) {
  const { locks, change } = usePeerLocks(true, { schoolId });
  if (locks.isLoading) return <ContentPendingSkeleton />;
  if (!locks.data) return <Typography color="error" role="alert" variant="body2">Không tải được danh sách lớp.</Typography>;
  if (!locks.data.length) return <Typography color="text.secondary" variant="body2">Trường này chưa có lớp đang học.</Typography>;
  return <Box sx={lockCardSx}>{locks.data.map((row) => <LockRow change={change} key={row.scopeId} row={row} title={row.name} />)}</Box>;
}
