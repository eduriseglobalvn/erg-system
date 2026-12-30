import ScheduleIcon from "@mui/icons-material/Schedule";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { periodRangeLabel, ppctLag, type RailGroup } from "../attendance-model";

const { classLog, color, radius, size } = ergEnterpriseTokens;

type Props = { dirty: boolean; groups: RailGroup[]; onSelect: (key: string) => void; selectedKey: string | null };

/** One line per lesson; only what is out of the ordinary (not yet taught, behind the plan, unsaved) gets a mark. */
export function PeriodRail({ dirty, groups, onSelect, selectedKey }: Props) {
  return (
    <Box aria-label="Tiết trong ngày" component="nav" sx={{ display: "flex", flexWrap: { sm: "wrap", xs: "nowrap" }, gap: 1, overflowX: { sm: "visible", xs: "auto" } }}>
      {groups.map((group) => {
        const selected = group.key === selectedKey;
        const lag = Math.max(...group.periods.map(ppctLag));
        const upcoming = group.periods.every((item) => !item.happened);
        return (
          <ButtonBase
            aria-current={selected ? "true" : undefined}
            key={group.key}
            onClick={() => onSelect(group.key)}
            sx={{
              bgcolor: selected ? color.primarySofter : color.surface,
              border: `1px solid ${selected ? color.primary : color.border}`,
              borderRadius: `${radius.control}px`,
              color: selected ? "primary.main" : "text.primary",
              flex: "none",
              gap: 0.75,
              minHeight: { md: 40, xs: 44 },
              px: 1.5,
            }}
          >
            <Typography component="span" variant="subtitle2">{group.className}</Typography>
            <Typography color={selected ? "inherit" : "text.secondary"} component="span" variant="caption">{periodRangeLabel(group.periods)}</Typography>
            {upcoming ? <ScheduleIcon sx={{ color: "text.secondary", fontSize: size.iconSm }} titleAccess="Sắp tới" /> : null}
            {lag > 0 ? <Typography component="span" sx={{ color: classLog.late.color }} variant="caption">chậm {lag} tiết</Typography> : null}
            {selected && dirty ? <Box aria-label="Chưa lưu" component="span" role="img" sx={{ bgcolor: "warning.main", borderRadius: "50%", height: 8, width: 8 }} title="Chưa lưu" /> : null}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
