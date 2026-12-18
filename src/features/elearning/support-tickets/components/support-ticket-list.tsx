import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { ErgEmptyState, ErgErrorState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import {
  loadSupportTickets,
  replySupportTicket,
  setSupportTicketDone,
  supportTicketKeys,
  type SupportTicket,
  type SupportTicketKind,
} from "@/features/elearning/support-tickets/api/support-tickets-api";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export const TICKET_KINDS: Record<SupportTicketKind, string> = { BUG: "Báo lỗi", HOW_TO: "Cách dùng", XP: "Sai điểm hoặc XP" };

const multiline = { overflowWrap: "anywhere", whiteSpace: "pre-wrap" } as const;

/** Tickets with their answers; `staff` (admin portal) also closes and reopens them. */
export function SupportTicketList({ empty, keep = () => true, portal }: { empty: ReactNode; keep?: (ticket: SupportTicket) => boolean; portal: GraphQlPortal }) {
  const tickets = useQuery({ queryKey: supportTicketKeys.list(portal), queryFn: ({ signal }) => loadSupportTickets(portal, signal) });
  if (tickets.isPending) return <ErgSkeleton height={200} />;
  if (tickets.isError) {
    return <ErgErrorState title="Không tải được yêu cầu hỗ trợ" description="Kiểm tra mạng rồi thử lại." action={<Button onClick={() => void tickets.refetch()} variant="outlined">Thử lại</Button>} />;
  }
  const shown = tickets.data.filter(keep);
  return shown.length ? <Stack spacing={1.5}>{shown.map((ticket) => <TicketCard key={ticket.id} portal={portal} ticket={ticket} />)}</Stack>
    : <ErgEmptyState title="Không có yêu cầu nào" description={empty} />;
}

function TicketCard({ portal, ticket }: { portal: GraphQlPortal; ticket: SupportTicket }) {
  const staff = portal === "lcms";
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: supportTicketKeys.list(portal) });
  const reply = useMutation({
    mutationFn: (body: string) => replySupportTicket(portal, ticket.id, body),
    onSuccess: async () => {
      setDraft(null);
      await refresh();
    },
  });
  const setDone = useMutation({ mutationFn: (done: boolean) => setSupportTicketDone(ticket.id, done), onSuccess: refresh });
  const done = ticket.status === "DONE";
  const answered = ticket.replies.some((item) => item.fromStaff);
  const about = [ticket.className, ticket.studentName, ticket.assignmentTitle].filter(Boolean).join(" · ");
  return (
    <Box component="article" sx={{ bgcolor: "background.paper", border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, p: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Typography variant="subtitle2">{TICKET_KINDS[ticket.kind as SupportTicketKind] ?? ticket.kind}</Typography>
        <ErgStatusChip label={done ? "Đã xử lý" : answered ? "Đã trả lời" : "Đang chờ"} tone={done ? "success" : answered ? "info" : "warning"} />
        <Typography color="textSecondary" variant="caption">{[staff ? ticket.createdByName : null, formatDateTimeVi(ticket.createdAt)].filter(Boolean).join(" · ")}</Typography>
      </Box>
      {about ? <Typography color="textSecondary" variant="body2" sx={{ mt: 0.5 }}>{about}</Typography> : null}
      <Typography variant="body2" sx={{ ...multiline, mt: 1 }}>{ticket.body}</Typography>
      {ticket.replies.map((item) => (
        <Box key={item.id} sx={{ borderLeft: 2, borderLeftColor: item.fromStaff ? "primary.main" : t.color.border, mt: 1.5, pl: 1.5 }}>
          <Typography color="textSecondary" variant="caption">{`${item.senderName ?? ""}${item.fromStaff ? " (hỗ trợ)" : ""} · ${formatDateTimeVi(item.createdAt)}`}</Typography>
          <Typography variant="body2" sx={multiline}>{item.body}</Typography>
        </Box>
      ))}
      {done && ticket.handledByName ? <Typography color="textSecondary" component="p" variant="caption" sx={{ mt: 1.5 }}>{`${ticket.handledByName} đánh dấu đã xử lý lúc ${formatDateTimeVi(ticket.handledAt)}`}</Typography> : null}
      {draft === null ? (
        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
          <Button onClick={() => setDraft("")} size="small" variant="outlined">{staff ? "Trả lời" : "Nhắn thêm"}</Button>
          {staff ? <Button disabled={setDone.isPending} onClick={() => setDone.mutate(!done)} size="small" variant="text">{done ? "Mở lại" : "Đánh dấu đã xử lý"}</Button> : null}
        </Stack>
      ) : (
        <Box sx={{ mt: 1.5 }}>
          <ErgTextField autoFocus label="Nội dung" maxRows={8} minRows={2} multiline onChange={(event) => setDraft(event.target.value)} slotProps={{ htmlInput: { maxLength: 4000 } }} value={draft} />
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Button disabled={!draft.trim() || reply.isPending} onClick={() => reply.mutate(draft.trim())} size="small" variant="outlined">Gửi</Button>
            <Button disabled={reply.isPending} onClick={() => setDraft(null)} size="small" variant="text">Huỷ</Button>
          </Stack>
        </Box>
      )}
    </Box>
  );
}
