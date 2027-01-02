import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

import { chatKeys, loadReports, type ChatReport } from "../api/chat-api";
import { useTeacherReports } from "../api/teacher-reports-query";
import { reportPersonLine } from "./admin-report-person";
import { ReportBoard } from "./report-board";

const rowExtra = (report: ChatReport) => (
  <>
    <Typography color="text.secondary" component="p" noWrap variant="caption">{`Người báo cáo: ${reportPersonLine(report.reporter)}`}</Typography>
    <ErgStatusChip label={report.resolvedAt ? "Đã xử lý" : "Chưa xử lý"} tone={report.resolvedAt ? "success" : "warning"} />
  </>
);

/** Teacher portal «Tin bị báo cáo»: what students of the homeroom class reported. */
export function TeacherReportsPage() {
  const [tab, setTab] = useState<"open" | "done">("open");
  const open = useTeacherReports(true, false);
  // shortcut: the server has no "handled only" list, so it is cut from the newest 100.
  const done = useQuery({
    enabled: tab === "done" && Array.isArray(open.data),
    queryKey: [...chatKeys.reports, "done", getAuthScope().accountId],
    meta: { silent: true },
    queryFn: async ({ signal }) => (await loadReports("lms", false, signal)).filter((report) => report.resolvedAt),
  });
  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ErgPageHeader description="Tin nhắn học sinh lớp chủ nhiệm của bạn đã báo cáo." title="Tin bị báo cáo" />
      {open.data === null ? (
        <ErgEmptyState description="Chỉ giáo viên đang chủ nhiệm lớp xem được mục này." title="Bạn không có quyền xem tin bị báo cáo" />
      ) : (
        <>
          <Tabs onChange={(_, next: "open" | "done") => setTab(next)} sx={{ ...ergChipTabsSx, mb: 2 }} value={tab}>
            <Tab label="Chưa xử lý" value="open" />
            <Tab label="Đã xử lý" value="done" />
          </Tabs>
          {tab === "open" ? (
            <ReportBoard empty="Không có tin nào cần xử lý" emptyDescription="Khi học sinh lớp bạn chủ nhiệm báo cáo một tin nhắn, tin đó hiện ở đây." extra={rowExtra} key="open" portal="lms" query={open} />
          ) : (
            <ReportBoard empty="Chưa có tin nào đã xử lý" extra={rowExtra} key="done" portal="lms" query={open.data ? done : open} />
          )}
        </>
      )}
    </Box>
  );
}
