import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { useMyAccess } from "@/platform/auth/access/my-access";

import { useActiveChatLocks, useStaffReports } from "../api/staff-moderation-query";
import { ChatBannedWords } from "./chat-banned-words";
import { ChatSanctions } from "./chat-sanctions";
import { ChatSchoolLocks } from "./chat-school-locks";
import { ReportBoard } from "./report-board";
import { LOCK_ADMIN } from "./use-peer-locks";

const POLL_MS = 30_000;

type ChatTab = "reports" | "students" | "schools" | "words";

/** Admin «Quản lý chat»: reported messages, locked students, locks per school and the banned words. */
export function AdminChatPage() {
  const [tab, setTab] = useState<ChatTab>("reports");
  // The server refuses the last two to other support staff.
  const manager = useMyAccess().can(LOCK_ADMIN);
  const reports = useStaffReports(POLL_MS);
  const locked = useActiveChatLocks("lcms").data?.length;
  const count = (value?: number) => (value ? ` · ${value}` : "");
  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ErgPageHeader description="Xử lý tin vi phạm, khoá chat học sinh, khoá chat theo trường và danh sách từ cấm." title="Quản lý chat" />
      <Tabs onChange={(_, next: ChatTab) => setTab(next)} scrollButtons={false} sx={{ ...ergChipTabsSx, mb: 2 }} value={tab} variant="scrollable">
        <Tab label={`Tin bị báo cáo${count(reports.data?.length)}`} value="reports" />
        <Tab label={`Học sinh đang bị khoá${count(locked)}`} value="students" />
        {manager ? <Tab label="Khoá chat theo trường" value="schools" /> : null}
        {manager ? <Tab label="Từ cấm" value="words" /> : null}
      </Tabs>
      {tab === "reports" ? <ReportBoard empty="Không có tin nào cần xử lý" emptyDescription="Khi học sinh báo cáo một tin nhắn, tin đó hiện ở đây." portal="lcms" query={reports} />
        : tab === "students" ? <ChatSanctions portal="lcms" />
          : tab === "schools" ? <ChatSchoolLocks /> : <ChatBannedWords />}
    </Box>
  );
}
