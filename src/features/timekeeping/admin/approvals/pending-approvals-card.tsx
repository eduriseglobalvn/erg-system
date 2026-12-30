import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatListTimeVi } from "@/domain/formatters/format-date";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { useApprovalDecision, useApprovals, useBulkApprove } from "../../api/timekeeping-approval-query";
import type { ApprovalItem } from "../../api/timekeeping-types";
import { requestErrorText, requestTimeText, requestTitle } from "../../components/requests/request-model";
import { RejectReasonDialog } from "../reject-reason-dialog";

const APPROVALS = adminPath("/employees/teacher-absence");
/** Shown in the inbox; the rest is one tap away on «Duyệt đơn». */
const PREVIEW = 5;
const POLL_MS = 60_000;

/** Timekeeping requests waiting for the viewer, on top of the admin inbox. Renders nothing when none is waiting. */
export function PendingApprovalsCard() {
  const navigate = useNavigate();
  const list = useApprovals({ box: "MINE" }, true, POLL_MS);
  // The bulk call also refuses what must be opened first (a leave over a worked day, a leave beyond the balance).
  const approve = useBulkApprove();
  const decision = useApprovalDecision();
  const [rejecting, setRejecting] = useState<{ id: string; code: string } | null>(null);
  const items = list.data?.items ?? [];
  const total = list.data?.total ?? items.length;
  const go = (href: string) => void navigate({ href });
  const onError = (error: unknown) => { toast.error(requestErrorText(error)); };

  const runApprove = (id: string, code: string) =>
    approve.mutate([id], {
      onSuccess: (result) => {
        const refused = result.skipped?.[0];
        if (refused) toast.error(`Chưa duyệt đơn ${code}: ${refused.reason ?? "không rõ lý do"}`);
        else toast.success(`Đã duyệt đơn ${code}`);
      },
      onError,
    });

  if (list.isError) {
    return <ErgErrorState action={<ErgButton onClick={() => void list.refetch()} variant="outlined">Thử lại</ErgButton>} description="Kiểm tra kết nối rồi thử lại." title="Không tải được đơn chờ duyệt" />;
  }
  if (!items.length) return null;
  return (
    <Box component="section" aria-labelledby="inbox-approvals" sx={{ display: "grid", gap: 1 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Typography component="h2" id="inbox-approvals" variant="subtitle1">{`Đơn chờ duyệt (${total})`}</Typography>
        <ErgButton onClick={() => go(APPROVALS)} size="small" variant="text">Xem tất cả đơn</ErgButton>
      </Box>
      <List aria-label="Đơn chờ duyệt" disablePadding sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
        {items.slice(0, PREVIEW).map((item) => (
          <PendingRow
            busy={approve.isPending || decision.isPending}
            item={item}
            key={item.request?.id}
            onApprove={runApprove}
            onOpen={(id) => go(`${APPROVALS}?id=${encodeURIComponent(id)}`)}
            onReject={(id, code) => setRejecting({ id, code })}
          />
        ))}
      </List>
      {rejecting ? (
        <RejectReasonDialog
          onClose={() => setRejecting(null)}
          onSubmit={(comment) => decision.mutate({ id: rejecting.id, decision: "reject", comment }, { onSuccess: () => { toast.success(`Đã từ chối đơn ${rejecting.code}`); setRejecting(null); }, onError })}
          pending={decision.isPending}
          title={`Từ chối đơn ${rejecting.code}`}
        />
      ) : null}
    </Box>
  );
}

type PendingRowProps = {
  item: ApprovalItem;
  busy: boolean;
  onOpen: (id: string) => void;
  onApprove: (id: string, code: string) => void;
  onReject: (id: string, code: string) => void;
};

function PendingRow({ busy, item, onApprove, onOpen, onReject }: PendingRowProps) {
  const request = item.request ?? {};
  const id = request.id ?? "";
  const code = request.code ?? "";
  return (
    // The buttons sit beside the row button, not inside it: a button may not nest in a button.
    <ListItem disablePadding divider sx={{ alignItems: { sm: "center", xs: "stretch" }, flexDirection: { sm: "row", xs: "column" } }}>
      <ListItemButton onClick={() => onOpen(id)} sx={{ display: "block", minWidth: 0, px: 2, py: 1 }}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
          <Typography noWrap variant="subtitle2">{item.requesterName ?? "—"}</Typography>
          {item.overdue ? <ErgStatusChip label="Quá hạn" tone="error" /> : null}
          <Typography sx={{ color: "text.secondary", flexShrink: 0, ml: "auto" }} variant="caption">{formatListTimeVi(request.submittedAt)}</Typography>
        </Box>
        <Typography sx={{ color: "text.secondary", overflowWrap: "anywhere" }} variant="body2">
          {[requestTitle(request), requestTimeText(request), request.note].filter(Boolean).join(" · ")}
        </Typography>
      </ListItemButton>
      <Box sx={{ display: "flex", flexShrink: 0, gap: 1, justifyContent: "flex-end", pb: { sm: 0, xs: 1 }, px: 2 }}>
        <ErgButton aria-label={`Từ chối đơn ${code}`} color="error" disabled={busy} onClick={() => onReject(id, code)} size="small" variant="text">Từ chối</ErgButton>
        <ErgButton aria-label={`Duyệt đơn ${code}`} disabled={busy} onClick={() => onApprove(id, code)} size="small" variant="outlined">Duyệt</ErgButton>
      </Box>
    </ListItem>
  );
}
