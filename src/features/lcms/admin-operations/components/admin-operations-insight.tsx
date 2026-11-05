import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, type Theme } from "@mui/material/styles";
import { type ReactNode } from "react";
import { type LmsEducationUnitDTO } from "@/features/lms/infrastructure/lms-dashboard-api";
import type { ClassroomSnapshot } from "@/domain/school/classroom-types";
import { LcmsStatusChip } from "@/features/lcms/components/admin-ui";

type Tone = "blue" | "emerald" | "violet" | "amber" | "rose";

const PANEL_BG = "#f6f4ff";
const PANEL_BORDER = "#dfdcff";
const PANEL_DIVIDER = "#e3dfff";
const PANEL_EYEBROW = "#7068c9";
const ACCENT = "#5b5cf6";
const CARD_BORDER = "#dfe7f2";
const SOFT_BG = "#fbfdff";
const DASHED_BORDER = "#cfd9e8";

const paletteByTone = { blue: "info", emerald: "success", violet: "secondary", amber: "warning", rose: "error" } as const;

/** Tinted surface + readable text for a tone (tint is background-only, border and text use the solid main/dark). */
const toneSx = (tone: Tone, border = 0.3) => (theme: Theme) => {
  const color = theme.palette[paletteByTone[tone]];
  return { bgcolor: alpha(color.main, 0.08), borderColor: alpha(color.main, border), color: color.dark };
};

const cardSx = {
  bgcolor: "background.paper",
  border: "1px solid",
  borderColor: CARD_BORDER,
  borderRadius: "18px",
  boxShadow: "0 18px 50px -44px rgba(15,23,42,0.6)",
  p: 2,
} as const;
const eyebrowSx = { fontWeight: "fontWeightBold", textTransform: "uppercase", typography: "caption" } as const;
const titleSx = { fontWeight: "fontWeightBold", typography: "body2" } as const;

export function UnitInsightRail({
  isSchool,
  onImport,
  studentTotal,
  unit,
  unitClasses,
}: {
  isSchool: boolean;
  onImport: () => void;
  studentTotal: number;
  unit: LmsEducationUnitDTO;
  unitClasses: number;
}) {
  return (
    <Stack component="aside" spacing={2}>
      <Box sx={{ bgcolor: PANEL_BG, border: "1px solid", borderColor: PANEL_BORDER, borderRadius: "18px", boxShadow: "0 18px 50px -44px rgba(15,23,42,0.6)", overflow: "hidden" }}>
        <Box sx={{ borderBottom: "1px solid", borderColor: PANEL_DIVIDER, px: 2, py: 1.5 }}>
          <Typography sx={{ ...eyebrowSx, color: PANEL_EYEBROW }}>Admin → Teacher</Typography>
          <Typography component="h4" sx={{ ...titleSx, mt: 0.5 }}>Dữ liệu đẩy sang LMS</Typography>
        </Box>
        <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", p: 1.5 }}>
          <DetailStat label="Lớp" value={unitClasses} tone="blue" />
          <DetailStat label="Học sinh" value={studentTotal.toLocaleString("vi-VN")} tone="emerald" />
          <DetailStat label="Mã" value={unit.code || "NO-CODE"} tone="violet" wide />
        </Box>
        {isSchool ? (
          <Box sx={{ borderTop: "1px solid", borderColor: PANEL_DIVIDER, p: 1.5 }}>
            <Button
              type="button"
              variant="contained"
              size="small"
              fullWidth
              sx={{ bgcolor: ACCENT, boxShadow: "0 14px 35px -20px rgba(91,92,246,0.8)", color: "common.white", justifyContent: "center", "&:hover": { bgcolor: ACCENT } }}
              onClick={onImport}
            >
              Import danh sách lớp
            </Button>
          </Box>
        ) : null}
      </Box>

      <Box sx={cardSx}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "space-between" }}>
          <Typography component="h4" sx={titleSx}>Lịch sử hoạt động</Typography>
          <LcmsStatusChip tone="blue">Backend</LcmsStatusChip>
        </Box>
        <Typography variant="caption" color="text.secondary" component="p" sx={{ lineHeight: 1.75, mt: 1.5 }}>Không hiển thị sự kiện giả trong panel này. Mở Nhật ký hoạt động để xem audit event thực tế theo scope backend.</Typography>
      </Box>
    </Stack>
  );
}

