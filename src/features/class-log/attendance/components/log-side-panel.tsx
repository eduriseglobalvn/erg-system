import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ergMobileDockAnchor } from "@/components/portal/erg-mobile-dock";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { attendanceCopy, markLabels } from "../attendance-copy";
import type { LessonLogPeriod } from "../attendance-model";
import type { PeriodAttendanceController } from "../use-period-attendance";
import { MARK_TINT } from "./student-attendance-list";

const { color, radius, shadow, size } = ergEnterpriseTokens;
const cardSx = { bgcolor: color.surface, border: `1px solid ${color.border}`, borderRadius: `${radius.card}px` } as const;
type Props = { m: PeriodAttendanceController; period: LessonLogPeriod };

const LessonInfo = () => (
  <ErgIconButton label="Dạy chậm hoặc nhanh hơn PPCT thì đổi tiết ở đây, tên bài tự đổi theo. Dạy nhiều bài thì chọn thêm tiết." size="small">
    <InfoIcon sx={{ fontSize: size.iconSm }} />
  </ErgIconButton>
);

/** `column`: stacked in the side panel, whose title already carries the lesson hint. */
function LogFields({ column = false, m, period }: Props & { column?: boolean }) {
  const away = (["absentUnexcused", "absentExcused", "late"] as const)
    .map((mark) => ({ mark, names: m.students.filter((student) => m.marks[student.id] === mark).map((student) => student.name) }))
    .filter((group) => group.names.length);
  const taught = m.curriculumRows.length ? m.lessons : [m.actualPeriod];
  const offPlan = taught.length !== 1 || taught[0] !== period.ppctPeriod;
  const picker = m.curriculumRows.length ? (
      <ErgSelect
        disabled={period.locked}
        onChange={(event) => {
          const picked = (event.target.value as unknown as number[]).map(Number);
          if (picked.length) m.setLessons(picked);
        }}
        options={m.curriculumRows.map((row) => ({ label: `Tiết ${row.period}`, value: row.period }))}
        size="small"
        slotProps={{ htmlInput: { "aria-label": "Tiết thực tế" }, select: { multiple: true, renderValue: (value) => `Tiết ${[...(value as number[])].sort((a, b) => a - b).join(", ")}` } }}
        value={m.lessons}
      />
    ) : (
      <ErgTextField
        compact
        onChange={(event) => m.setActualPeriod(Math.max(1, Number(event.target.value) || 1))}
        slotProps={{ htmlInput: { "aria-label": "Tiết thực tế", inputMode: "numeric", min: 1 } }}
        type="number"
        value={m.actualPeriod}
      />
    );
  return (
    <Box sx={{ alignItems: "start", columnGap: 4, display: "grid", gridTemplateColumns: column ? "minmax(0, 1fr)" : "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", rowGap: 1.5 }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
        {column ? picker : (
          <Box sx={{ alignItems: "center", display: "flex" }}>
            <Typography color="text.secondary" variant="caption">Tiết thực tế</Typography>
            <LessonInfo />
            <Box sx={{ flex: 1, maxWidth: 200, minWidth: 0, ml: 1 }}>{picker}</Box>
          </Box>
        )}
        <Typography variant="body2">
          {m.lessonTitle ?? attendanceCopy.noCurriculum}
          {offPlan ? <Typography color="text.secondary" component="span" variant="caption"> · PPCT: tiết {period.ppctPeriod}</Typography> : null}
        </Typography>
      </Box>
      {away.length ? (
        <Box>
          {away.map(({ mark, names }) => (
            <Typography key={mark} variant="body2">
              <Box component="span" sx={{ color: MARK_TINT[mark].color, fontWeight: "fontWeightBold" }}>{markLabels[mark]}:</Box> {names.join(", ")}
            </Typography>
          ))}
        </Box>
      ) : null}
      <ErgTextField
        compact
        disabled={period.locked}
        maxRows={column ? 8 : 4}
        minRows={column ? 3 : undefined}
        multiline
        onChange={(event) => m.setComment(event.target.value)}
        placeholder={attendanceCopy.commentPlaceholder}
        slotProps={{ htmlInput: { "aria-label": "Nhận xét tiết học", maxLength: 500 } }}
        value={m.comment}
      />
    </Box>
  );
}

function SaveButton({ m }: Pick<Props, "m">) {
  return <ErgButton loading={m.saving} onClick={() => void m.save()} sx={{ flex: "none", minHeight: 44 }} variant="contained">{attendanceCopy.save}</ErgButton>;
}
const draftNote = (m: PeriodAttendanceController) => (m.draftAt ? `Nháp ${formatTimeVi(m.draftAt)}, chưa lưu` : "");

const Locked = () => <Typography color="text.secondary" role="status" variant="caption">{attendanceCopy.locked}</Typography>;

/** From 900px: the column beside the list. */
export function LogSidePanel({ m, period }: Props) {
  const navigate = useNavigate();
  return (
    <Box sx={{ ...cardSx, display: "flex", flexDirection: "column", gap: 1.5, p: 2, position: "sticky", top: 16 }}>
      <Box sx={{ alignItems: "center", display: "flex" }}>
        <Typography component="h2" variant="subtitle1">Sổ đầu bài</Typography>
        <LessonInfo />
        <ErgButton onClick={() => void navigate({ href: teacherPath("/class-log") })} sx={{ ml: "auto", mr: -1, px: 1 }} variant="text">Xem sổ tuần ›</ErgButton>
      </Box>
      <LogFields column m={m} period={period} />
      {period.locked ? <Locked /> : <SaveButton m={m} />}
      {m.draftAt ? <Typography color="text.secondary" variant="caption">{draftNote(m)}</Typography> : null}
    </Box>
  );
}

/** Height the "Cài ERG" banner takes while it shows. */
const BANNER = "var(--erg-pwa-banner-lift, 0px)";
/** Below 900px: pinned over the list, so saving never needs a scroll past 46 pupils. It follows the dock down when that hides and stays above the install banner. Fixed, not sticky: sticky cannot rise above the top of the list, which pushed the open log off short screens. */
export function LogBar({ m, period }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Box sx={{ height: `calc(66px + ${BANNER})` }}>
      <Box sx={{ ...cardSx, bottom: `calc(${BANNER} + ${ergMobileDockAnchor(8)})`, boxShadow: shadow.float, display: "flex", flexDirection: "column", gap: 1.5, insetInline: 16, p: 1.25, position: "fixed", zIndex: 2, "&::after": { bgcolor: "background.default", content: "\"\"", height: `calc(24px + ${BANNER})`, insetInline: "-1px", position: "absolute", top: "calc(100% + 1px)" } }}>
        {open ? <Box sx={{ maxHeight: `max(96px, calc(100vh - 230px - ${BANNER}))`, overflowY: "auto" }}><LogFields m={m} period={period} /></Box> : null}
        {period.locked ? <Locked /> : null}
        <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
          <ButtonBase aria-expanded={open} onClick={() => setOpen(!open)} sx={{ borderRadius: `${radius.control}px`, flex: 1, gap: 0.5, justifyContent: "flex-start", minHeight: 44, minWidth: 0, px: 0.5, textAlign: "left" }}>
            <ExpandMoreIcon sx={{ color: "text.secondary", transform: open ? undefined : "rotate(180deg)" }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography component="span" noWrap sx={{ display: "block" }} variant="subtitle2">Sổ đầu bài</Typography>
              <Typography color="text.secondary" component="span" noWrap sx={{ display: "block" }} variant="caption">{draftNote(m) || m.lessonTitle || attendanceCopy.noCurriculum}</Typography>
            </Box>
          </ButtonBase>
          {period.locked ? null : <SaveButton m={m} />}
        </Box>
      </Box>
    </Box>
  );
}
