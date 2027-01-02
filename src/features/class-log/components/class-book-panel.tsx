import Box from "@mui/material/Box";
import EventNoteIcon from "@mui/icons-material/EventNote";
import PrintIcon from "@mui/icons-material/Print";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";

import { addDays, weekRangeLabel } from "../domain/class-log-week";
import { useClassWeek } from "../hooks/use-class-log-queries";
import { ClassBookTable } from "./class-book-table";
import { ClassLogFrame, type ClassLogHead } from "./class-log-frame";
import { CurriculumButton, selectSx, WeekStepper } from "./class-log-toolbar";
import { PanelState } from "./class-log-ui";
import type { CurriculumTarget } from "./curriculum-drawer";
import { curriculumTargetOf } from "./teacher-week-panel";

const FRIDAY_OFFSET = 4;

export type ClassOption = { id: string; label: string };

type Props = ClassLogHead & {
  classId: string;
  classOptions: ReadonlyArray<ClassOption>;
  weekStart: string;
  onClass: (classId: string) => void;
  onWeek: (weekStart: string) => void;
  onCurriculum: (target: CurriculumTarget | null) => void;
};

/** «Sổ theo lớp»: the paper log of one class for one week, read only. */
export function ClassBookPanel({ classId, classOptions, weekStart, onClass, onWeek, onCurriculum, ...head }: Props) {
  const query = useClassWeek(classId, weekStart);
  const week = query.data;
  const periods = week?.days.flatMap((d) => d.periods) ?? [];
  return (
    <ClassLogFrame
      {...head}
      filters={
        <>
          <ErgSelect
            onChange={(event) => onClass(event.target.value)}
            options={classOptions.map((o) => ({ value: o.id, label: o.label }))}
            size="small"
            slotProps={{ htmlInput: { "aria-label": "Lớp" }, select: { displayEmpty: true } }}
            sx={{ ...selectSx, width: 140 }}
            value={classOptions.some((o) => o.id === classId) ? classId : ""}
          />
          <CurriculumButton onClick={() => onCurriculum(curriculumTargetOf(periods[0]))} />
          <ErgButton onClick={() => window.print()} startIcon={<PrintIcon />} variant="outlined">In sổ</ErgButton>
        </>
      }
      lead={periods.length ? `${periods.length} tiết trong tuần` : undefined}
      week={<WeekStepper onStep={(direction) => onWeek(addDays(weekStart, direction * 7))} rangeLabel={weekRangeLabel(weekStart, FRIDAY_OFFSET)} weekNo={week?.weekNo} />}
    >
      <PanelState isError={query.isError} isPending={Boolean(classId) && query.isPending} onRetry={() => void query.refetch()}>
        {week && periods.length > 0 ? <ClassBookTable week={week} /> : (
          <Box sx={ergCardSx}>
            <ErgEmptyState icon={<EventNoteIcon />} title={classId ? "Tuần này lớp không có tiết nào theo thời khoá biểu." : "Chọn lớp để xem sổ đầu bài."} />
          </Box>
        )}
      </PanelState>
    </ClassLogFrame>
  );
}