export function ClassPreviewPanel({ classes, isSchool }: { classes: ClassroomSnapshot[]; isSchool: boolean }) {
  return (
    <Box sx={cardSx}>
      <Box sx={{ alignItems: { sm: "center" }, borderBottom: "1px solid", borderColor: "divider", display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1, justifyContent: { sm: "space-between" }, pb: 1.5 }}>
        <Box>
          <Typography sx={{ ...eyebrowSx, color: "text.disabled" }}>Danh sách lớp</Typography>
          <Typography component="h4" sx={{ ...titleSx, mt: 0.5 }}>{isSchool ? "Lớp thuộc trường này" : "Chọn trường để xem lớp"}</Typography>
        </Box>
        {isSchool ? <LcmsStatusChip tone={classes.length ? "emerald" : "amber"}>{classes.length ? `${classes.length} lớp` : "Chưa có lớp"}</LcmsStatusChip> : null}
      </Box>

      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { lg: "repeat(3, minmax(0, 1fr))" }, mt: 2 }}>
        {isSchool && classes.length ? (
          classes.slice(0, 3).map((classroom) => (
            <Box key={classroom.id} sx={{ bgcolor: SOFT_BG, border: "1px solid", borderColor: CARD_BORDER, borderRadius: "16px", p: 1.5 }}>
              <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1, justifyContent: "space-between" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography noWrap sx={titleSx}>{classroom.className}</Typography>
                  <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>{classroom.gradeLabel}</Typography>
                </Box>
                <LcmsStatusChip tone="blue">{classroom.studentCount} HS</LcmsStatusChip>
              </Box>
              <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", mt: 1.5 }}>
                <Box sx={[{ border: "1px solid", borderRadius: "12px", p: 1 }, toneSx("emerald", 0.2)]}>
                  <Typography variant="caption" component="p" sx={{ fontWeight: "fontWeightBold" }}>{classroom.completionRate}%</Typography>
                  <Typography variant="caption" component="p" sx={{ ...eyebrowSx, mt: 0.25, opacity: 0.7 }}>Hoàn thành</Typography>
                </Box>
                <Box sx={[{ border: "1px solid", borderRadius: "12px", p: 1 }, toneSx("amber", 0.2)]}>
                  <Typography variant="caption" component="p" sx={{ fontWeight: "fontWeightBold" }}>{classroom.riskStudents}</Typography>
                  <Typography variant="caption" component="p" sx={{ ...eyebrowSx, mt: 0.25, opacity: 0.7 }}>Cần hỗ trợ</Typography>
                </Box>
              </Box>
            </Box>
          ))
        ) : (
          <Box sx={{ bgcolor: SOFT_BG, border: "1px dashed", borderColor: DASHED_BORDER, borderRadius: "16px", gridColumn: { lg: "span 3" }, px: 2, py: 4, textAlign: "center" }}>
            <Typography sx={titleSx}>{isSchool ? "Chưa có lớp trong trường này" : "Chọn một trường học"}</Typography>
            <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>
              {isSchool ? "Dùng import danh sách lớp để tạo dữ liệu lớp và học sinh." : "Chi tiết lớp và học sinh sẽ hiển thị tại đây."}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}

export function DetailStat({
  label,
  tone,
  value,
  wide = false,
}: {
  label: string;
  tone: "blue" | "emerald" | "violet";
  value: ReactNode;
  wide?: boolean;
}) {
  return (
    <Box sx={[{ bgcolor: "background.paper", border: "1px solid", borderRadius: "14px", gridColumn: wide ? "span 2" : undefined, p: 1.5 }, (theme: Theme) => ({ borderColor: toneSx(tone, 0.4)(theme).borderColor, color: toneSx(tone)(theme).color })]}>
      <Typography component="p" sx={{ ...eyebrowSx, opacity: 0.75 }}>{label}</Typography>
      <Typography noWrap component="p" variant="body1" sx={{ color: "text.primary", fontWeight: "fontWeightBold", mt: 0.5 }}>{value}</Typography>
    </Box>
  );
}

export function TimelineItem({
  detail,
  icon,
  title,
  tone,
}: {
  detail: string;
  icon: ReactNode;
  title: string;
  tone: "blue" | "emerald" | "amber";
}) {
  return (
    <Box sx={{ display: "flex", gap: 1.5 }}>
      <Box component="span" sx={[{ border: "1px solid", borderRadius: "50%", display: "grid", flexShrink: 0, height: 32, placeItems: "center", width: 32 }, toneSx(tone, 0.4)]}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" component="p" sx={{ color: "text.primary", fontWeight: "fontWeightBold" }}>{title}</Typography>
        <Typography variant="caption" color="text.secondary" component="p" sx={{ display: "-webkit-box", lineHeight: 1.75, mt: 0.25, overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 }}>{detail}</Typography>
      </Box>
    </Box>
  );
}

const avatarSizeSx = {
  lg: { height: 56, typography: "body2", width: 56 },
  md: { height: 40, typography: "caption", width: 40 },
  sm: { height: 32, typography: "caption", width: 32 },
} as const;

export function UnitAvatar({ size = "md", unit }: { size?: "sm" | "md" | "lg"; unit: LmsEducationUnitDTO }) {
  const initials = unit.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const sizeSx = avatarSizeSx[size];

  if (unit.avatarUrl) {
    return <Box component="img" src={unit.avatarUrl} alt={unit.name} sx={{ ...sizeSx, border: "1px solid", borderColor: "divider", borderRadius: 2, boxShadow: 1, flexShrink: 0, objectFit: "cover" }} />;
  }

  const tone: Tone = unit.type === "system" ? "rose" : unit.type === "center" ? "emerald" : "blue";

  return (
    <Box component="span" sx={[{ ...sizeSx, border: "1px solid", borderRadius: 2, display: "grid", flexShrink: 0, fontWeight: "fontWeightBold", placeItems: "center" }, toneSx(tone, 0.2)]}>
      {initials || "ERG"}
    </Box>
  );
}

export function UnitTypeBadge({ type }: { type?: string }) {
  const label = type === "system" ? "Hệ thống" : type === "center" ? "Trung tâm" : "Trường học";
  const tone: Tone = type === "system" ? "rose" : type === "center" ? "emerald" : "blue";

  return (
    <Box component="span" sx={[{ border: "1px solid", borderRadius: 9999, fontWeight: "fontWeightBold", letterSpacing: "0.05em", px: 1, py: 0.25, textTransform: "uppercase", typography: "caption" }, toneSx(tone, 0.2)]}>{label}</Box>
  );
}

export function unitRank(type?: string) {
  if (type === "system") return 0;
  if (type === "center") return 1;
  return 2;
}

export function sortEducationUnits(units: LmsEducationUnitDTO[]) {
  return [...units].sort((a, b) => unitRank(a.type) - unitRank(b.type) || a.name.localeCompare(b.name, "vi"));
}
