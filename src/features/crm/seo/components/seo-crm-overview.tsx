import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import GroupsIcon from "@mui/icons-material/Groups";
import HandshakeIcon from "@mui/icons-material/Handshake";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { DashboardMetricCard } from "@/components/dashboard/dashboard-metric-card";
import { DashboardSectionCard } from "@/components/dashboard/dashboard-page-shell";
import { calculateSeoPnlSummary } from "@/features/crm/seo/api/seo-crm-pnl";
import type { SeoFollowUp, SeoOpportunity, SeoSchoolLead } from "@/features/crm/seo/types/seo-crm-types";
import {
  formatCurrencyCompact, formatDate, formatPercent, pipelineStatuses, statusLabelMap, statusToneMap, SeoBadge, seoTileSx,
} from "@/features/crm/seo/components/seo-crm-workspace-shared";

const cardButtonSx = {
  ...seoTileSx,
  display: "block",
  textAlign: "left",
  transition: "border-color 0.15s, background-color 0.15s",
  width: "100%",
  "&:hover": { bgcolor: "info.light", borderColor: "primary.main" },
} as const;

export function SeoOverview({ leads, opportunities, followUps, onOpenLeaf, onSelectLead }: {
  leads: SeoSchoolLead[];
  opportunities: SeoOpportunity[];
  followUps: SeoFollowUp[];
  onOpenLeaf: (leafId: string) => void;
  onSelectLead: (leadId: string) => void;
}) {
  const opportunitySummaries = opportunities.map((opportunity) => ({
    opportunity,
    lead: leads.find((lead) => lead.id === opportunity.leadId),
    pnl: calculateSeoPnlSummary(opportunity),
  }));
  const pipelineValue = opportunitySummaries.reduce((sum, item) => sum + item.pnl.netRevenue * ((item.lead?.probability ?? 0) / 100), 0);
  const avgMargin = opportunitySummaries.reduce((sum, item) => sum + item.pnl.marginRate, 0) / Math.max(1, opportunitySummaries.length);
  const closingSoon = leads.filter((lead) => ["waiting_decision", "negotiating", "won_pending_setup"].includes(lead.status)).length;

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } }}>
        <DashboardMetricCard label="Trường pipeline" value={String(leads.length)} detail="lead SEO đang theo dõi" tone="blue" icon={<GroupsIcon />} />
        <DashboardMetricCard label="Weighted P&L" value={formatCurrencyCompact(pipelineValue)} detail="doanh thu theo xác suất chốt" tone="emerald" icon={<TrendingUpIcon />} />
        <DashboardMetricCard label="Margin TB" value={formatPercent(avgMargin)} detail="theo P&L hiện tại" tone={avgMargin >= 0.28 ? "emerald" : "amber"} icon={<ShowChartIcon />} />
        <DashboardMetricCard label="Cần chốt" value={String(closingSoon)} detail="đang chờ quyết định/đàm phán" tone="amber" icon={<HandshakeIcon />} />
      </Box>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { lg: "minmax(0,1fr) 390px" } }}>
        <DashboardSectionCard title="Pipeline chốt trường" description="Theo dõi trạng thái từ tư vấn đến active. Cột Active là dữ liệu đã bàn giao cho vận hành.">
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { lg: "repeat(6, minmax(0, 1fr))" } }}>
            {pipelineStatuses.map((status) => {
              const statusLeads = leads.filter((lead) => lead.status === status);
              return (
                <Box component="section" key={status} sx={{ ...seoTileSx, bgcolor: "grey.50", p: 1.5 }}>
                  <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: "fontWeightBold" }}>{statusLabelMap[status]}</Typography>
                    <SeoBadge tone={statusToneMap[status]} label={statusLeads.length} />
                  </Box>
                  <Stack spacing={1} sx={{ mt: 1.5 }}>
                    {statusLeads.map((lead) => (
                      <ButtonBase key={lead.id} onClick={() => { onSelectLead(lead.id); onOpenLeaf("seo-schools"); }} sx={{ ...cardButtonSx, p: 1.5 }}>
                        <Typography variant="subtitle2">{lead.schoolName}</Typography>
                        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>{lead.expectedClasses} lớp · {lead.probability}% chốt</Typography>
                      </ButtonBase>
                    ))}
                  </Stack>
                </Box>
              );
            })}
          </Box>
        </DashboardSectionCard>

        <DashboardSectionCard title="Việc SEO cần xử lý" description="Các điểm chặn trước khi chuyển sang vận hành.">
          <Stack spacing={1.5}>
            {followUps.slice(0, 4).map((followUp) => {
              const lead = leads.find((item) => item.id === followUp.leadId);
              return (
                <ButtonBase key={followUp.id} onClick={() => lead ? onSelectLead(lead.id) : undefined} sx={cardButtonSx}>
                  <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.5 }}>
                    <Box component="span" sx={{ bgcolor: "info.light", borderRadius: 2, color: "primary.main", display: "grid", flexShrink: 0, height: 40, placeItems: "center", width: 40 }}>
                      <CalendarMonthIcon fontSize="small" />
                    </Box>
                    <Box component="span" sx={{ minWidth: 0 }}>
                      <Typography component="span" variant="subtitle2" sx={{ display: "block" }}>{followUp.title}</Typography>
                      <Typography component="span" variant="body2" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>{lead?.schoolName ?? "Trường"} · {formatDate(followUp.dueAt)}</Typography>
                    </Box>
                  </Box>
                </ButtonBase>
              );
            })}
          </Stack>
        </DashboardSectionCard>
      </Box>
    </Stack>
  );
}
