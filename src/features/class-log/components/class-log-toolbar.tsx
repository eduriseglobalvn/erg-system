import Box from "@mui/material/Box";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import MenuBookIcon from "@mui/icons-material/MenuBook";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { classLogText, sessionOptions, statusOptions } from "../domain/class-log-copy";

export const selectSx = { "& .MuiOutlinedInput-root": { bgcolor: "background.paper", borderRadius: `${t.radius.control}px`, fontSize: t.type.small.fontSize, height: 40, minHeight: 40 } } as const;

type FilterProps = { session: string; status: string; onSession: (value: string) => void; onStatus: (value: string) => void };

/** Session and status filters of the teacher's own book. */
export function ClassLogFilters(p: FilterProps) {
  return (
    <>
      <ErgSelect onChange={(e) => p.onSession(e.target.value)} options={sessionOptions.map((o) => ({ ...o }))} size="small" slotProps={{ htmlInput: { "aria-label": "Buổi" }, select: { displayEmpty: true } }} sx={{ ...selectSx, width: 130 }} value={p.session} />
      <ErgSelect onChange={(e) => p.onStatus(e.target.value)} options={statusOptions.map((o) => ({ ...o }))} size="small" slotProps={{ htmlInput: { "aria-label": "Trạng thái" }, select: { displayEmpty: true } }} sx={{ ...selectSx, width: 170 }} value={p.status} />
    </>
  );
}

export function CurriculumButton({ onClick }: { onClick: () => void }) {
  return <ErgButton onClick={onClick} startIcon={<MenuBookIcon />} variant="outlined">{classLogText.curriculumButton}</ErgButton>;
}

export function WeekStepper({ weekNo, rangeLabel, onStep }: { weekNo?: number; rangeLabel: string; onStep: (direction: -1 | 1) => void }) {
  return (
    <Box sx={{ alignItems: "center", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, bgcolor: "background.paper", display: "flex", height: 40, overflow: "hidden" }}>
      <ErgIconButton label="Tuần trước" onClick={() => onStep(-1)} size="small" sx={{ height: 40, width: 40 }}><ChevronLeftIcon /></ErgIconButton>
      <Box sx={{ alignItems: "center", borderInline: `1px solid ${t.color.border}`, display: "flex", fontSize: t.type.small.fontSize, gap: 1, height: "100%", px: 1.5 }}>
        {weekNo ? <Box component="strong" sx={{ fontWeight: t.type.label.fontWeight }}>{`Tuần ${weekNo}`}</Box> : null}
        <Box component="span" sx={{ color: t.color.textMuted }}>{rangeLabel}</Box>
      </Box>
      <ErgIconButton label="Tuần sau" onClick={() => onStep(1)} size="small" sx={{ height: 40, width: 40 }}><ChevronRightIcon /></ErgIconButton>
    </Box>
  );
}
