import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgCard, ErgPersonAvatar } from "@/components/erg-mui/erg-card-parts";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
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
const NAME_W = 232;
// First header row: «Chủ đề n» over the topic name; the second row sticks right under it.
const HEAD_H = 52;
const cell = { borderBottom: `1px solid ${color.divider}`, borderRight: `1px solid ${color.divider}`, px: 1.25, py: 0.75, textAlign: "center", whiteSpace: "nowrap" } as const;
const head = { ...cell, bgcolor: color.surfaceMuted, color: color.textMuted, position: "sticky", zIndex: 2 } as const;
const group = { borderLeft: `1px solid ${color.border}` } as const;
const pinned = (left: number) => ({ left, position: "sticky", zIndex: 1, bgcolor: "inherit" }) as const;
// Cô giáo yêu cầu: học sinh yếu (<500) tô đỏ, hoàn thành (≥800) tô xanh; 500–799 để trơn như bảng di động.
const toneSx = (score: number | "") => {
  if (score === "") return null;
  const tint = score < 500 ? ergEnterpriseTokens.statusTint.error : score >= 800 ? ergEnterpriseTokens.statusTint.success : null;
  return tint ? { bgcolor: tint.bg, color: tint.color } : null;
};
/** A score on its tint, as in the mock: the cell itself stays white so a row still reads as one line. */
function ScorePill({ score, strong = false }: { score: number | ""; strong?: boolean }) {
  if (score === "") return <Box component="span" sx={{ color: color.textMuted }}>–</Box>;
  return <Box component="span" sx={{ borderRadius: `${ergEnterpriseTokens.radius.sm}px`, display: "inline-block", fontVariantNumeric: "tabular-nums", fontWeight: strong ? "fontWeightBold" : "fontWeightRegular", minWidth: 44, px: 1, py: 0.5, textAlign: "center", ...toneSx(score) }}>{score}</Box>;
}
const Waiting = () => <Box component="span" sx={{ color: "text.secondary", typography: "caption" }}>Chờ chấm</Box>;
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
  // A phone reads the scores student by student; the term's attendance only fits the wide grid.
  const cards = useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true }) && !showAttendance;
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
  const openLog = (student: ClassScoreBoard["students"][number], columnTitle: string, value?: ScoreBoardCell) =>
    value && setLogTarget({ cell: value, columnTitle, studentId: student.id, studentName: studentName(student) });
  const exportFile = () => void exportScoreSheet({ "Luyện tập": rowsOf(false), "Kiểm tra": rowsOf(true) }, `Bang diem ${className || board.classId}.xlsx`);

  return (
    <Stack spacing={1.5} sx={{ minWidth: 0 }}>
      <Stack direction={{ sm: "row", xs: "column" }} spacing={1} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
        <Typography component="div" variant="body2" sx={{ color: "text.secondary" }}>{heading.join(" · ")}</Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <Tabs aria-label="Loại bài" onChange={(_, next: boolean) => setTesting(next)} sx={ergSegmentedTabsSx} value={testing}>
            <Tab label="Luyện tập" value={false} />
            <Tab label="Kiểm tra" value />
          </Tabs>
          {info ? (
            <ErgButton disabled={attendance.pending || attendance.failed} onClick={() => setShowAttendance((v) => !v)} variant="outlined">
              {attendance.failed ? "Không tải được điểm danh" : showAttendance ? "Ẩn điểm danh" : "Hiện điểm danh học kỳ"}
            </ErgButton>
          ) : null}
          <ErgButton onClick={exportFile} startIcon={<FileDownloadOutlinedIcon />} variant="outlined">Xuất Excel</ErgButton>
        </Stack>
      </Stack>
      {cards ? (
        <ErgCard aria-label={`Bảng điểm theo chủ đề: ${testing ? "Kiểm tra" : "Luyện tập"}`} component="ul" flush sx={{ listStyle: "none", m: 0 }}>
          {board.students.map((student) => {
            const remark = remarks.get(student.id);
            const done = model.columns.flatMap((column) => model.cellOf(student.id, column.key) ?? []);
            return (
              <Box component="li" key={student.id} sx={{ borderTop: `1px solid ${color.divider}`, px: 2, py: 1.75, "&:first-of-type": { borderTop: 0 } }}>
                <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
                  <ErgPersonAvatar name={studentName(student)} />
                  <Typography noWrap sx={{ flex: 1, minWidth: 0 }} variant="subtitle1">{studentName(student)}</Typography>
                  <Typography color="text.secondary" variant="caption">{done.length}/{model.columns.length} chủ đề</Typography>
                </Box>
                <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(4, minmax(0, 1fr))", mt: 1.25 }}>
                  {model.columns.map((column) => {
                    const value = model.cellOf(student.id, column.key);
                    const shown = testing ? value?.latest : value?.best;
                    return (
                      <ButtonBase aria-label={`${columnLabel(column)}: ${shown ? sheetScore(shown) || "chờ chấm" : "chưa làm"}`} disabled={!value || testing} key={column.key} onClick={() => openLog(student, column.title, value)} sx={{ borderRadius: 1, flexDirection: "column", font: "inherit", gap: 0.25, minHeight: 52, minWidth: 0 }}>
                        <Typography color="text.secondary" component="span" noWrap sx={{ maxWidth: "100%" }} variant="caption">{column.topicNo ? `CĐ ${column.topicNo}` : column.title}</Typography>
                        {shown && awaitsGrading(shown) ? <Waiting /> : <ScorePill score={sheetScore(shown)} strong />}
                      </ButtonBase>
                    );
                  })}
                </Box>
                {info || remark?.remark ? (
                  <Box sx={{ mt: 1 }}>
                    {info ? <ScoreRemarkCell label={`Nhận xét ${studentName(student)}`} onSave={(text) => saveRemark.mutate({ expectedVersion: remark?.version ?? 0, remark: text, studentId: student.id })} saved={remark?.remark ?? ""} /> : <Typography variant="body2">{remark?.remark}</Typography>}
                  </Box>
                ) : null}
              </Box>
            );
          })}
        </ErgCard>
      ) : <Box sx={{ border: `1px solid ${color.border}`, borderRadius: `${ergEnterpriseTokens.radius.card}px`, bgcolor: color.surface, maxHeight: "70vh", overflow: "auto" }}>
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
              <Box component="th" rowSpan={2} sx={{ ...head, ...group, minWidth: 220, textAlign: "left", top: 0 }}>Nhận xét</Box>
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
                <Box component="tr" key={student.id} sx={{ bgcolor: color.surface, height: 52, "&:hover": { bgcolor: color.primarySofter } }}>
                  <Box component="td" sx={{ ...cell, ...pinned(0), color: color.textMuted }}>{index + 1}</Box>
                  <Box component="th" scope="row" sx={{ ...cell, ...pinned(STT_W), textAlign: "left" }}>
                    <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
                      <Box sx={{ display: { sm: "block", xs: "none" } }}><ErgPersonAvatar name={studentName(student)} size={32} /></Box>
                      {studentName(student)}
                    </Box>
                  </Box>
                  <Box component="td" sx={cell}>{className}</Box>
                  {periods.map((column, i) => (
                    <Box component="td" key={column.key} sx={{ ...cell, ...(i === 0 ? group : null), color: markColor[marks[i] ?? ""] }}>{marks[i]}</Box>
                  ))}
                  {model.columns.flatMap((column) => {
                    const value = model.cellOf(student.id, column.key);
                    // Kiểm tra: one score, the latest hand-in (old data can hold several)
                    if (testing) {
                      return [
                        <Box component="td" key={`${column.key}-score`} sx={{ ...cell, ...group }}>
                          {value && awaitsGrading(value.latest) ? <Waiting /> : <ScorePill score={sheetScore(value?.latest)} strong />}
                        </Box>,
                      ];
                    }
                    return [
                      <Box component="td" key={`${column.key}-best`} title={scoreTitle(value)} sx={{ ...cell, ...group }}>
                        {value ? (
                          <ButtonBase aria-label={`Xem ${value.attempts} lần làm của ${studentName(student)}`} onClick={() => openLog(student, column.title, value)} sx={{ borderRadius: 1, font: "inherit", px: 0.5 }}>
                            <ScorePill score={sheetScore(value.best)} strong />
                            {value.attempts > 1 ? <Box component="span" sx={{ color: "text.secondary", fontWeight: "fontWeightRegular", ml: 0.25, typography: "caption" }}>{value.attempts} lần làm</Box> : null}
                          </ButtonBase>
                        ) : <ScorePill score="" />}
                      </Box>,
                      <Box component="td" key={`${column.key}-latest`} sx={cell}><ScorePill score={sheetScore(value?.latest)} /></Box>,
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
      </Box>}
      <Typography component="p" variant="caption" sx={{ color: "text.secondary" }}>
        {testing
          ? "Chỉ gồm bài Kiểm tra: mỗi học sinh làm 1 lần, mỗi ô là điểm của lần đó. Điểm theo thang 1000; dấu – là chưa làm."
          : "Chỉ gồm bài Luyện tập. Điểm theo thang 1000. «Cao nhất» là lượt điểm cao nhất (bằng điểm thì lấy lượt làm nhanh hơn), «Gần nhất» là lượt nộp sau cùng; dấu – là chưa làm. Bấm vào ô để xem từng lần làm."}
        {" Ô đỏ: dưới 500 điểm · ô xanh: từ 800 điểm."}
        {showAttendance ? " Điểm danh: x có mặt · K vắng không phép · P vắng có phép." : ""}
      </Typography>
      <AttemptLogDialog onClose={() => setLogTarget(null)} target={logTarget} />
    </Stack>
  );
}
