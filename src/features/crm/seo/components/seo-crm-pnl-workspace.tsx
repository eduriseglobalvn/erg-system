import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import GroupsIcon from "@mui/icons-material/Groups";
import PaidIcon from "@mui/icons-material/Paid";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

import { DashboardMetricCard } from "@/components/dashboard/dashboard-metric-card";
import { DashboardSectionCard } from "@/components/dashboard/dashboard-page-shell";
import { calculateSeoPnlSummary, costTotal, revenueNet } from "@/features/crm/seo/api/seo-crm-pnl";
import type { SeoLeadStatus, SeoOpportunity, SeoSchoolLead } from "@/features/crm/seo/types/seo-crm-types";
import { DecisionLine, formatCurrency, formatCurrencyCompact, formatDate, formatPercent, statusLabelMap } from "@/features/crm/seo/components/seo-crm-workspace-shared";

const tableSx = { border: "1px solid", borderColor: "divider", borderRadius: 2, overflow: "hidden" } as const;
const headRowSx = { bgcolor: "grey.50", color: "text.disabled", display: "grid", gap: 1.5, px: 2, py: 1.5, typography: "caption", fontWeight: "fontWeightMedium" } as const;
const bodyRowSx = { bgcolor: "background.paper", borderTop: "1px solid", borderColor: "divider", display: "grid", gap: 1.5, px: 2, py: 2, typography: "body2" } as const;
const strongSx = { fontWeight: "fontWeightBold" } as const;
const rightSx = { textAlign: "right" } as const;

export function SeoPnlWorkspace({ lead, opportunity, onUpdateLeadStatus }: {
  lead?: SeoSchoolLead;
  opportunity?: SeoOpportunity;
  onUpdateLeadStatus: (leadId: string, status: SeoLeadStatus) => void;
}) {
  if (!lead || !opportunity) return null;
  const summary = calculateSeoPnlSummary(opportunity);
  const revenueCols = "1.4fr 0.8fr 0.6fr 0.6fr 0.8fr 0.6fr 0.9fr";
  const costCols = "0.8fr 1.5fr 0.5fr 0.8fr 0.7fr 0.9fr";
  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } }}>
        <DashboardMetricCard label="Doanh thu net" value={formatCurrencyCompact(summary.netRevenue)} detail={`Sau miễn giảm ${formatCurrencyCompact(summary.totalDiscount)}`} tone="emerald" icon={<PaidIcon />} />
        <DashboardMetricCard label="Tổng chi phí" value={formatCurrencyCompact(summary.totalCost)} detail="nhân sự, thiết bị, vận hành" tone="amber" icon={<AssignmentTurnedInIcon />} />
        <DashboardMetricCard label="Lợi nhuận" value={formatCurrencyCompact(summary.grossProfit)} detail={`Margin ${formatPercent(summary.marginRate)}`} tone={summary.marginRate >= 0.28 ? "emerald" : "rose"} icon={<ShowChartIcon />} />
        <DashboardMetricCard label="Hòa vốn" value={`${summary.breakEvenStudents} HS`} detail="ước tính theo giá net TB" tone="blue" icon={<GroupsIcon />} />
      </Box>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { lg: "minmax(0,1fr) 380px" } }}>
        <Stack spacing={2}>
          <DashboardSectionCard title={`P&L ${opportunity.code}`} description={`${lead.schoolName} · năm học ${opportunity.academicYear} · bắt đầu ${opportunity.startMonth}`}>
            <Box sx={tableSx}>
              <Box sx={{ ...headRowSx, gridTemplateColumns: revenueCols }}><span>Chương trình</span><span>Gói</span><span>Lớp</span><span>HS/lớp</span><span>Đơn giá</span><span>Giảm</span><Box component="span" sx={rightSx}>Doanh thu</Box></Box>
              {opportunity.revenueLines.map((line) => (
                <Box key={line.id} sx={{ ...bodyRowSx, gridTemplateColumns: revenueCols }}>
                  <Box component="span" sx={strongSx}>{line.program}</Box>
                  <Box component="span" sx={{ color: "text.secondary" }}>{line.packageName}</Box>
                  <span>{line.classCount}</span>
                  <span>{line.studentsPerClass}</span>
                  <span>{formatCurrency(line.pricePerStudent)}</span>
                  <span>{formatPercent(line.discountRate)}</span>
                  <Box component="span" sx={{ ...rightSx, ...strongSx }}>{formatCurrency(revenueNet(line))}</Box>
                </Box>
              ))}
            </Box>
          </DashboardSectionCard>
          <DashboardSectionCard title="Dự trù chi phí" description="Các dòng bắt buộc sẽ đi kèm checklist bàn giao để trung tâm chuẩn bị vận hành.">
            <Box sx={tableSx}>
              <Box sx={{ ...headRowSx, gridTemplateColumns: costCols }}><span>Loại</span><span>Diễn giải</span><span>SL</span><span>Đơn giá</span><span>Tháng</span><Box component="span" sx={rightSx}>Thành tiền</Box></Box>
              {opportunity.costLines.map((line) => (
                <Box key={line.id} sx={{ ...bodyRowSx, gridTemplateColumns: costCols }}>
                  <Box component="span" sx={strongSx}>{line.category}</Box>
                  <Box component="span" sx={{ color: "text.secondary" }}>{line.description}</Box>
                  <span>{line.quantity}</span>
                  <span>{formatCurrency(line.unitCost)}</span>
                  <span>{line.durationMonths}</span>
                  <Box component="span" sx={{ ...rightSx, ...strongSx }}>{formatCurrency(costTotal(line))}</Box>
                </Box>
              ))}
            </Box>
          </DashboardSectionCard>
        </Stack>
        <DashboardSectionCard title="Quyết định chốt" description="SEO chỉ chuyển sang bàn giao, không tự cấp lớp/giáo viên/học sinh.">
          <Stack spacing={1.5}>
            <DecisionLine label="Điều kiện margin" ok={summary.marginRate >= 0.28} value={formatPercent(summary.marginRate)} />
            <DecisionLine label="Có trường phụ trách" ok value={lead.ownerName} />
            <DecisionLine label="Có lịch follow-up" ok value={formatDate(lead.nextFollowUpAt)} />
            <DecisionLine label="Trạng thái hiện tại" ok={lead.status !== "lost"} value={statusLabelMap[lead.status]} />
          </Stack>
          <Button variant="contained" fullWidth sx={{ mt: 2 }} endIcon={<ArrowForwardIcon fontSize="small" />} disabled={summary.marginRate < 0.2 || lead.status === "lost"} onClick={() => onUpdateLeadStatus(lead.id, "won_pending_setup")}>Chốt và chuyển chờ triển khai</Button>
        </DashboardSectionCard>
      </Box>
    </Stack>
  );
}
