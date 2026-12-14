import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { shortDateVi } from "@/features/class-log";
import { awaitsGrading, buildTopicBoard, isTestingAttempt, type ClassScoreBoard, type ScoreBoardCell } from "@/features/lms/api/lms-class-score-board-api";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { AttemptLogDialog, type AttemptLogTarget } from "./attempt-log-dialog";
import { columnLabel, exportScoreSheet, scoreSheetRows, sheetScore, studentName } from "./class-score-sheet-model";
import { ScoreRemarkCell, useSaveRemark } from "./score-remark-cell";
import { useTermAttendance } from "./use-term-attendance";

/** Teacher extras: the sheet heading and the term's attendance; without them (training office) the grid is scores and remarks only. */
export type ScoreSheetInfo = { schoolName?: string; teacherName?: string };

const { classLog, color } = ergEnterpriseTokens;
const STT_W = 44;
const NAME_W = 200;
// First header row: «Chủ đề n» over the topic name; the second row sticks right under it.
const HEAD_H = 52;
const cell = { borderBottom: `1px solid ${color.divider}`, borderRight: `1px solid ${color.divider}`, px: 1, py: 0.5, textAlign: "center", whiteSpace: "nowrap" } as const;
const head = { ...cell, bgcolor: color.surfaceMuted, color: color.textMuted, position: "sticky", zIndex: 2 } as const;
const group = { borderLeft: `1px solid ${color.borderStrong}` } as const;
const pinned = (left: number) => ({ left, position: "sticky", zIndex: 1, bgcolor: "inherit" }) as const;
// Cô giáo yêu cầu: học sinh yếu (<50) tô đỏ, hoàn thành (≥80) tô xanh; 50–79 để trơn như bảng di động.
const toneSx = (score: number | "") => {
  if (score === "") return null;
  const tint = score < 50 ? ergEnterpriseTokens.statusTint.error : score >= 80 ? ergEnterpriseTokens.statusTint.success : null;
  return tint ? { bgcolor: tint.bg, color: tint.color } : null;
};
const markColor = { "": color.textMuted, K: classLog.absentK.color, P: classLog.absentP.color, x: color.textMuted } as const;

const scoreTitle = (cellValue?: ScoreBoardCell) =>
  cellValue ? `${cellValue.attempts} lượt · cao nhất ${sheetScore(cellValue.best)}${cellValue.tieMinutes === null ? "" : ` (${cellValue.tieMinutes} phút)`}` : undefined;

