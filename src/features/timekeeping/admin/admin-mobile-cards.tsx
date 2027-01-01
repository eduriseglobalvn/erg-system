import CheckIcon from "@mui/icons-material/Check";
import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { ActionItem, ApprovalItem, RecentPunch } from "../api/timekeeping-types";
import { CardRow, PunchCard } from "../components/punch/punch-card";
import { requestTimeText, requestTitle } from "../components/requests/request-model";
import { PUNCH_STATUS, punchPlace, punchTimeText, verifyText } from "./punch-status";
import { RemindButton } from "./remind-button";
import type { SchoolOption } from "./school-filter";
import { nameInitials } from "@/domain/formatters/format-initials";

type Handlers = { busy: boolean; onDetail: () => void };

function initials(name: string) {
  return nameInitials(name) || "?";
}

/** Canvas A05 card: avatar, name and kind, status chip, detail line, then the actions spread across the card. */
function ItemCard({ actions, chip, detail, meta, title }: { title: string; meta: string; detail?: string; chip?: ReactNode; actions: ReactNode }) {
  const tint = ergEnterpriseTokens.statusTint.info;
  return (
    <PunchCard sx={{ display: "grid", gap: 1.5, px: 2, py: 1.75 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minWidth: 0 }}>
        <Box aria-hidden sx={{ alignItems: "center", bgcolor: tint.bg, borderRadius: "50%", color: tint.color, display: "flex", flexShrink: 0, height: 36, justifyContent: "center", typography: "subtitle2", width: 36 }}>{initials(title)}</Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap variant="subtitle2">{title}</Typography>
          <Typography color="text.secondary" component="div" sx={{ overflowWrap: "anywhere" }} variant="caption">{meta}</Typography>
        </Box>
        {chip}
      </Box>
      {detail ? <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }} variant="body2">{detail}</Typography> : null}
      <Box sx={{ display: "flex", gap: 1, "& > .MuiButton-outlined": { flex: 1, whiteSpace: "nowrap" } }}>{actions}</Box>
    </PunchCard>
  );
}

const approveIcon = <CheckIcon color="success" />;

/** Pending request: Từ chối asks for a reason, Xem chi tiết opens A03, Duyệt approves at the current step. */
export function ApprovalCard({ busy, item, onApprove, onDetail, onReject }: Handlers & { item: ApprovalItem; onApprove: () => void; onReject: () => void }) {
  const request = item.request ?? {};
  const code = request.code ?? request.id ?? "";
  return (
    <ItemCard
      actions={
        <>
          <ErgButton aria-label={`Từ chối đơn ${code}`} color="error" disabled={busy} onClick={onReject} size="small" sx={{ color: "error.main" }} variant="text">Từ chối</ErgButton>
          <ErgButton aria-label={`Xem chi tiết đơn ${code}`} onClick={onDetail} size="small" variant="outlined">Xem chi tiết</ErgButton>
          <ErgButton aria-label={`Duyệt đơn ${code}`} disabled={busy} onClick={onApprove} size="small" startIcon={approveIcon} variant="outlined">Duyệt</ErgButton>
        </>
      }
      chip={item.overdue ? <ErgStatusChip label="Quá hạn" tone="error" /> : undefined}
      detail={[request.note, code].filter(Boolean).join(" · ")}
      meta={`${requestTitle(request)} · ${requestTimeText(request)}`}
      title={item.requesterName ?? "—"}
    />
  );
}

