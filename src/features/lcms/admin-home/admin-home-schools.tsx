import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

import { ActivitySparkline } from "@/features/lms/home-activity/home-activity-sparkline";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { AdminHomeSchoolRow } from "./admin-home-model";

export const panelSx = {
  bgcolor: "background.paper",
  border: `1px solid ${t.color.border}`,
  borderRadius: `${t.radius.card}px`,
} as const;

const STATUS = {
  active: { label: "Đang vận hành", tint: t.statusTint.success },
  onboarding: { label: "Đang triển khai", tint: t.statusTint.warning },
  paused: { label: "Tạm dừng", tint: t.statusTint.neutral },
  archived: { label: "Đã lưu trữ", tint: t.statusTint.neutral },
} as const;

// Name | status | learners | classes | 7-day hand-ins (placed share without activity data), one grid so header and rows line up.
const columns = { xs: "minmax(0,1fr) auto", md: "minmax(0,1.6fr) 140px 88px 64px minmax(120px,1fr) 20px" };
const desktopOnly = { display: { xs: "none", md: "block" } } as const;

export function AdminHomeSchools({ loading, rows, sparks, onOpen, onOpenAll }: {
  loading: boolean;
  /** Hand-ins of the last 7 days per school id; when given, the last column shows them instead of the placed share. */
  sparks?: ReadonlyMap<string, readonly number[]>;
  rows: AdminHomeSchoolRow[];
  onOpen: (schoolId: string) => void;
  onOpenAll: () => void;
}) {
  return (
    <Box component="section" aria-labelledby="admin-home-schools" sx={{ ...panelSx, minWidth: 0, overflow: "hidden" }}>
      <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between", px: 2.5, py: 1.75 }}>
        <Typography component="h2" id="admin-home-schools" variant="h5">Trường liên kết</Typography>
        <Button onClick={onOpenAll} size="small" variant="text">Xem tất cả</Button>
      </Box>
      <Box sx={{ bgcolor: t.color.surfaceMuted, borderBlock: `1px solid ${t.color.divider}`, color: "text.secondary", display: { xs: "none", md: "grid" }, gap: 2, gridTemplateColumns: columns, px: 2.5, py: 1, typography: "caption" }}>
        <span>Trường</span><span>Trạng thái</span><Box component="span" sx={{ textAlign: "right" }}>Người học</Box><Box component="span" sx={{ textAlign: "right" }}>Lớp</Box><span>{sparks ? "Bài nộp 7 ngày" : "Đã xếp môn"}</span><span />
      </Box>
      {loading
        ? Array.from({ length: 2 }).map((_, index) => <Skeleton height={44} key={index} sx={{ mx: 2.5, my: 1.25 }} variant="rounded" />)
        : rows.length === 0
          ? <Typography color="text.secondary" sx={{ px: 2.5, py: 4 }}>Chưa có trường nào. Thêm trường trong Quản lý trường học.</Typography>
          : rows.map((row, index) => <SchoolRow divider={index > 0} key={row.id} onOpen={onOpen} row={row} spark={sparks ? sparks.get(row.id) ?? NO_HAND_INS : undefined} />)}
    </Box>
  );
}

const NO_HAND_INS = [0, 0, 0, 0, 0, 0, 0];

function SchoolRow({ divider, row, spark, onOpen }: { divider: boolean; row: AdminHomeSchoolRow; spark?: readonly number[]; onOpen: (schoolId: string) => void }) {
  const status = STATUS[row.status] ?? STATUS.paused;
  const percent = row.placedRate === null ? null : Math.floor(row.placedRate * 100);
  return (
    <ButtonBase
      onClick={() => onOpen(row.id)}
      sx={{
        alignItems: "center",
        borderTop: divider ? `1px solid ${t.color.divider}` : "none",
        display: "grid",
        gap: 2,
        gridTemplateColumns: columns,
        minHeight: 60,
        px: 2.5,
        py: 1.25,
        textAlign: "left",
        transition: `background-color ${t.motion.duration.fast}ms ${t.motion.easing.standard}`,
        width: "100%",
        "&:hover": { bgcolor: t.color.surfaceMuted },
      }}
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minWidth: 0 }}>
        <Box aria-hidden sx={{ alignItems: "center", bgcolor: t.color.primarySofter, borderRadius: `${t.radius.sm}px`, color: "primary.dark", display: { xs: "flex", md: "none" }, flexShrink: 0, height: 28, justifyContent: "center", typography: "caption", fontWeight: "fontWeightBold", width: 28 }}>
          {schoolInitials(row.name)}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap variant="subtitle2">{row.name}</Typography>
          <Typography color="text.secondary" component="p" sx={{ display: { md: "none" } }} variant="caption">
            {row.classCount} lớp · {row.studentCount} HS
          </Typography>
        </Box>
      </Box>
      <Box component="span" sx={{ alignItems: "center", bgcolor: status.tint.bg, borderRadius: `${t.radius.chip}px`, color: status.tint.color, display: "inline-flex", gap: 0.75, justifySelf: "start", px: 1.25, py: 0.25, typography: "caption", whiteSpace: "nowrap" }}>
        <Box component="span" sx={{ bgcolor: status.tint.dot, borderRadius: "50%", height: 6, width: 6 }} />
        {status.label}
      </Box>
      <Typography sx={{ ...desktopOnly, fontVariantNumeric: "tabular-nums", textAlign: "right" }} variant="body2">{row.studentCount}</Typography>
      <Typography sx={{ ...desktopOnly, fontVariantNumeric: "tabular-nums", textAlign: "right" }} variant="body2">{row.classCount}</Typography>
      <Box sx={{ ...desktopOnly, alignItems: "center", gap: 1.25 }}>
        {spark ? (
          <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}><ActivitySparkline height={24} values={spark} /></Box>
            <Typography aria-label={`${spark.reduce((sum, count) => sum + count, 0)} bài nộp trong 7 ngày`} sx={{ fontVariantNumeric: "tabular-nums", minWidth: 36, textAlign: "right" }} variant="caption">
              {spark.reduce((sum, count) => sum + count, 0).toLocaleString("vi-VN")}
            </Typography>
          </Box>
        ) : percent === null ? (
          <Typography color="text.disabled" variant="body2">—</Typography>
        ) : (
          <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
            <LinearProgress aria-label={`Đã xếp môn ${percent}%`} value={percent} variant="determinate" sx={{ bgcolor: t.color.divider, borderRadius: 99, flex: 1, height: 6, "& .MuiLinearProgress-bar": { borderRadius: 99 } }} />
            <Typography sx={{ fontVariantNumeric: "tabular-nums", minWidth: 36, textAlign: "right" }} variant="caption">{percent}%</Typography>
          </Box>
        )}
      </Box>
      <ChevronRightRoundedIcon sx={{ ...desktopOnly, color: "text.disabled" }} />
    </ButtonBase>
  );
}

/** "THCS Cầu Giấy" -> "CG": initials of the last two words, skipping the school-level prefix. */
export function schoolInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(-2).map((word) => word[0]).join("").toUpperCase() || "?";
}
