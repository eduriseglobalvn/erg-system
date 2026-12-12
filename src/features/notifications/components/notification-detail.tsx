import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgErrorState, ErgStatusChip } from "@/components/erg-mui";
import { formatDateTimeVi, formatDateVi, formatTimeVi } from "@/domain/formatters/format-date";
import { useAckNotification } from "@/features/notification-campaigns/api/campaign-query";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { fetchNotificationDetail, markNotificationRead, notificationQueryKeys, resolveNotificationQueryScope } from "../api/notification-api";
import type { NotificationPortal } from "../api/notification-types";
import { inboxSourceLabel, needsAck, priorityLabel } from "./inbox-filters";
import { notificationWorkspaceOfPortal, resolveNotificationTarget } from "./notification-target";

type NotificationDetailProps = {
  portal: NotificationPortal;
  notificationId: string;
  onBack: () => void;
  /** Sits directly in a bordered panel: no own card, no back button. */
  plain?: boolean;
  /** Goes to the screen the message is about (resolveNotificationTarget); without it there is no "Mở" button. */
  onOpenTarget?: (href: string) => void;
  /** Inside the student dashboard: opens the assignment in place instead of routing. */
  onOpenAssignment?: (assignmentId: string) => void;
};

/** One inbox message; opening it marks it read, and a campaign that asks for it gets the "Đã nắm thông tin" ack. */
export function NotificationDetail({ portal, notificationId, onBack, plain = false, onOpenTarget, onOpenAssignment }: NotificationDetailProps) {
  const queryClient = useQueryClient();
  const scope = resolveNotificationQueryScope(portal);
  const query = useQuery({
    queryKey: notificationQueryKeys.detail(portal, notificationId, scope),
    queryFn: ({ signal }) => fetchNotificationDetail(notificationId, portal, signal),
    enabled: Boolean(notificationId),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
  });
  const { mutate: markRead } = useMutation({
    mutationFn: (id: string) => markNotificationRead(id, portal),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.root(portal, scope) }),
    meta: { silent: true },
  });
  const ack = useAckNotification(portal);
  const [ackedNow, setAckedNow] = useState<string | null>(null);
  const markedRef = useRef<string | null>(null);
  const item = query.data;

  useEffect(() => {
    if (!item?.unread || markedRef.current === item.id) return;
    markedRef.current = item.id;
    markRead(item.id);
  }, [item?.id, item?.unread, markRead]);

  const back = (
    <ErgButton variant="text" startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ justifySelf: "start", minHeight: 44 }}>
      Quay lại
    </ErgButton>
  );

  if (query.isPending && query.fetchStatus !== "idle") return <ContentPendingSkeleton />;
  if (!item) {
    // Only a 404 (or no id) means the message is gone; anything else is worth a retry.
    const failed = query.isError && (query.error as { status?: number }).status !== 404;
    return (
      <Box sx={{ display: "grid", gap: 1.5 }}>
        {back}
        {failed ? (
          <ErgErrorState
            title="Không tải được thông báo"
            description="Kiểm tra kết nối rồi thử lại."
            action={<ErgButton variant="outlined" onClick={() => void query.refetch()}>Thử lại</ErgButton>}
          />
        ) : (
          <ErgErrorState title="Không tìm thấy thông báo" description="Thông báo này có thể đã bị xóa hoặc đường dẫn không còn hợp lệ." />
        )}
      </Box>
    );
  }

  const priority = priorityLabel(item);
  const ackedAt = item.ackedAt ?? ackedNow;
  const target = resolveNotificationTarget(item, notificationWorkspaceOfPortal(portal));
  const assignmentId = String(item.data.assignmentId ?? "");
  const openTarget = !target ? undefined : onOpenAssignment && assignmentId ? () => onOpenAssignment(assignmentId) : onOpenTarget ? () => onOpenTarget(target) : undefined;

  return (
    <Box sx={{ display: "grid", gap: 1.5, maxWidth: plain ? "70ch" : 760 }}>
      {plain ? null : back}
      <Box component="article" sx={plain ? undefined : { border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, bgcolor: "background.paper", p: { xs: 2, md: 3 } }}>
        {priority ? <ErgStatusChip label={priority} tone={priority === "Khẩn" ? "error" : "warning"} sx={{ mb: 1 }} /> : null}
        <Typography variant="h5" component="h1" sx={{ fontWeight: "fontWeightBold" }}>{item.title}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary", ...(plain && { pb: 2, borderBottom: 1, borderColor: "divider" }) }}>
          {[inboxSourceLabel(item), formatDateTimeVi(item.createdAt)].filter(Boolean).join(" · ")}
        </Typography>
        <Typography variant="body1" sx={{ mt: 2, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{item.body || item.description}</Typography>
        {openTarget ? (
          <ErgButton variant="outlined" endIcon={<ArrowForwardRoundedIcon />} onClick={openTarget} sx={{ mt: 3, mr: 1, minHeight: 44, width: { xs: "100%", sm: "auto" } }}>
            Mở
          </ErgButton>
        ) : null}
        {needsAck(item) && !ackedNow ? (
          <ErgButton
            variant="contained"
            loading={ack.isPending}
            onClick={() => ack.mutate(item.id, { onSuccess: () => setAckedNow(new Date().toISOString()) })}
            sx={{ mt: 3, minHeight: 44, width: { xs: "100%", sm: "auto" } }}
          >
            Đã nắm thông tin
          </ErgButton>
        ) : null}
        {ackedAt ? (
          <Typography role="status" variant="body2" sx={{ mt: 3, display: "flex", alignItems: "center", gap: 1, color: "success.main", fontWeight: "fontWeightMedium" }}>
            <CheckCircleRoundedIcon fontSize="small" aria-hidden />
            {formatTimeVi(ackedAt) ? `Đã xác nhận lúc ${formatTimeVi(ackedAt)} ${formatDateVi(ackedAt)}` : "Đã xác nhận"}
          </Typography>
        ) : null}
      </Box>
    </Box>
  );
}