/** «Theo chủ đề» laid out like the owner's Excel sheet: STT, name, class, the term's attendance, «Chủ đề n» pairs, remarks. */
export function ClassScoreSheet({ board, info }: { board: ClassScoreBoard; info?: ScoreSheetInfo }) {
  const [showAttendance, setShowAttendance] = useState(false);
  const [logTarget, setLogTarget] = useState<AttemptLogTarget | null>(null);
  // Luyện tập and Kiểm tra are two separate sheets: a topic holding both kinds never mixes them in one cell.
  const [testing, setTesting] = useState(false);
  const modelOf = (kind: boolean) => buildTopicBoard({ attempts: board.attempts.filter((a) => isTestingAttempt(a) === kind), topics: board.topics });
  const model = modelOf(testing);
  const attendance = useTermAttendance(board.classId, board.students, Boolean(info));
  const saveRemark = useSaveRemark(board.classId);
  const remarks = new Map(board.remarks.map((r) => [r.studentId, r]));
  const className = board.className ?? "";
  const periods = showAttendance ? attendance.columns : [];
  const heading = info ? [
    `Trường: ${info.schoolName || "–"}`, `Lớp: ${className || "–"}`, `GV phụ trách: ${info.teacherName || "–"}`,
    `Số tiết đã dạy: ${attendance.pending ? "…" : attendance.taught}`,
  ] : [];

  const rowsOf = (kind: boolean) => {
    const { cellOf, columns } = modelOf(kind);
    return scoreSheetRows({
      attendance: info ? attendance : undefined, cellOf, className, columns, info: heading,
      remarkOf: (id) => remarks.get(id)?.remark ?? "", students: board.students, testing: kind,
    });
  };
  const exportFile = () => void exportScoreSheet({ "Luyện tập": rowsOf(false), "Kiểm tra": rowsOf(true) }, `Bang diem ${className || board.classId}.xlsx`);

  return (
    <Stack spacing={1.5} sx={{ minWidth: 0 }}>
      <Stack direction={{ sm: "row", xs: "column" }} spacing={1} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
        <Typography component="div" variant="body2" sx={{ color: "text.secondary" }}>{heading.join(" · ")}</Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <ToggleButtonGroup aria-label="Loại bài" exclusive onChange={(_, next: boolean | null) => next !== null && setTesting(next)} size="small" sx={{ "& .MuiToggleButton-root": { height: 32, textTransform: "none" } }} value={testing}>
            <ToggleButton value={false}>Luyện tập</ToggleButton>
            <ToggleButton value>Kiểm tra</ToggleButton>
          </ToggleButtonGroup>
          {info ? (
            <ErgButton disabled={attendance.pending || attendance.failed} onClick={() => setShowAttendance((v) => !v)} size="small" variant="text">
              {attendance.failed ? "Không tải được điểm danh" : showAttendance ? "Ẩn điểm danh" : "Hiện điểm danh học kỳ"}
            </ErgButton>
          ) : null}
          <ErgButton onClick={exportFile} size="small" variant="outlined">Xuất Excel</ErgButton>
        </Stack>
      </Stack>
      <Box sx={{ border: `1px solid ${color.border}`, borderRadius: `${ergEnterpriseTokens.radius.card}px`, maxHeight: "70vh", overflow: "auto" }}>
        <Box component="table" aria-label={`Bảng điểm theo chủ đề: ${testing ? "Kiểm tra" : "Luyện tập"}`} sx={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%", typography: "body2" }}>
          <thead>
            <tr>
              <Box component="th" rowSpan={2} sx={{ ...head, ...pinned(0), bgcolor: color.surfaceMuted, minWidth: STT_W, top: 0, zIndex: 3 }}>STT</Box>
              <Box component="th" rowSpan={2} sx={{ ...head, ...pinned(STT_W), bgcolor: color.surfaceMuted, minWidth: { sm: NAME_W, xs: 128 }, textAlign: "left", top: 0, zIndex: 3 }}>Họ và tên</Box>
              <Box component="th" rowSpan={2} sx={{ ...head, top: 0 }}>Lớp</Box>
              {showAttendance ? attendance.weeks.map((week, i) => (
                <Box component="th" colSpan={week.size} key={week.weekStart} sx={{ ...head, ...(i === 0 ? group : null), height: HEAD_H, top: 0 }}>{week.label}</Box>
              )) : null}
              {model.columns.map((column) => (
                <Box component="th" colSpan={testing ? 1 : 2} key={column.key} title={column.title} sx={{ ...head, ...group, height: HEAD_H, maxWidth: 200, top: 0 }}>
                  <Box component="span" sx={{ color: "text.primary", fontWeight: "fontWeightMedium" }}>{columnLabel(column)}</Box>
                  {column.topicNo ? <Box component="span" sx={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{column.title}</Box> : null}
                </Box>
              ))}
              <Box component="th" rowSpan={2} sx={{ ...head, ...group, minWidth: 220, top: 0 }}>NHẬN XÉT</Box>
            </tr>
            <tr>
              {periods.map((column, i) => (
                <Box component="th" key={column.key} sx={{ ...head, ...(i === 0 ? group : null), top: HEAD_H }}>
                  <Box component="span" sx={{ display: "block" }}>{shortDateVi(column.date)}</Box>T{column.periodNo}
                </Box>
              ))}
              {model.columns.flatMap((column) => testing ? [
                <Box component="th" key={`${column.key}-score`} sx={{ ...head, ...group, minWidth: 120, top: HEAD_H }}>Kiểm tra</Box>,
              ] : [
                <Box component="th" key={`${column.key}-best`} sx={{ ...head, ...group, top: HEAD_H }}>Cao nhất</Box>,
                <Box component="th" key={`${column.key}-latest`} sx={{ ...head, top: HEAD_H }}>Gần nhất</Box>,
              ])}
            </tr>
          </thead>
          <tbody>
            {board.students.map((student, index) => {
              const marks = attendance.marksOf(student.id);
              const remark = remarks.get(student.id);
              return (
                <Box component="tr" key={student.id} sx={{ bgcolor: index % 2 ? color.surfaceMuted : color.surface, "&:hover": { bgcolor: color.primarySofter } }}>
                  <Box component="td" sx={{ ...cell, ...pinned(0), color: color.textMuted }}>{index + 1}</Box>
                  <Box component="th" scope="row" sx={{ ...cell, ...pinned(STT_W), fontWeight: "fontWeightRegular", textAlign: "left" }}>{studentName(student)}</Box>
                  <Box component="td" sx={cell}>{className}</Box>
                  {periods.map((column, i) => (
                    <Box component="td" key={column.key} sx={{ ...cell, ...(i === 0 ? group : null), color: markColor[marks[i] ?? ""] }}>{marks[i]}</Box>
                  ))}
                  {model.columns.flatMap((column) => {
                    const value = model.cellOf(student.id, column.key);
                    // Kiểm tra: one score, the latest hand-in (old data can hold several)
                    if (testing) {
                      return [
                        <Box component="td" key={`${column.key}-score`} sx={{ ...cell, ...group, fontWeight: "fontWeightMedium", ...(value && !awaitsGrading(value.latest) ? toneSx(sheetScore(value.latest)) : null) }}>
                          {value && awaitsGrading(value.latest)
                            ? <Box component="span" sx={{ color: "text.secondary", fontWeight: "fontWeightRegular", typography: "caption" }}>Chờ chấm</Box>
                            : sheetScore(value?.latest)}
                        </Box>,
                      ];
                    }
                    const openLog = () => value && setLogTarget({ cell: value, columnTitle: column.title, studentId: student.id, studentName: studentName(student) });
                    return [
                      <Box component="td" key={`${column.key}-best`} title={scoreTitle(value)} sx={{ ...cell, ...group, fontWeight: "fontWeightMedium", ...toneSx(sheetScore(value?.best)) }}>
                        {value ? (
                          <ButtonBase aria-label={`Xem ${value.attempts} lần làm của ${studentName(student)}`} onClick={openLog} sx={{ borderRadius: 1, font: "inherit", px: 0.5 }}>
                            {sheetScore(value.best)}
                            {value.attempts > 1 ? <Box component="span" sx={{ color: "text.secondary", fontWeight: "fontWeightRegular", ml: 0.5, typography: "caption" }}>{value.attempts} lần làm</Box> : null}
                          </ButtonBase>
                        ) : null}
                      </Box>,
                      <Box component="td" key={`${column.key}-latest`} sx={{ ...cell, ...toneSx(sheetScore(value?.latest)) }}>{sheetScore(value?.latest)}</Box>,
                    ];
                  })}
                  <Box component="td" sx={{ ...cell, ...group, textAlign: "left" }}>
                    {info ? (
                      <ScoreRemarkCell
                        label={`Nhận xét ${studentName(student)}`}
                        onSave={(text) => saveRemark.mutate({ expectedVersion: remark?.version ?? 0, remark: text, studentId: student.id })}
                        saved={remark?.remark ?? ""}
                      />
                    ) : remark?.remark}
                  </Box>
                </Box>
              );
            })}
          </tbody>
        </Box>
      </Box>
      <Typography component="p" variant="caption" sx={{ color: "text.secondary" }}>
        {testing
          ? "Chỉ gồm bài Kiểm tra: mỗi học sinh làm 1 lần, mỗi ô là điểm của lần đó. Điểm quy về thang 100, làm tròn; ô trống: chưa làm."
          : "Chỉ gồm bài Luyện tập. Điểm quy về thang 100, làm tròn. «Cao nhất» là lượt điểm cao nhất (bằng điểm thì lấy lượt làm nhanh hơn), «Gần nhất» là lượt nộp sau cùng; ô trống: chưa làm. Bấm vào ô để xem từng lần làm."}
        {" Ô đỏ: dưới 50 điểm · ô xanh: từ 80 điểm."}
        {showAttendance ? " Điểm danh: x có mặt · K vắng không phép · P vắng có phép." : ""}
      </Typography>
      <AttemptLogDialog onClose={() => setLogTarget(null)} target={logTarget} />
    </Stack>
  );
}
