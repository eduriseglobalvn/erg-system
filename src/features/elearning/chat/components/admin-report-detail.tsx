import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { prefersReducedMotion } from "@/lib/platform";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

import { chatKeys, loadReport, resolveReport } from "../api/chat-api";
import { refreshQuery } from "../realtime/refresh-query";
import { reportPersonLine } from "./admin-report-person";
import { AdminSupportMessage } from "./admin-support-message";

/** A reported message with the 10 before and after it: all that IT and homeroom teachers may read of a private thread. */
export function AdminReportDetail({ portal, reportId, onResolved }: { portal: GraphQlPortal; reportId: string; onResolved: () => void }) {
  const queryClient = useQueryClient();
  // Silent, like the lists: a failed refetch after a failed resolve must not add a second toast.
  const detail = useQuery({ meta: { silent: true }, queryKey: [...chatKeys.reports, reportId], queryFn: ({ signal }) => loadReport(portal, reportId, signal) });
  const resolve = useMutation({
    mutationFn: () => resolveReport(portal, reportId),
    onSuccess: () => {
      onResolved();
      refreshQuery(queryClient, chatKeys.reports);
    },
    onError: () => {
      toast.error("Chưa đánh dấu được «Đã xử lý». Vui lòng thử lại.");
      refreshQuery(queryClient, chatKeys.reports);
    },
  });

  const list = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  // Once per opened report, and only the message list moves: the header with the button stays in view.
  useEffect(() => {
    const box = list.current;
    const target = box?.querySelector("[data-reported]");
    if (scrolled.current || !box || !target) return;
    scrolled.current = true;
    const { top, height } = target.getBoundingClientRect();
    box.scrollTo?.({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      top: box.scrollTop + top - box.getBoundingClientRect().top - (box.clientHeight - height) / 2,
    });
  }, [detail.data]);

  if (detail.isLoading) return <ContentPendingSkeleton />;
  if (!detail.data) return <Typography color="error" role="alert" sx={{ p: 2 }} variant="body2">Không tải được tin bị báo cáo.</Typography>;
  const { report, context, people } = detail.data;
  const label = (senderId: string) => reportPersonLine(people.find((person) => person.userId === senderId));

  return (
    <Box component="section" aria-label="Chi tiết tin bị báo cáo" sx={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
      {/* The teacher screen stacks the button under the names on a phone. */}
      <Box sx={{ alignItems: portal === "lms" ? { xs: "stretch", sm: "center" } : "center", borderBottom: 1, borderColor: "divider", display: "flex", flexDirection: portal === "lms" ? { xs: "column", sm: "row" } : "row", gap: 1.5, px: 2, py: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" variant="h6">Tin bị báo cáo</Typography>
          <Typography sx={{ overflowWrap: "anywhere" }} variant="body2">{`Người bị báo cáo: ${reportPersonLine(report.sender)}`}</Typography>
          <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }} variant="body2">{`Người báo cáo: ${reportPersonLine(report.reporter)}`}</Typography>
          <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }} variant="body2">{`Lý do: ${report.reason}`}</Typography>
        </Box>
        {report.resolvedAt ? (
          <ErgStatusChip label={`Đã xử lý ${formatDateTimeVi(report.resolvedAt)}`} tone="success" />
        ) : (
          <Button disabled={resolve.isPending} onClick={() => resolve.mutate()} variant="contained">Đã xử lý</Button>
        )}
      </Box>
      <Box ref={list} sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 1, minHeight: 0, overflowY: "auto", px: 2, py: 1.5 }}>
        {context.map((message) => (
          <AdminSupportMessage highlight={message.id === report.message.id} key={message.id} label={label(message.senderId)} message={message} />
        ))}
      </Box>
    </Box>
  );
}
