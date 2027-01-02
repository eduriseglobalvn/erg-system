import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

import { chatKeys, loadReports } from "../api/chat-api";
import { useTeacherReports } from "../api/teacher-reports-query";
import { ChatSanctions } from "./chat-sanctions";
import { ReportBoard } from "./report-board";

type ReportTab = "open" | "done" | "history";

/** Teacher portal «Tin bị báo cáo»: what students of the homeroom class reported. */
export function TeacherReportsPage() {
  // The notice about a handled student links to `?tab=history`.
  const [tab, setTab] = useState<ReportTab>(() => (new URLSearchParams(window.location.search).get("tab") === "history" ? "history" : "open"));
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
      <ErgPageHeader description="Tin nhắn bị báo cáo trong lớp chủ nhiệm của bạn: nhắc nhở hoặc khoá chat học sinh vi phạm." title="Tin bị báo cáo" />
      {open.data === null ? (
        <ErgEmptyState description="Chỉ giáo viên đang chủ nhiệm lớp xem được mục này." title="Bạn không có quyền xem tin bị báo cáo" />
      ) : (
        <>
          <Tabs onChange={(_, next: ReportTab) => setTab(next)} scrollButtons={false} sx={{ ...ergChipTabsSx, mb: 2 }} value={tab} variant="scrollable">
            <Tab label="Chưa xử lý" value="open" />
            <Tab label="Đã xử lý" value="done" />
            <Tab label="Khoá chat và lịch sử" value="history" />
          </Tabs>
          {tab === "open" ? (
            <ReportBoard empty="Không có tin nào cần xử lý" emptyDescription="Khi học sinh lớp bạn chủ nhiệm báo cáo một tin nhắn, tin đó hiện ở đây." key="open" portal="lms" query={open} />
          ) : tab === "history" ? <ChatSanctions portal="lms" /> : (
            <ReportBoard empty="Chưa có tin nào đã xử lý" key="done" portal="lms" query={open.data ? done : open} />
          )}
        </>
      )}
    </Box>
  );
}
