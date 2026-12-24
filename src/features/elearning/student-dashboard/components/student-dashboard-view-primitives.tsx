import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type {
  StudentAssignmentStatus,
  StudentTeacherAnnouncement,
} from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import {
  MUI_PRIMARY,
  MUI_TEXT,
  MUI_MUTED,
  MUI_BORDER,
  MUI_DIVIDER,
  elevatedCardSx,
  elevatedPaperSx,
  primaryButtonSx,
  Stack,
} from "@/features/elearning/student-dashboard/components/student-dashboard-workspace-styles";
import { ergAlpha } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ergMobileDockAnchor } from "@/components/portal/erg-mobile-dock";

export function PageHeader({ description, icon, title }: { description: string; icon: ReactNode; title: string }) {
  return (
    <Card sx={elevatedCardSx}>
      <CardContent sx={{ py: 2.2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ bgcolor: ergAlpha(MUI_PRIMARY, 0.08), border: `1px solid ${ergAlpha(MUI_PRIMARY, 0.14)}`, borderRadius: 2.5, color: MUI_PRIMARY, display: "grid", height: 44, placeItems: "center", width: 44 }}>
            {icon}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ color: MUI_TEXT, fontWeight: 600, lineHeight: 1.15 }}>{title}</Typography>
            <Typography variant="body2" sx={{ color: MUI_MUTED, mt: 0.25 }}>{description}</Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function SectionCard({ action, children, title }: { action?: ReactNode; children: ReactNode; title: string }) {
  return (
    <Card sx={{ ...elevatedCardSx, borderColor: ergEnterpriseTokens.color.border, borderRadius: `${ergEnterpriseTokens.radius.card}px`, boxShadow: "none" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ borderBottom: `1px solid ${MUI_DIVIDER}`, px: 2.5, py: 1.75 }}>
        <Typography variant="subtitle1" sx={{ color: MUI_TEXT, fontWeight: 600 }}>{title}</Typography>
        {action}
      </Stack>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>{children}</CardContent>
    </Card>
  );
}

export function AnnouncementCard({ announcement, selected }: { announcement: StudentTeacherAnnouncement; selected: boolean }) {
  return (
    <Paper id={`student-announcement-${announcement.id}`} sx={{ bgcolor: selected ? ergAlpha(MUI_PRIMARY, 0.035) : ergEnterpriseTokens.color.surface, border: `1px solid ${selected ? ergAlpha(MUI_PRIMARY, 0.22) : MUI_DIVIDER}`, borderLeft: `4px solid ${announcement.isPinned ? MUI_PRIMARY : "transparent"}`, borderRadius: "14px", boxShadow: "none", p: { xs: 1.4, md: 1.65 }, transition: "background 160ms ease, border-color 160ms ease", "&:hover": { bgcolor: ergEnterpriseTokens.color.surfaceSubtle, borderColor: ergAlpha(MUI_PRIMARY, 0.18) } }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between">
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 0.75 }}>
            {announcement.isPinned ? <Chip label="Pinned" size="small" sx={{ bgcolor: ergAlpha(MUI_PRIMARY, 0.08), color: MUI_PRIMARY, fontWeight: 850 }} /> : null}
            {announcement.targetLabel ? <Chip label={announcement.targetLabel} size="small" variant="outlined" /> : null}
          </Stack>
          <Typography variant="subtitle2" sx={{ mt: 1, color: MUI_TEXT, fontWeight: 600 }}>{announcement.title}</Typography>
          <Typography variant="body2" sx={{ mt: 0.75, color: MUI_MUTED, lineHeight: 1.7 }}>{announcement.content}</Typography>
        </Box>
        <Box sx={{ flexShrink: 0, textAlign: { xs: "left", sm: "right" } }}>
          {announcement.teacherName ? <Typography variant="body2" sx={{ fontWeight: 600 }}>{announcement.teacherName}</Typography> : null}
          <Typography variant="caption" color="text.secondary">{announcement.createdAtLabel}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

export function AnnouncementToast({ announcement, copy, open, onClose, onOpenDetail, onSnooze }: { announcement: StudentTeacherAnnouncement; copy: DashboardCopy; open: boolean; onClose: () => void; onOpenDetail: (announcementId: string) => void; onSnooze: (announcementId: string) => void }) {
  if (!open) return null;
  return (
    <Card sx={{ bottom: { xs: ergMobileDockAnchor(8), md: 18 }, border: `1px solid ${MUI_BORDER}`, borderRadius: { xs: 2.75, sm: 3 }, boxShadow: "0 18px 54px rgba(15,23,42,0.16)", left: { xs: 14, sm: "auto" }, maxWidth: "calc(100vw - 32px)", position: "fixed", right: { xs: 14, sm: 18 }, width: { xs: "auto", sm: 368 }, zIndex: 1400 }}>
      <CardContent sx={{ p: { xs: 1.55, sm: 2.25 } }}>
        <Stack spacing={{ xs: 0.9, sm: 1.15 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip label={copy.announcementPinnedLabel} color="warning" size="small" />
            <Typography variant="caption" color="text.secondary">{copy.announcementPopupAutoDismiss}</Typography>
          </Stack>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{announcement.title}</Typography>
          <Typography variant="body2" sx={{ color: MUI_MUTED, display: "-webkit-box", lineHeight: 1.55, overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: { xs: 2, sm: 4 } }}>{announcement.content}</Typography>
          <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ flexWrap: "wrap", rowGap: 1 }}>
            <Button size="small" variant="text" onClick={() => onSnooze(announcement.id)} sx={{ borderRadius: 999, display: { xs: "none", sm: "inline-flex" }, fontWeight: 600 }}>{copy.announcementPopupSnooze}</Button>
            <Button size="small" variant="outlined" onClick={onClose} sx={{ borderRadius: 999, fontWeight: 600 }}>{copy.announcementPopupDismiss}</Button>
            <Button size="small" variant="contained" onClick={() => onOpenDetail(announcement.id)} sx={{ ...primaryButtonSx, borderRadius: 999 }}>{copy.announcementPopupAction}</Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function StatusChip({ label, status }: { label: string; status: StudentAssignmentStatus }) {
  const color = status === "submitted" ? "success" : status === "overdue" ? "error" : status === "in_progress" ? "info" : "default";
  return <Chip color={color} label={label} size="small" sx={{ borderRadius: 2, fontWeight: 600 }} />;
}

export function EmptyPanel({ description, title }: { description: string; title: string }) {
  return (
    <Paper sx={{ ...elevatedPaperSx, p: 2.2, bgcolor: "background.default" }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{description}</Typography>
    </Paper>
  );
}

export function SkeletonRow() {
  return (
    <Paper sx={{ ...elevatedPaperSx, p: 1.5 }}>
      <Box sx={{ display: "grid", gap: 1, opacity: 0.78 }}>
        <Box sx={{ bgcolor: "rgba(145,158,171,0.18)", borderRadius: 1, height: 16, width: "42%" }} />
        <Box sx={{ bgcolor: "rgba(145,158,171,0.14)", borderRadius: 1, height: 12, width: "70%" }} />
        <Box sx={{ bgcolor: "rgba(145,158,171,0.14)", borderRadius: 5, height: 10, width: "100%" }} />
      </Box>
    </Paper>
  );
}
