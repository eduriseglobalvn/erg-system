import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadPeerLocks, setPeerLock, type ChatPeerLock } from "../api/chat-api";

const ABOVE: Record<string, string> = { SCHOOL: "Nhà trường đang khoá", TENANT: "Quản trị đang khoá toàn hệ thống" };

function useLocks(admin: boolean, enabled = true, portal: GraphQlPortal = admin ? "lcms" : "lms") {
  const queryClient = useQueryClient();
  const locks = useQuery({ enabled, queryFn: ({ signal }) => loadPeerLocks(portal, admin, signal), queryKey: chatKeys.peerLocks(admin) });
  const change = useMutation({
    // One after another: a teacher has a handful of classes.
    mutationFn: async ({ rows, locked }: { rows: ChatPeerLock[]; locked: boolean }) => {
      for (const row of rows) await setPeerLock(portal, row.scope, row.scopeId, locked);
    },
    // Also after a failure: some of the rows may have changed.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["chat", "peerLocks"] }),
  });
  return { locks, change };
}

type Change = ReturnType<typeof useLocks>["change"];

/** On = students may message each other. */
function LockRow({ row, title, change }: { row: ChatPeerLock; title: string; change: Change }) {
  const above = row.lockedAbove ? ABOVE[row.lockedAbove] : "";
  const note = above || (row.locked
    ? `Đang khoá${row.lockedByName ? ` · ${row.lockedByName}` : ""}${row.lockedAt ? ` · ${formatDateTimeVi(row.lockedAt)}` : ""}`
    : "Học sinh nhắn được trong phòng lớp và nhóm");
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, px: 2, py: 1.25 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{title}</Typography>
        <Typography color={above || row.locked ? "error" : "text.secondary"} component="p" variant="caption">{note}</Typography>
      </Box>
      <Switch
        checked={!row.locked && !above} disabled={Boolean(above) || change.isPending}
        onChange={(event) => change.mutate({ rows: [row], locked: !event.target.checked })}
        slotProps={{ input: { "aria-label": `Cho học sinh nhắn trong phòng lớp và nhóm: ${title}` } }}
      />
    </Box>
  );
}

const cardSx = { border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, "& > * + *": { borderTop: 1, borderColor: "divider" } };

const HINT = "Khi khoá, học sinh không nhắn được trong phòng lớp và nhóm, nhưng vẫn nhắn riêng được cho giáo viên và IT. Tin riêng giữa học sinh luôn tắt.";

/** Who may also lock whole schools; the server asks the same. */
const LOCK_ADMIN = "elearning.manage";

/**
 * Teacher: one switch per class they teach, and one button per school for all of them. Someone who also runs the LMS
 * gets every school above that: their own classes alone left out the schools they do not teach in.
 */
export function TeacherChatLockDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { locks, change } = useLocks(false, open);
  const wide = useMyAccess().can(LOCK_ADMIN);
  const all = useLocks(true, open && wide, "lms");
  const everySchool = (wide && all.locks.data ? all.locks.data : []).filter((row) => row.scope === "SCHOOL");
  const mine = locks.data ?? [];
  const schools = [...new Set(mine.map((row) => row.schoolId ?? ""))].map((id) => ({ id, rows: mine.filter((row) => (row.schoolId ?? "") === id) }));
  return (
    <ErgDialog description={HINT} onClose={onClose} open={open} title={wide ? "Khoá chat" : "Khoá chat của lớp"}>
      {locks.isLoading ? <ContentPendingSkeleton /> : null}
      <Box sx={{ display: "grid", gap: 2 }}>
        {locks.isError ? <ErgErrorState action={<Button onClick={() => void locks.refetch()} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách lớp" /> : null}
        {locks.isSuccess && !schools.length && !wide ? <ErgEmptyState title="Bạn chưa dạy lớp nào." /> : null}
        {wide && all.locks.isError ? <ErgErrorState action={<Button onClick={() => void all.locks.refetch()} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách trường" /> : null}
        {everySchool.length ? (
          <Box>
            <Typography sx={{ pb: 1 }} variant="subtitle1">{`Khoá cả trường (${everySchool.length} trường)`}</Typography>
            <Box sx={cardSx}>{everySchool.map((row) => <LockRow change={all.change} key={row.scopeId} row={row} title={row.name} />)}</Box>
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
              <Box sx={cardSx}>{rows.map((row) => <LockRow change={change} key={row.scopeId} row={row} title={row.name} />)}</Box>
            </Box>
          );
        })}
      </Box>
    </ErgDialog>
  );
}

/** Admin: the whole system, each school, and the classes a teacher locked. */
export function AdminChatLocks() {
  const { locks, change } = useLocks(true);
  if (locks.isLoading) return <ContentPendingSkeleton />;
  if (locks.isError) return <ErgErrorState action={<Button onClick={() => void locks.refetch()} variant="outlined">Thử lại</Button>} description="Chỉ Quản trị và Phòng đào tạo khoá được chat. Nếu bạn có quyền, hãy kiểm tra mạng rồi thử lại." title="Không tải được cài đặt khoá chat" />;
  const rows = locks.data ?? [];
  const group = (scope: string) => rows.filter((row) => row.scope === scope);
  const classes = group("CLASS");
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", maxWidth: 720 }}>
      <Typography color="text.secondary" variant="body2">{HINT}</Typography>
      <Box sx={cardSx}>{group("TENANT").map((row) => <LockRow change={change} key="tenant" row={row} title="Toàn hệ thống" />)}</Box>
      <Typography component="h2" variant="subtitle1">Theo trường</Typography>
      <Box sx={cardSx}>{group("SCHOOL").map((row) => <LockRow change={change} key={row.scopeId} row={row} title={row.name} />)}</Box>
      {classes.length ? <>
        <Typography component="h2" variant="subtitle1">Lớp đang bị khoá</Typography>
        <Box sx={cardSx}>{classes.map((row) => <LockRow change={change} key={row.scopeId} row={row} title={[row.name, row.schoolName].filter(Boolean).join(" · ")} />)}</Box>
      </> : null}
    </Box>
  );
}
