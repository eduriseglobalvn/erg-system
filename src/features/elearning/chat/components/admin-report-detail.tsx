import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import type { GraphQlPortal } from "@/lib/graphql-client";
import { prefersReducedMotion } from "@/lib/platform";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

import { chatKeys, loadReport } from "../api/chat-api";
import { reportPersonLine } from "./admin-report-person";
import { AdminSupportMessage } from "./admin-support-message";
import { ReportHandling } from "./report-handling";

/** A reported message with the 10 before and after it: all that IT and homeroom teachers may read of a private thread. */
export function AdminReportDetail({ portal, reportId, onHandled }: { portal: GraphQlPortal; reportId: string; onHandled: () => void }) {
  // Silent, like the lists: a failed refetch after a failed action must not add a second toast.
  const detail = useQuery({ meta: { silent: true }, queryKey: [...chatKeys.reports, reportId], queryFn: ({ signal }) => loadReport(portal, reportId, signal) });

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
  const { report, context, people, reportCount } = detail.data;
  // Classmates of the sender need no class and school on every line: the panel beside them says it once.
  const label = (senderId: string) => {
    const person = people.find((one) => one.userId === senderId);
    const classmate = person?.classLabel && person.classLabel === report.sender?.classLabel && person.schoolName === report.sender.schoolName;
    return reportPersonLine(classmate ? { ...person, classLabel: null, schoolName: null } : person);
  };

  return (
    // Side by side on a wide screen; below that one column that scrolls as a whole.
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 340px" }, gridTemplateRows: { lg: "minmax(0, 1fr)" }, minHeight: 0, overflowY: { xs: "auto", lg: "visible" } }}>
      <Box component="section" aria-label="Chi tiết tin bị báo cáo" sx={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
        <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2, py: 1.5 }}>
          <Typography component="h2" variant="h6">Tin bị báo cáo</Typography>
          <Typography sx={{ overflowWrap: "anywhere" }} variant="body2">{`Lý do: ${report.reason}`}</Typography>
          <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }} variant="body2">{`Người báo cáo: ${reportPersonLine(report.reporter)}`}</Typography>
        </Box>
        <Box ref={list} sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 1, maxHeight: { xs: "45vh", lg: "none" }, minHeight: 0, overflowY: "auto", px: 2, py: 1.5 }}>
          {context.map((message) => {
            const reported = message.id === report.message.id;
            return <AdminSupportMessage highlight={reported} key={message.id} label={label(message.senderId)} message={message} note={reported && reportCount > 1 ? `Bị ${reportCount} bạn báo cáo` : undefined} />;
          })}
        </Box>
      </Box>
      <Box sx={{ borderLeft: { lg: 1 }, borderTop: { xs: 1, lg: 0 }, borderColor: { xs: "divider", lg: "divider" }, minHeight: 0, overflowY: { lg: "auto" } }}>
        <ReportHandling detail={detail.data} onHandled={onHandled} portal={portal} />
      </Box>
    </Box>
  );
}
