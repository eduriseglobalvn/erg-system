import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { periodRangeLabel, ppctLag, type RailGroup } from "../attendance-model";

const { classLog, color, radius } = ergEnterpriseTokens;

type Props = { dirty: boolean; groups: RailGroup[]; onSelect: (key: string) => void; selectedKey: string | null };

/** A cached period from before `started` counts as begun once it has happened. */
function lessonPhase({ periods }: RailGroup) {
  if (periods.every((item) => item.happened)) return { label: "Đã dạy", tone: "success" } as const;
  return periods.some((item) => item.started ?? item.happened) ? { label: "Đang dạy", tone: "info" } as const : { label: "Chưa tới giờ", tone: "neutral" } as const;
}

/** One card per lesson of the day with where it stands; behind the plan and unsaved are added only when true. */
export function PeriodRail({ dirty, groups, onSelect, selectedKey }: Props) {
  return (
    <Box aria-label="Tiết trong ngày" component="nav" sx={{ display: "grid", gap: 1.25, gridAutoColumns: { md: "minmax(160px, 1fr)", xs: "minmax(150px, 1fr)" }, gridAutoFlow: "column", mx: { md: 0, xs: -2 }, overflowX: "auto", px: { md: 0, xs: 2 }, scrollbarWidth: "none" }}>
      {groups.map((group) => {
        const selected = group.key === selectedKey;
        const lag = Math.max(...group.periods.map(ppctLag));
        const phase = lessonPhase(group);
        return (
          <ButtonBase
            aria-current={selected ? "true" : undefined}
            key={group.key}
            onClick={() => onSelect(group.key)}
            sx={{
              alignItems: "flex-start",
              bgcolor: color.surface,
              border: `1px solid ${selected ? color.primary : color.border}`,
              borderRadius: `${radius.card}px`,
              boxShadow: selected ? `inset 0 0 0 1px ${color.primary}` : "none",
              display: "flex",
              flexDirection: "column",
              gap: 0.75,
              justifyContent: "flex-start",
              p: 1.5,
              textAlign: "left",
            }}
          >
            <Box sx={{ alignItems: "center", display: "flex", gap: 0.75 }}>
              <Typography component="span" variant="subtitle2">{periodRangeLabel(group.periods)} · {group.className}</Typography>
              {selected && dirty ? <Box aria-label="Chưa lưu" component="span" role="img" sx={{ bgcolor: "warning.main", borderRadius: "50%", height: 8, width: 8 }} title="Chưa lưu" /> : null}
            </Box>
            <Box sx={{ alignItems: "center", columnGap: 1, display: "flex", flexWrap: "wrap", rowGap: 0.25 }}>
              <ErgStatusChip dot={false} label={phase.label} tone={phase.tone} />
              {lag > 0 ? <Typography component="span" sx={{ color: classLog.late.color }} variant="caption">chậm {lag} tiết</Typography> : null}
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
