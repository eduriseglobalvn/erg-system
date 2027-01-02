import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgErrorState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgDataTableShell, ErgTable, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, liftLock, loadSanctions, type ChatSanction } from "../api/chat-api";
import { useActiveChatLocks } from "../api/staff-moderation-query";
import { refreshQuery } from "../realtime/refresh-query";
import { sanctionLabel } from "./admin-report-person";

const TONE: Record<string, "neutral" | "info" | "warning"> = { DISMISS: "neutral", REMIND: "info", LOCK: "warning" };
// On a phone the first column carries what these cells would say.
const wide = { display: { xs: "none", md: "table-cell" } };
const narrow = { display: { md: "none" } };
const shell = { borderRadius: `${t.radius.card}px` };

const place = ({ person }: ChatSanction) => [person.classLabel, person.schoolName].filter(Boolean).join(" · ");
const why = (row: ChatSanction) => [row.reason, row.offenceNo ? `lần ${row.offenceNo}` : ""].filter(Boolean).join(" · ");
const name = ({ person }: ChatSanction) => person.displayName || "Chưa có tên";

/** The students locked out now, and what was done lately: everyone for staff, the homeroom class for its teacher. */
export function ChatSanctions({ portal }: { portal: GraphQlPortal }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const locks = useActiveChatLocks(portal);
  const history = useQuery({ meta: { silent: true }, queryKey: chatKeys.sanctions(false), queryFn: ({ signal }) => loadSanctions(portal, false, signal) });
  const lift = useMutation({
    meta: { silent: true },
    mutationFn: (row: ChatSanction) => liftLock(portal, row.id),
    onSuccess: (_, row) => { toast.success(`Đã mở chat cho ${name(row)}.`); },
    onError: () => { toast.error("Chưa mở lại được. Vui lòng thử lại."); },
    onSettled: () => refreshQuery(queryClient, ["chat", "sanctions"]),
  });
  if (locks.isLoading || history.isLoading) return <ContentPendingSkeleton />;
  if (!locks.data || !history.data) {
    return <ErgErrorState action={<Button onClick={() => { void locks.refetch(); void history.refetch(); }} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách" />;
  }
  const wanted = search.trim().toLocaleLowerCase("vi");
  const shown = locks.data.filter((row) => `${name(row)} ${place(row)}`.toLocaleLowerCase("vi").includes(wanted));
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <ErgDataTableShell sx={shell} toolbar={<ErgTableToolbar
        actions={<ErgSearchField aria-label="Tìm học sinh bị khoá" onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên, lớp, trường" value={search} />}
        title="Đang bị khoá chat"
      />}>
        <ErgTable>
          <TableHead><TableRow>
            <TableCell>Học sinh</TableCell><TableCell sx={wide}>Lớp</TableCell><TableCell sx={wide}>Lý do</TableCell><TableCell sx={wide}>Người khoá</TableCell><TableCell>Mở lại lúc</TableCell><TableCell aria-label="Thao tác" />
          </TableRow></TableHead>
          <TableBody>
            {shown.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Typography variant="subtitle2">{name(row)}</Typography>
                  <Typography color="text.secondary" component="p" sx={narrow} variant="caption">{place(row)}</Typography>
                  <Typography color="text.secondary" component="p" sx={{ ...narrow, overflowWrap: "anywhere" }} variant="caption">{why(row)}</Typography>
                </TableCell>
                <TableCell sx={wide}>{place(row)}</TableCell>
                <TableCell sx={{ ...wide, overflowWrap: "anywhere" }}>{why(row)}</TableCell>
                <TableCell sx={wide}>{row.createdByName}</TableCell>
                <TableCell>{row.lockedUntil ? formatDateTimeVi(row.lockedUntil) : <ErgStatusChip dot={false} label="Chờ mở tay" tone="error" />}</TableCell>
                <TableCell align="right">{row.canLift ? <Button aria-label={`Mở lại chat cho ${name(row)}`} disabled={lift.isPending} onClick={() => lift.mutate(row)} size="small" sx={{ whiteSpace: "nowrap" }} variant="outlined">Mở lại</Button> : null}</TableCell>
              </TableRow>
            ))}
            {shown.length ? null : <TableRow><TableCell colSpan={6}><Typography color="text.secondary" variant="body2">{wanted ? "Không tìm thấy học sinh nào." : "Không có học sinh nào đang bị khoá."}</Typography></TableCell></TableRow>}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
      <ErgDataTableShell sx={shell} toolbar={<ErgTableToolbar title="Lịch sử xử lý gần đây" />}>
        <ErgTable>
          <TableHead><TableRow>
            <TableCell sx={wide}>Thời gian</TableCell><TableCell>Học sinh</TableCell><TableCell>Hình thức</TableCell><TableCell sx={wide}>Người xử lý</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {history.data.map((row) => (
              <TableRow key={row.id}>
                <TableCell sx={wide}>{formatDateTimeVi(row.createdAt)}</TableCell>
                <TableCell>
                  {[name(row), row.person.classLabel].filter(Boolean).join(" · ")}
                  <Typography color="text.secondary" component="p" sx={{ overflowWrap: "anywhere" }} variant="caption">{row.reason}</Typography>
                  <Typography color="text.secondary" component="p" sx={narrow} variant="caption">{formatDateTimeVi(row.createdAt)}</Typography>
                </TableCell>
                <TableCell>
                  <ErgStatusChip dot={false} label={sanctionLabel(row)} tone={row.kind === "LOCK" && !row.days ? "error" : TONE[row.kind]} />
                  {row.liftedAt ? <Typography color="text.secondary" component="p" variant="caption">{`Mở lại ${formatDateTimeVi(row.liftedAt)}${row.liftedByName ? ` · ${row.liftedByName}` : ""}`}</Typography> : null}
                  <Typography color="text.secondary" component="p" sx={narrow} variant="caption">{row.createdByName}</Typography>
                </TableCell>
                <TableCell sx={wide}>{row.createdByName}</TableCell>
              </TableRow>
            ))}
            {history.data.length ? null : <TableRow><TableCell colSpan={4}><Typography color="text.secondary" variant="body2">Chưa xử lý tin nào.</Typography></TableCell></TableRow>}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
    </Box>
  );
}
