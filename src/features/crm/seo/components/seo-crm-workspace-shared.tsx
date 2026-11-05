import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ComponentProps, ReactNode } from "react";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import type { SeoLeadStatus, SeoSchoolLead } from "@/features/crm/seo/types/seo-crm-types";
import type { DashboardLeaf } from "@/layouts/dashboard/types/dashboard-types";

type BadgeTone = "primary" | "secondary" | "success" | "warning" | "danger" | "outline";

const ERG_TONE = { primary: "info", secondary: "neutral", success: "success", warning: "warning", danger: "error", outline: "neutral" } as const;

/** Bordered white tile used across the SEO CRM workspaces. */
export const seoTileSx = { bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 2, p: 2 } as const;

export function toErgTone(tone: BadgeTone): ComponentProps<typeof ErgStatusChip>["tone"] {
  return ERG_TONE[tone];
}

export function SeoBadge({ tone, label }: { tone: BadgeTone; label: ReactNode }) {
  return <ErgStatusChip tone={toErgTone(tone)} label={label} />;
}

export const pipelineStatuses: SeoLeadStatus[] = [
  "new_lead", "consulted", "waiting_decision", "negotiating", "won_pending_setup", "active",
];

export const statusLabelMap: Record<SeoLeadStatus, string> = {
  new_lead: "Lead mới",
  consulted: "Đã tư vấn",
  waiting_decision: "Chờ chốt",
  negotiating: "Đàm phán",
  won_pending_setup: "Chờ triển khai",
  active: "Active",
  paused: "Tạm dừng",
  lost: "Rớt deal",
};

export const statusToneMap: Record<SeoLeadStatus, BadgeTone> = {
  new_lead: "outline", consulted: "secondary", waiting_decision: "warning", negotiating: "primary",
  won_pending_setup: "warning", active: "success", paused: "outline", lost: "danger",
};

export function SeoCrmLoading() {
  return (
    <Stack spacing={2}>
      <Skeleton variant="rounded" height={112} />
      <Skeleton variant="rounded" height={280} />
    </Stack>
  );
}

export function SeoActions({ activeVariant, onOpenLeaf }: { activeVariant: DashboardLeaf["variant"]; onOpenLeaf: (leafId: string) => void }) {
  if (activeVariant === "seo-handover") {
    return <Button variant="contained" onClick={() => onOpenLeaf("admin-centers")}>Sang quản lý cơ sở</Button>;
  }
  if (activeVariant === "seo-pnl" || activeVariant === "seo-opportunities") {
    return <Button variant="contained" onClick={() => onOpenLeaf("seo-handover")}>Xem bàn giao</Button>;
  }
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      <Button variant="outlined" onClick={() => onOpenLeaf("seo-pnl")}>Mở P&amp;L</Button>
      <Button variant="contained" onClick={() => onOpenLeaf("seo-schools")}>Danh sách trường</Button>
    </Box>
  );
}

export function SeoScopeSummary({ leads }: { leads: SeoSchoolLead[] }) {
  const activeCount = leads.filter((lead) => lead.status === "active").length;
  const pendingSetupCount = leads.filter((lead) => lead.status === "won_pending_setup").length;
  return (
    <Box sx={{ alignItems: { md: "center" }, display: "grid", gap: 1.5, gridTemplateColumns: { md: "minmax(0,1fr) auto" } }}>
      <Box>
        <Typography variant="caption" color="text.disabled" component="p" sx={{ fontWeight: "fontWeightMedium" }}>Luồng dữ liệu</Typography>
        <Typography variant="body2" sx={{ fontWeight: "fontWeightBold", mt: 0.5 }}>
          SEO tạo lead và P&amp;L trước, quản lý trung tâm chỉ nhận quyền vận hành khi trường chuyển Active.
        </Typography>
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <SeoBadge tone="warning" label={`${pendingSetupCount} chờ triển khai`} />
        <SeoBadge tone="success" label={`${activeCount} active`} />
      </Box>
    </Box>
  );
}

export function HandoverPermission({ label }: { label: string }) {
  return (
    <Box sx={{ ...seoTileSx, alignItems: "center", display: "flex", gap: 1.5, p: 1.5 }}>
      <Box component="span" sx={{ bgcolor: "success.light", borderRadius: 2, color: "success.dark", display: "grid", height: 36, placeItems: "center", width: 36 }}>
        <CheckCircleIcon fontSize="small" />
      </Box>
      <Typography variant="body2" sx={{ fontWeight: "fontWeightBold" }}>{label}</Typography>
    </Box>
  );
}

export function DecisionLine({ label, ok, value }: { label: string; ok: boolean; value: string }) {
  return (
    <Box sx={{ ...seoTileSx, alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between", p: 1.5 }}>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: "fontWeightBold" }}>{label}</Typography>
      <Typography variant="body2" color={ok ? "success.dark" : "error.dark"} sx={{ fontWeight: "fontWeightBold" }}>{value}</Typography>
    </Box>
  );
}

export function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={seoTileSx}>
      <Typography variant="caption" color="text.disabled" component="div" sx={{ fontWeight: "fontWeightMedium" }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: "fontWeightBold", mt: 1 }}>{value}</Typography>
    </Box>
  );
}

export function MiniValue({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.disabled" component="div" sx={{ fontWeight: "fontWeightMedium" }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: "fontWeightBold", mt: 0.5 }}>{value}</Typography>
    </Box>
  );
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(value);
}

export function formatCurrencyCompact(value: number) {
  if (Math.abs(value) >= 1_000_000_000) return `${formatCurrency(value / 1_000_000_000)} tỷ`;
  if (Math.abs(value) >= 1_000_000) return `${formatCurrency(value / 1_000_000)} triệu`;
  return formatCurrency(value);
}

export function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" }).format(date);
}