/** Out-of-zone / flagged punch: Duyệt accepts it, Từ chối voids it (reason required). */
export function OutOfZoneCard({ busy, canReview, item, onAccept, onDetail, onReject, punch }: Handlers & { canReview: boolean; item: ActionItem; punch?: RecentPunch; onAccept: () => void; onReject: () => void }) {
  const name = punch?.userName ?? item.userName ?? "—";
  const status = punch?.status ? PUNCH_STATUS[punch.status] : undefined;
  return (
    <ItemCard
      actions={
        <>
          {canReview ? <ErgButton aria-label={`Từ chối lượt chấm của ${name}`} color="error" disabled={busy} onClick={onReject} size="small" sx={{ color: "error.main" }} variant="text">Từ chối</ErgButton> : null}
          <ErgButton aria-label={`Xem chi tiết lượt chấm của ${name}`} onClick={onDetail} size="small" variant="outlined">Xem chi tiết</ErgButton>
          {canReview ? <ErgButton aria-label={`Duyệt lượt chấm của ${name}`} disabled={busy} onClick={onAccept} size="small" startIcon={approveIcon} variant="outlined">Duyệt</ErgButton> : null}
        </>
      }
      chip={status ? <ErgStatusChip label={status.label} tone={status.tone} /> : undefined}
      detail={punch ? `${punchTimeText(punch)} · ${verifyText(punch)}` : undefined}
      meta={item.label ?? "Lượt chấm cần duyệt"}
      title={name}
    />
  );
}

/** Not punched yet: Nhắc sends the reminder, Xem chi tiết opens the timesheet. */
export function MissingCard({ busy, item, onDetail, onRemind, reminded }: Handlers & { item: ActionItem; /** Absent: this person cannot be reminded. */ onRemind?: () => void; reminded: string | null }) {
  const name = item.userName ?? "—";
  return (
    <ItemCard
      actions={
        <>
          <ErgButton aria-label={`Xem chi tiết ${name}`} onClick={onDetail} size="small" variant="outlined">Xem chi tiết</ErgButton>
          {onRemind ? <RemindButton disabled={busy} name={name} onClick={onRemind} reminded={Boolean(reminded)} sx={{ minHeight: 44 }} variant="outlined" /> : null}
        </>
      }
      detail={reminded ?? undefined}
      meta={item.label ?? ""}
      title={name}
    />
  );
}

/** `/admin/today` returns at most this many punches, newest first. */
const PUNCH_LIMIT = 20;
/** Shown before «Xem thêm», so the queues below stay within reach. */
const PUNCH_PREVIEW = 5;

/** Who punched: the phone version of the desktop «Lượt chấm gần nhất» table. `schools` is set only while every school is shown. */
export function Punches({ punches, schools }: { punches: readonly RecentPunch[]; schools?: readonly SchoolOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Box aria-label="Lượt chấm gần nhất" component="section" sx={{ display: "grid", gap: 1, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Typography component="h2" variant="subtitle2">Lượt chấm gần nhất</Typography>
      {punches.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có lượt chấm nào.</Typography> : (
        <PunchCard role="list" sx={{ p: 0 }}>
          {(open ? punches : punches.slice(0, PUNCH_PREVIEW)).map((punch) => {
            const status = PUNCH_STATUS[punch.status ?? "VALID"];
            return (
              <CardRow key={punch.id} role="listitem" trailing={<ErgStatusChip label={status.label} sx={{ flexShrink: 0 }} tone={status.tone} />}>
                <Typography sx={{ overflowWrap: "anywhere" }} variant="subtitle2">{punch.userName ?? "—"}</Typography>
                <Typography color="text.secondary" component="div" sx={{ overflowWrap: "anywhere" }} variant="caption">{[punchTimeText(punch), schools ? punchPlace(punch, schools) : ""].filter(Boolean).join(" · ")}</Typography>
              </CardRow>
            );
          })}
        </PunchCard>
      )}
      {!open && punches.length > PUNCH_PREVIEW ? <ErgButton onClick={() => setOpen(true)} size="small" variant="text">Xem thêm {punches.length - PUNCH_PREVIEW} lượt</ErgButton> : null}
      {punches.length >= PUNCH_LIMIT ? <Typography color="text.secondary" variant="caption">Danh sách chỉ có {PUNCH_LIMIT} lượt mới nhất.</Typography> : null}
    </Box>
  );
}
