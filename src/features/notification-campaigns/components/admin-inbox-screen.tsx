import { useState } from "react";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import { useLocation, useNavigate } from "@tanstack/react-router";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import TablePagination from "@mui/material/TablePagination";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import type { Theme } from "@mui/material/styles";

import { ErgButton, ErgEmptyState, ErgErrorState, ErgTableToolbar, ergSegmentedTabsSx } from "@/components/erg-mui";
import { ergMobileDockAnchor } from "@/components/portal/erg-mobile-dock";
import { CompactInboxList } from "@/features/notifications/components/compact-inbox-list";
import { MarkAllReadButton } from "@/features/notifications/components/mark-all-read-button";
import { useUnreadNotificationCount } from "@/features/notifications/hooks/use-unread-notification-count";
import { PendingApprovalsCard } from "@/features/timekeeping/admin/approvals/pending-approvals-card";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import { ADMIN_NOTIFICATION_PORTAL } from "@/platform/workspaces/workspace-notification-portal";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { useCampaigns, useCampaignSummary } from "../api/campaign-query";
import type { CampaignBox } from "../api/campaign-types";
import { canSendCampaigns } from "../model/can-send-campaigns";
import { campaignDetailPath, notificationComposePath } from "../model/campaign-paths";
import { CampaignKpiRow } from "./campaign-kpi-row";
import { SentCampaignTable } from "./sent-campaign-table";
import { SentCampaignList } from "./sent-campaign-list";

const PAGE_SIZE = 20; // the server's default page size for campaign lists
const SCOPES = [
  { mine: false, label: "Tất cả phạm vi" },
  { mine: true, label: "Chỉ của tôi" },
];

function FilterChip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return <Chip aria-pressed={on} clickable color={on ? "primary" : "default"} label={label} onClick={onClick} variant={on ? "filled" : "outlined"} />;
}

/** Same rule as the «Duyệt đơn» screen the card leads to. */
function canApproveRequests() {
  if (AUTH_BYPASS_ENABLED) return true;
  const session = getAuthScope(ADMIN_NOTIFICATION_PORTAL).session;
  return evaluatePermission({ permission: "timekeeping.approve", grantedPermissions: session?.permissions ?? [], deniedPermissions: session?.deniedPermissions ?? [] });
}

