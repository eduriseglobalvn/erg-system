import type { ReactNode } from "react";
import FlagIcon from "@mui/icons-material/Flag";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import InputAdornment from "@mui/material/InputAdornment";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";

import { ErgTextField } from "@/components/erg-mui/erg-form";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { DateTimePickerPopover } from "@/features/lms/components/assign-date-time-picker";
import { AssignStepCard } from "@/features/lms/components/assign-homework-desktop-view/assign-step-card";
import { MobileRowText } from "@/features/lms/components/assign-homework-mobile/mobile-form-section";
import { assignScheduleError, futureStartHint, parseAssignDateTime } from "@/features/lms/components/assign-homework-recipient";
import { AssignQuizThemeSlot } from "@/features/lms/components/assign-quiz-theme-slot";
import { AssignmentKindCards, ReassignNotice } from "@/features/lms/components/assignment-kind-field";
import { COPIES_HINT, DURATION_HINT, MAX_ASSIGN_COPIES, clampCopies } from "@/features/lms/components/assignment-kind";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** N8 section 3: open time and due time (canvas `.grid2` of `.inp`). */
export function ScheduleSection({ model: m }: { model: AssignHomeworkController }) {
  const field = (kind: "start" | "end", label: string, icon: ReactNode, value: string, onChange: (value: string) => void) => (
    <Box sx={{ minWidth: 0, position: "relative" }}>
      <ButtonBase
        aria-label={`${label}: ${formatShortDateTimeVi(parseAssignDateTime(value)) || value}`}
        onClick={() => m.setOpenDatePicker(m.openDatePicker === kind ? null : kind)}
        sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: t.color.borderStrong, borderRadius: `${t.radius.control}px`, color: "text.primary", display: "flex", gap: 1, height: t.size.controlLg, justifyContent: "flex-start", px: 1.75, width: "100%" }}
      >
        <Box aria-hidden sx={{ color: "text.secondary", display: "flex" }}>{icon}</Box>
        <Typography noWrap sx={{ fontVariantNumeric: "tabular-nums" }} variant="body2">{formatShortDateTimeVi(parseAssignDateTime(value)) || value}</Typography>
      </ButtonBase>
      <DateTimePickerPopover onChange={onChange} onClose={() => m.setOpenDatePicker(null)} open={m.openDatePicker === kind} value={value} />
    </Box>
  );

  return (
    <AssignStepCard number={4} title="Thời gian">
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
        {field("start", "Mở bài", <PlayCircleIcon fontSize="small" />, m.startDate, m.setStartDate)}
        {field("end", "Hạn nộp", <FlagIcon fontSize="small" />, m.endDate, m.setEndDate)}
      </Box>
      {assignScheduleError(m.startDate, m.endDate) ? (
        <Typography role="alert" sx={{ color: "error.main", mt: 1 }} variant="caption" component="p">{assignScheduleError(m.startDate, m.endDate)}</Typography>
      ) : null}
      {futureStartHint(m.startDate) ? (
        <Typography role="status" sx={{ color: "warning.main", mt: 1 }} variant="caption" component="p">{futureStartHint(m.startDate)}</Typography>
      ) : null}
      <ScheduleOptions model={m} />
    </AssignStepCard>
  );
}

const unitSlot = (unit: string) => ({
  input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
});

/** Part 2: the kind of assignment, what re-assigning does, and the quiz theme. */
export function KindSection({ model: m }: { model: AssignHomeworkController }) {
  return (
    <AssignStepCard number={2} title="Loại bài">
      <AssignmentKindCards kind={m.kind} onChange={m.setKind} />
      <ReassignNotice classLabel={m.assignmentClass?.className ?? ""} preview={m.reassignPreview} />
      <Box sx={{ "&:empty": { display: "none" } }}><AssignQuizThemeSlot selectedQuizIds={m.selectedResourceIds} /></Box>
    </AssignStepCard>
  );
}

/** The rest of part 4: the time limit (testing only), how many copies, and «Bài bổ sung». */
function ScheduleOptions({ model: m }: { model: AssignHomeworkController }) {
  return (
    <>
      {m.kind === "testing" ? (
        <ErgTextField
          helperText={DURATION_HINT}
          label="Thời gian làm bài"
          onChange={(event) => m.setMaxDurationMinutes(Math.min(240, Math.max(0, Math.round(Number(event.target.value)) || 0)))}
          size="small"
          slotProps={{ ...unitSlot("phút"), htmlInput: { max: 240, min: 0 } }}
          type="number"
          value={m.maxDurationMinutes || ""}
        />
      ) : null}
      <ErgTextField
        helperText={COPIES_HINT}
        label="Số lần giao"
        onChange={(event) => m.setCopies(clampCopies(event.target.value))}
        size="small"
        slotProps={{ htmlInput: { max: MAX_ASSIGN_COPIES, min: 1 } }}
        type="number"
        value={m.copies}
      />

      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
        <MobileRowText meta="Không tính vào điểm trung bình chính; tối đa 50 XP/tuần" title="Bài bổ sung" />
        <Switch checked={m.supplementary} onChange={(event) => m.setSupplementary(event.target.checked)} slotProps={{ input: { "aria-label": "Bài bổ sung" } }} />
      </Box>
    </>
  );
}
