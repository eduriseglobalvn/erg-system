import { useState } from "react";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PhoneIcon from "@mui/icons-material/Phone";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { DashboardSectionCard } from "@/components/dashboard/dashboard-page-shell";
import { DashboardSegmentedControl } from "@/components/dashboard/dashboard-segmented-control";
import { calculateSeoPnlSummary } from "@/features/crm/seo/api/seo-crm-pnl";
import type { SeoFollowUp, SeoHandoverRequest, SeoLeadStatus, SeoOpportunity, SeoSchoolLead } from "@/features/crm/seo/types/seo-crm-types";
import { formatDate, HandoverPermission, SeoBadge, seoTileSx } from "@/features/crm/seo/components/seo-crm-workspace-shared";

export function SeoFollowUpWorkspace({ leads, followUps, onSelectLead }: { leads: SeoSchoolLead[]; followUps: SeoFollowUp[]; onSelectLead: (leadId: string) => void }) {
  const [mode, setMode] = useState("open");
  const visibleFollowUps = followUps.filter((item) => (mode === "open" ? !item.done : true));
  return (
    <DashboardSectionCard title="Lịch follow-up SEO" description="Một nơi để đội SEO biết hôm nay cần gọi, gặp, gửi proposal hoặc đẩy hợp đồng nào." action={<DashboardSegmentedControl value={mode} onChange={setMode} options={[{ value: "open", label: "Cần làm" }, { value: "all", label: "Tất cả" }]} />}>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { lg: "repeat(2, minmax(0, 1fr))" } }}>
        {visibleFollowUps.map((followUp) => {
          const lead = leads.find((item) => item.id === followUp.leadId);
          return (
            <Box component="article" key={followUp.id} sx={seoTileSx}>
              <Box sx={{ alignItems: "flex-start", display: "flex", gap: 2, justifyContent: "space-between" }}>
                <Box sx={{ display: "flex", gap: 1.5, minWidth: 0 }}>
                  <Box component="span" sx={{ bgcolor: "info.light", borderRadius: 2, color: "primary.main", display: "grid", flexShrink: 0, height: 44, placeItems: "center", width: 44 }}>
                    {followUp.type === "call" ? <PhoneIcon /> : <CalendarMonthIcon />}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography component="h3" variant="subtitle1">{followUp.title}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{lead?.schoolName ?? "Không rõ trường"} · {followUp.ownerName}</Typography>
                  </Box>
                </Box>
                <SeoBadge tone="warning" label={formatDate(followUp.dueAt)} />
              </Box>
              <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
                <Button variant="outlined" size="small" onClick={() => lead ? onSelectLead(lead.id) : undefined}>Mở hồ sơ</Button>
              </Box>
            </Box>
          );
        })}
      </Box>
    </DashboardSectionCard>
  );
}

export function SeoHandoverWorkspace({ leads, opportunities, handovers, onOpenLeaf, onUpdateLeadStatus }: {
  leads: SeoSchoolLead[];
  opportunities: SeoOpportunity[];
  handovers: SeoHandoverRequest[];
  onOpenLeaf: (leafId: string) => void;
  onUpdateLeadStatus: (leadId: string, status: SeoLeadStatus) => void;
}) {
  const handoverLeads = leads.filter((lead) => lead.status === "won_pending_setup" || lead.status === "active");
  const requests = handoverLeads.map((lead) => ({
    lead,
    request: handovers.find((item) => item.leadId === lead.id),
    opportunity: opportunities.find((item) => item.leadId === lead.id),
  }));
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { lg: "minmax(0,1fr) 380px" } }}>
      <DashboardSectionCard title="Bàn giao triển khai" description="Deal đã chốt sẽ nằm ở đây trước khi quản lý trung tâm tạo lớp, cấp giáo viên và import học sinh.">
        <Stack spacing={1.5}>
          {requests.map(({ lead, opportunity, request }) => {
            const checklist = request?.checklist ?? [
              { id: "contract", label: "Có xác nhận chốt/hợp đồng nguyên tắc", done: lead.probability >= 90 },
              { id: "pnl", label: "P&L đạt margin tối thiểu", done: opportunity ? calculateSeoPnlSummary(opportunity).marginRate >= 0.28 : false },
              { id: "scope", label: "Xác định trung tâm phụ trách", done: true },
              { id: "classes", label: "Có danh sách lớp dự kiến", done: false },
            ];
            const doneCount = checklist.filter((item) => item.done).length;
            const ready = doneCount >= checklist.length - 1;
            return (
              <Box component="article" key={lead.id} sx={seoTileSx}>
                <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" }}>
                  <Box>
                    <Typography component="h3" variant="subtitle1">{lead.schoolName}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{opportunity?.code ?? "Chưa có P&L"} · {lead.expectedClasses} lớp dự kiến</Typography>
                  </Box>
                  <SeoBadge label={lead.status === "active" ? "Active" : ready ? "Sẵn sàng" : "Thiếu dữ liệu"} tone={lead.status === "active" ? "success" : ready ? "warning" : "outline"} />
                </Box>
                <Box sx={{ display: "grid", gap: 1, mt: 2 }}>
                  {checklist.map((item) => (
                    <Box key={item.id} sx={{ alignItems: "center", display: "flex", gap: 1 }}>
                      <CheckCircleIcon fontSize="small" sx={{ color: item.done ? "success.main" : "action.disabled" }} />
                      <Typography variant="body2" color={item.done ? "text.primary" : "text.secondary"}>{item.label}</Typography>
                    </Box>
                  ))}
                </Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "flex-end", mt: 2 }}>
                  <Button variant="outlined" size="small" onClick={() => onOpenLeaf("seo-pnl")}>Xem P&amp;L</Button>
                  <Button variant="contained" size="small" disabled={!ready || lead.status === "active"} onClick={() => onUpdateLeadStatus(lead.id, "active")}>Duyệt active</Button>
                </Box>
              </Box>
            );
          })}
          {!requests.length ? (
            <Typography variant="body2" color="text.secondary" sx={{ bgcolor: "grey.50", border: "1px dashed", borderColor: "divider", borderRadius: 2, px: 2, py: 5, textAlign: "center" }}>
              Chưa có trường nào ở trạng thái chờ triển khai.
            </Typography>
          ) : null}
        </Stack>
      </DashboardSectionCard>
      <DashboardSectionCard title="Sau khi Active" description="Các thao tác vận hành được mở ở module quản lý trung tâm, không nằm trong quyền SEO.">
        <Stack spacing={1.5}>
          <HandoverPermission label="Cấp quyền giáo viên" />
          <HandoverPermission label="Tạo lớp theo năm học" />
          <HandoverPermission label="Import học sinh" />
          <HandoverPermission label="Gán học liệu và quiz" />
        </Stack>
        <Button variant="contained" fullWidth sx={{ mt: 2 }} onClick={() => onOpenLeaf("admin-centers")}>Mở quản lý cơ sở</Button>
      </DashboardSectionCard>
    </Box>
  );
}
