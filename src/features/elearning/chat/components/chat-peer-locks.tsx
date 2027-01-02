import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

import type { ChatPeerLock } from "../api/chat-api";
import { LOCK_ADMIN, LOCK_HINT, lockCardSx, usePeerLocks, type PeerLockChange } from "./use-peer-locks";

const ABOVE: Record<string, string> = { SCHOOL: "Nhà trường đang khoá", TENANT: "Quản trị đang khoá toàn hệ thống" };

/** On = students may message each other. */
export function LockRow({ row, title, change, openNote = "Học sinh nhắn được trong phòng lớp và nhóm" }: { row: ChatPeerLock; title: string; change: PeerLockChange; openNote?: string }) {
  const above = row.lockedAbove ? ABOVE[row.lockedAbove] : "";
  const note = above || (row.locked
    ? `Đang khoá${row.lockedByName ? ` · ${row.lockedByName}` : ""}${row.lockedAt ? ` · ${formatDateTimeVi(row.lockedAt)}` : ""}`
    : openNote);
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, px: 2, py: 1.25 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{title}</Typography>
        <Typography color={above || row.locked ? "error" : "text.secondary"} component="p" variant="caption">{note}</Typography>
      </Box>
      <Switch
        checked={!row.locked && !above} color="success" disabled={Boolean(above) || change.isPending}
        onChange={(event) => change.mutate({ rows: [row], locked: !event.target.checked })}
        slotProps={{ input: { "aria-label": `Cho học sinh nhắn trong phòng lớp và nhóm: ${title}` } }}
      />
    </Box>
  );
}

/**
 * Teacher: one switch per class they teach, and one button per school for all of them. Someone who also runs the LMS
 * gets every school above that: their own classes alone left out the schools they do not teach in.
 */
export function TeacherChatLockDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locks, change } = usePeerLocks(false, { enabled: open });
  const wide = useMyAccess().can(LOCK_ADMIN);
  const all = usePeerLocks(true, { enabled: open && wide, portal: "lms" });
  const everySchool = (wide && all.locks.data ? all.locks.data : []).filter((row) => row.scope === "SCHOOL");
  const mine = locks.data ?? [];
  const schools = [...new Set(mine.map((row) => row.schoolId ?? ""))].map((id) => ({ id, rows: mine.filter((row) => (row.schoolId ?? "") === id) }));
  return (
    <ErgDialog description={LOCK_HINT} onClose={onClose} open={open} title={wide ? "Khoá chat" : "Khoá chat của lớp"}>
      {locks.isLoading ? <ContentPendingSkeleton /> : null}
      <Box sx={{ display: "grid", gap: 2 }}>
        {locks.isError ? <ErgErrorState action={<Button onClick={() => void locks.refetch()} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách lớp" /> : null}
        {locks.isSuccess && !schools.length && !wide ? <ErgEmptyState title="Bạn chưa dạy lớp nào." /> : null}
        {wide && all.locks.isError ? <ErgErrorState action={<Button onClick={() => void all.locks.refetch()} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách trường" /> : null}
        {everySchool.length ? (
          <Box>
            <Typography sx={{ pb: 1 }} variant="subtitle1">{`Khoá cả trường (${everySchool.length} trường)`}</Typography>
            <Box sx={lockCardSx}>{everySchool.map((row) => <LockRow change={all.change} key={row.scopeId} row={row} title={row.name} />)}</Box>
          </Box>
        ) : null}
        {everySchool.length && schools.length ? <Typography variant="subtitle1">Lớp bạn dạy</Typography> : null}
        {schools.map(({ id, rows }) => {
          const anyOpen = rows.some((row) => !row.locked);
          return (
            <Box key={id}>
              <Box sx={{ alignItems: "center", display: "flex", gap: 1, pb: 1 }}>
                <Typography noWrap sx={{ flex: 1 }} variant="subtitle1">{rows[0].schoolName ?? "Lớp của tôi"}</Typography>
                {rows.length > 1 && !rows[0].lockedAbove ? (
                  <Button
                    disabled={change.isPending} onClick={() => change.mutate({ rows: rows.filter((row) => row.locked !== anyOpen), locked: anyOpen })}
                    size="small" variant="outlined"
                  >
                    {anyOpen ? "Khoá tất cả lớp" : "Mở tất cả lớp"}
                  </Button>
                ) : null}
              </Box>
              <Box sx={lockCardSx}>{rows.map((row) => <LockRow change={change} key={row.scopeId} row={row} title={row.name} />)}</Box>
            </Box>
          );
        })}
      </Box>
    </ErgDialog>
  );
}