/** W1 (md and up): KPIs and the Đã gửi table with a scope filter and server pages. */
function SentCampaignsDesktop({ onOpen }: { onOpen: (id: string) => void }) {
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(0);
  const summary = useCampaignSummary();
  const query = useCampaigns("SENT", mine, page);
  const campaigns = query.data?.items ?? [];

  const scopeFilter = (
    <Stack aria-label="Phạm vi" direction="row" role="group" sx={{ gap: 1 }}>
      {SCOPES.map((scope) => (
        <FilterChip key={scope.label} label={scope.label} on={mine === scope.mine} onClick={() => { setMine(scope.mine); setPage(0); }} />
      ))}
    </Stack>
  );

  let body;
  if (query.isPending) body = <ContentPendingSkeleton />;
  else if (query.isError) {
    body = (
      <ErgErrorState
        title="Không tải được danh sách"
        description="Kiểm tra kết nối rồi thử lại."
        action={<ErgButton variant="outlined" onClick={() => void query.refetch()}>Thử lại</ErgButton>}
      />
    );
  } else if (!campaigns.length) body = <ErgEmptyState title="Chưa gửi thông báo nào." />;
  else {
    body = (
      <SentCampaignTable
        campaigns={campaigns}
        onOpen={onOpen}
        toolbar={<ErgTableToolbar title="Thông báo đã gửi" actions={scopeFilter} />}
        footer={(query.data?.totalItems ?? 0) > PAGE_SIZE ? (
          <TablePagination
            component="div"
            count={query.data?.totalItems ?? 0}
            page={page}
            rowsPerPage={PAGE_SIZE}
            rowsPerPageOptions={[]}
            onPageChange={(_, next: number) => setPage(next)}
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count}`}
          />
        ) : undefined}
      />
    );
  }

  return (
    <>
      <CampaignKpiRow summary={summary.data} />
      {campaigns.length || query.isPending ? null : scopeFilter}
      {body}
    </>
  );
}

const SEND_BOXES: ReadonlyArray<{ id: CampaignBox; label: string }> = [
  { id: "SENT", label: "Đã gửi" },
  { id: "SCHEDULED", label: "Lên lịch" },
  { id: "DRAFT", label: "Nháp" },
];

/**
 * Admin Hộp thư: «Nhận» (requests waiting for the viewer, then messages) and, for senders, «Gửi đi» with its three boxes.
 * The box lives in `?tab=` so a send lands on Đã gửi.
 */
export function AdminInboxScreen() {
  const navigate = useNavigate();
  const searchStr = useLocation({ select: (location) => location.searchStr });
  const desktop = useMediaQuery((theme: Theme) => theme.breakpoints.up("md"), { noSsr: true });
  const [unreadOnly, setUnreadOnly] = useState(false);
  const canSend = canSendCampaigns(ADMIN_NOTIFICATION_PORTAL);
  const canApprove = canApproveRequests();
  const unread = useUnreadNotificationCount(ADMIN_NOTIFICATION_PORTAL) ?? 0;
  const requested = new URLSearchParams(searchStr).get("tab");
  const box = canSend ? SEND_BOXES.find((candidate) => candidate.id === requested)?.id : undefined;
  const inbox = adminPath("/notifications");
  const show = (next?: CampaignBox) => void navigate({ href: next ? `${inbox}?tab=${next}` : inbox, replace: true });
  const compose = () => void navigate({ href: notificationComposePath("admin") });
  const edit = (id: string) => void navigate({ href: notificationComposePath("admin", id) });
  const open = (id: string) => void navigate({ href: campaignDetailPath("admin", id) });

  return (
    // Phones: room under the last row for the floating "Gửi thông báo" button.
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", maxWidth: 1440, mx: "auto", px: { xs: 2, sm: 3 }, pt: 3, pb: canSend && !desktop ? 10 : 3, width: "100%" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Typography variant="h1" sx={{ flex: 1 }}>Hộp thư</Typography>
        <MarkAllReadButton portal={ADMIN_NOTIFICATION_PORTAL} />
        {canSend && desktop ? <ErgButton variant="contained" startIcon={<CampaignRoundedIcon />} onClick={compose}>Gửi thông báo</ErgButton> : null}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" }}>
        {canSend ? (
          <Tabs aria-label="Hộp thư" value={box ? "OUT" : "IN"} onChange={(_, value: string) => show(value === "OUT" ? "SENT" : undefined)} sx={{ ...ergSegmentedTabsSx, "& .MuiTab-root": { ...ergSegmentedTabsSx["& .MuiTab-root"], minWidth: 96 } }}>
            <Tab value="IN" label="Nhận" />
            <Tab value="OUT" label="Gửi đi" />
          </Tabs>
        ) : null}
        <Stack aria-label={box ? "Thông báo gửi đi" : "Lọc tin"} direction="row" role="group" sx={{ gap: 1 }}>
          {box ? (
            SEND_BOXES.map((item) => <FilterChip key={item.id} label={item.label} on={box === item.id} onClick={() => show(item.id)} />)
          ) : unread || unreadOnly ? (
            <FilterChip label={`Chưa đọc (${unread})`} on={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)} />
          ) : null}
        </Stack>
      </Box>
      {!box ? (
        <>
          {canApprove ? <PendingApprovalsCard /> : null}
          <CompactInboxList
            portal={ADMIN_NOTIFICATION_PORTAL}
            unreadOnly={unreadOnly}
            onOpen={(item) => void navigate({ href: `${inbox}/${encodeURIComponent(item.id)}` })}
            onOpenTarget={(href) => void navigate({ href })}
          />
        </>
      ) : box === "SENT" && desktop ? (
        <SentCampaignsDesktop onOpen={open} />
      ) : (
        <SentCampaignList box={box} onEdit={edit} onOpen={open} />
      )}
      {canSend && !desktop ? (
        // Canvas N15: the send action floats as a pill above the dock instead of crowding the header.
        <ErgButton
          variant="contained"
          startIcon={<CampaignRoundedIcon />}
          onClick={compose}
          sx={{ position: "fixed", right: 16, bottom: ergMobileDockAnchor(12), zIndex: "speedDial", height: 52, px: 2.5, borderRadius: `${t.radius.chip}px`, boxShadow: t.shadow.float }}
        >
          Gửi thông báo
        </ErgButton>
      ) : null}
    </Box>
  );
}
