import { useState } from "react";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import DraftsRoundedIcon from "@mui/icons-material/DraftsRounded";
import { useLocation, useNavigate } from "@tanstack/react-router";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";

import { ErgButton, ergSegmentedTabsSx } from "@/components/erg-mui";
import { ErgCard } from "@/components/erg-mui/erg-card-parts";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { InboxList } from "@/features/notifications/components/inbox-list";
import { MarkAllReadButton } from "@/features/notifications/components/mark-all-read-button";
import { NotificationDetail } from "@/features/notifications/components/notification-detail";
import { useUnreadNotificationCount } from "@/features/notifications/hooks/use-unread-notification-count";
import { TEACHER_NOTIFICATION_PORTAL } from "@/platform/workspaces/workspace-notification-portal";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

import type { CampaignBox } from "../api/campaign-types";
import { canSendCampaigns } from "../model/can-send-campaigns";
import { campaignDetailPath, notificationComposePath } from "../model/campaign-paths";
import { SentCampaignList } from "./sent-campaign-list";

const VIEWS = [
  { id: "INBOX", label: "Nhận" },
  { id: "SENT", label: "Đã gửi" },
  { id: "SCHEDULED", label: "Lên lịch" },
  { id: "DRAFT", label: "Nháp" },
] as const;

/** Teacher Hộp thư (N12) plus, for senders only, their own campaigns: Đã gửi / Lên lịch / Nháp (`?tab=`). */
export function TeacherInboxScreen() {
  const navigate = useNavigate();
  const searchStr = useLocation({ select: (location) => location.searchStr });
  const inboxHref = teacherPath("/notifications");
  // Wide screens read the message beside the list; a phone opens it on its own page.
  const wide = useMediaQuery(useTheme().breakpoints.up("md"), { noSsr: true });
  const [readingId, setReadingId] = useState<string | null>(null);
  const openMessage = (item: { id: string }) => (wide ? setReadingId(item.id) : void navigate({ href: `${inboxHref}/${encodeURIComponent(item.id)}` }));
  const unread = useUnreadNotificationCount(TEACHER_NOTIFICATION_PORTAL) ?? 0;
  const description = unread ? `${unread} thư chưa đọc` : "Không có thư chưa đọc";
  const markAll = <MarkAllReadButton labelled={wide} portal={TEACHER_NOTIFICATION_PORTAL} />;
  const list = <InboxList portal={TEACHER_NOTIFICATION_PORTAL} workspace="TEACHER" onOpen={openMessage} selectedId={wide ? readingId : null} />;
  const inbox = wide ? (
    <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: "minmax(320px, 5fr) minmax(0, 7fr)" }}>
      {list}
      <ErgCard sx={{ minHeight: 360, position: "sticky", top: 16 }}>
        {readingId ? (
          <NotificationDetail key={readingId} notificationId={readingId} onBack={() => setReadingId(null)} onOpenTarget={(href) => void navigate({ href })} plain portal={TEACHER_NOTIFICATION_PORTAL} />
        ) : (
          <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", flexDirection: "column", gap: 1, justifyContent: "center", minHeight: 320, textAlign: "center" }}>
            <DraftsRoundedIcon fontSize="large" />
            <Typography color="text.primary" variant="subtitle1">Chọn một thư để đọc</Typography>
            <Typography variant="body2">Thư mở ra ở đây và được tính là đã đọc.</Typography>
          </Box>
        )}
      </ErgCard>
    </Box>
  ) : list;

  // Fail closed: without the send permission the page is the plain inbox, as before.
  if (!canSendCampaigns(TEACHER_NOTIFICATION_PORTAL)) {
    return <TeacherPageFrame actions={markAll} description={description} title="Hộp thư">{inbox}</TeacherPageFrame>;
  }

  const requested = new URLSearchParams(searchStr).get("tab");
  const view = VIEWS.find((candidate) => candidate.id === requested)?.id ?? "INBOX";

  return (
    <TeacherPageFrame
      actions={(
        <>
          {markAll}
          <ErgButton variant="contained" startIcon={<CampaignRoundedIcon />} onClick={() => void navigate({ href: notificationComposePath("teacher") })}>Soạn thông báo</ErgButton>
        </>
      )}
      description={description}
      title="Hộp thư"
    >
      <Tabs
        aria-label="Hộp thư và thông báo của tôi"
        value={view}
        variant={wide ? "standard" : "fullWidth"}
        onChange={(_, value: string) => void navigate({ href: value === "INBOX" ? inboxHref : `${inboxHref}?tab=${value}`, replace: true })}
        sx={[ergSegmentedTabsSx, { alignSelf: { md: "flex-start" } }]}
      >
        {VIEWS.map((item) => <Tab key={item.id} value={item.id} label={item.label} />)}
      </Tabs>
      {view === "INBOX" ? (
        inbox
      ) : (
        <SentCampaignList
          box={view as CampaignBox}
          onEdit={(id) => void navigate({ href: notificationComposePath("teacher", id) })}
          onOpen={(id) => void navigate({ href: campaignDetailPath("teacher", id) })}
        />
      )}
    </TeacherPageFrame>
  );
}
