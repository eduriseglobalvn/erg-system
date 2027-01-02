import Box from "@mui/material/Box";
import HistoryIcon from "@mui/icons-material/History";

import { ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";

import { addDays, weekRangeLabel } from "../domain/class-log-week";
import { useChanges } from "../hooks/use-class-log-queries";
import { ClassLogChanges } from "./class-log-changes";
import { ClassLogFrame, type ClassLogHead } from "./class-log-frame";
import { WeekStepper } from "./class-log-toolbar";
import { PanelState } from "./class-log-ui";

type Props = ClassLogHead & { weekStart: string; classId?: string; onWeek: (weekStart: string) => void };

const SUNDAY_OFFSET = 6;

/** «Nhật ký sổ»: every edit of a period in the chosen week (all classes unless `classId` is set). */
export function ChangesPanel({ weekStart, classId = "", onWeek, ...head }: Props) {
  const query = useChanges(weekStart, classId);
  const count = query.data?.length ?? 0;
  return (
    <ClassLogFrame {...head} lead={count ? `${count} lần sửa trong tuần` : undefined} week={<WeekStepper onStep={(direction) => onWeek(addDays(weekStart, direction * 7))} rangeLabel={weekRangeLabel(weekStart, SUNDAY_OFFSET)} />}>
      <PanelState isError={query.isError} isPending={query.isPending} onRetry={() => void query.refetch()}>
        <Box sx={{ ...ergCardSx, overflow: "hidden" }}>
          {query.data && count > 0 ? <ClassLogChanges changes={query.data} /> : <ErgEmptyState icon={<HistoryIcon />} title="Tuần này chưa có chỉnh sửa nào trong sổ." />}
        </Box>
      </PanelState>
    </ClassLogFrame>
  );
}
