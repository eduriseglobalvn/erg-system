import SearchIcon from "@mui/icons-material/Search";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";

import { DashboardSectionCard } from "@/components/dashboard/dashboard-page-shell";
import { AppSelect } from "@/components/erg-mui/app-select";
import type { SeoLeadStatus, SeoSchoolLead } from "@/features/crm/seo/types/seo-crm-types";
import {
  formatDate, InfoLine, MiniValue, pipelineStatuses, statusLabelMap, statusToneMap, SeoBadge, seoTileSx,
} from "@/features/crm/seo/components/seo-crm-workspace-shared";

export function SeoSchoolPipeline({ filteredLeads, query, selectedLead, statusFilter, onQueryChange, onSelectLead, onStatusFilterChange, onUpdateLeadStatus }: {
  filteredLeads: SeoSchoolLead[];
  query: string;
  selectedLead?: SeoSchoolLead;
  statusFilter: string;
  onQueryChange: (value: string) => void;
  onSelectLead: (leadId: string) => void;
  onStatusFilterChange: (value: string) => void;
  onUpdateLeadStatus: (leadId: string, status: SeoLeadStatus) => void;
}) {
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { lg: "minmax(0,520px) minmax(0,1fr)" } }}>
      <DashboardSectionCard title="Danh sách trường đã tư vấn" description="SEO lọc theo tình trạng để biết trường nào cần gọi lại, trường nào chờ chốt, trường nào đã sang vận hành.">
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { md: "minmax(0,1fr) 210px" } }}>
          <Box component="label" sx={{ position: "relative" }}>
            <SearchIcon fontSize="small" sx={{ color: "text.disabled", left: 12, pointerEvents: "none", position: "absolute", top: "50%", transform: "translateY(-50%)", zIndex: 1 }} />
            <TextField size="small" fullWidth value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Tìm trường, quận, người liên hệ..." sx={{ "& .MuiInputBase-input": { pl: "1.5rem" } }} />
          </Box>
          <AppSelect value={statusFilter} onChange={(event) => onStatusFilterChange(event.target.value)}>
            <option value="all">Tất cả tình trạng</option>
            {([...pipelineStatuses, "paused", "lost"] as SeoLeadStatus[]).map((status) => <option key={status} value={status}>{statusLabelMap[status]}</option>)}
          </AppSelect>
        </Box>
        <Stack spacing={1.5} sx={{ maxHeight: 650, mt: 2, overflowY: "auto", pr: 0.5 }}>
          {filteredLeads.map((lead) => {
            const selected = selectedLead?.id === lead.id;
            return (
              <ButtonBase
                key={lead.id}
                onClick={() => onSelectLead(lead.id)}
                sx={(theme) => ({
                  ...seoTileSx,
                  borderColor: selected ? "primary.main" : "divider",
                  boxShadow: selected ? `0 0 0 4px ${alpha(theme.palette.primary.main, 0.15)}` : "none",
                  display: "block",
                  textAlign: "left",
                  transition: "border-color 0.15s, background-color 0.15s",
                  width: "100%",
                  "&:hover": { bgcolor: "info.light", borderColor: "primary.main" },
                })}
              >
                <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography component="h3" variant="subtitle1">{lead.schoolName}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{lead.district}, {lead.province} · {lead.segment}</Typography>
                  </Box>
                  <SeoBadge tone={statusToneMap[lead.status]} label={statusLabelMap[lead.status]} />
                </Box>
                <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { sm: "repeat(3, minmax(0, 1fr))" }, mt: 2 }}>
                  <MiniValue label="Xác suất" value={`${lead.probability}%`} />
                  <MiniValue label="Lớp" value={String(lead.expectedClasses)} />
                  <MiniValue label="Follow-up" value={formatDate(lead.nextFollowUpAt)} />
                </Box>
              </ButtonBase>
            );
          })}
        </Stack>
      </DashboardSectionCard>
      {selectedLead ? <SchoolLeadDetail lead={selectedLead} onUpdateLeadStatus={onUpdateLeadStatus} /> : null}
    </Box>
  );
}

function SchoolLeadDetail({ lead, onUpdateLeadStatus }: { lead: SeoSchoolLead; onUpdateLeadStatus: (leadId: string, status: SeoLeadStatus) => void }) {
  return (
    <DashboardSectionCard title={lead.schoolName} description="Hồ sơ SEO của trường trước khi chuyển sang vận hành LMS." action={<SeoBadge tone={statusToneMap[lead.status]} label={statusLabelMap[lead.status]} />}>
      <Box sx={{ display: "grid", gap: 2 }}>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { md: "repeat(2, minmax(0, 1fr))" } }}>
          <InfoLine label="Người liên hệ" value={`${lead.contactName} · ${lead.contactRole}`} />
          <InfoLine label="Số điện thoại" value={lead.phone} />
          <InfoLine label="Nguồn lead" value={lead.source} />
          <InfoLine label="SEO phụ trách" value={lead.ownerName} />
          <InfoLine label="Quy mô dự kiến" value={`${lead.expectedClasses} lớp · ${lead.expectedStudents} học sinh`} />
          <InfoLine label="Lần chăm sóc gần nhất" value={formatDate(lead.lastTouchAt)} />
        </Box>
        <Box sx={{ ...seoTileSx, bgcolor: "grey.50" }}>
          <Box sx={{ alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between" }}>
            <Typography variant="subtitle2">Xác suất chốt</Typography>
            <Typography variant="subtitle2">{lead.probability}%</Typography>
          </Box>
          <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, lead.probability))} sx={{ borderRadius: 9999, height: 8, mt: 1.5 }} />
        </Box>
        <Box>
          <Typography component="h3" variant="subtitle2">Ghi chú tư vấn</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ...seoTileSx, lineHeight: 1.75, mt: 1 }}>{lead.notes}</Typography>
        </Box>
        <Box>
          <Typography component="h3" variant="subtitle2">Rủi ro cần xử lý</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>{lead.risks.map((risk) => <SeoBadge key={risk} tone="warning" label={risk} />)}</Box>
        </Box>
        <Box sx={seoTileSx}>
          <Box component="label" sx={{ display: "grid", gap: 0.75 }}>
            <Typography component="span" variant="caption" color="text.disabled" sx={{ fontWeight: "fontWeightMedium" }}>Cập nhật tình trạng</Typography>
            <AppSelect value={lead.status} onChange={(event) => onUpdateLeadStatus(lead.id, event.target.value as SeoLeadStatus)}>
              {([...pipelineStatuses, "paused", "lost"] as SeoLeadStatus[]).map((status) => <option key={status} value={status}>{statusLabelMap[status]}</option>)}
            </AppSelect>
          </Box>
        </Box>
      </Box>
    </DashboardSectionCard>
  );
}
