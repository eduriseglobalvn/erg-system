import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgPersonAvatar } from "@/components/erg-mui/erg-card-parts";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { sortByStudentName } from "@/domain/school/student-name-order";
import { QuestionMarksStrip } from "@/features/lms/components/assignment-progress-marks";
import {
  countMarks,
  handedInByScore,
  scoreRatio,
  scoreTone,
  wrongStreak,
  type FeedEvent,
  scoreOnScale,
} from "@/features/lms/components/live-progress/class-overview-model";
import type { QuestionSummary } from "@/features/lms/components/live-progress/live-answer-review";
import { byAttention, presenceCopy, type StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";
import type { LiveRemind } from "@/features/lms/components/live-progress/use-live-remind";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const TILE_LIMIT = 18;
const cardSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px` } as const;
const rowSx = { alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, display: "grid", gap: 1.5, gridTemplateColumns: { lg: "230px 150px minmax(0, 1fr) 92px", xs: "minmax(0, 1fr) auto" }, px: 1.75, py: 1.25, "&:last-of-type": { borderBottom: 0 } } as const;
const metaSx = { color: "text.secondary", ...t.type.note } as const;

type Props = {
  rows: StudentProgressRow[];
  questions: QuestionSummary[];
  feed: FeedEvent[];
  dueLine: string;
  remind: LiveRemind;
  onOpen: (studentId: string) => void;
  onAllQuestions: () => void;
};

/** "Cả lớp" (canvas "Bản 2"): three groups by what the teacher has to do, plus the class's hardest questions and a live feed. */
export function LiveClassOverview({ dueLine, feed, onAllQuestions, onOpen, questions, remind, rows }: Props) {
  const doing = byAttention(rows.filter((row) => row.status === "inprogress"));
  const notOpened = sortByStudentName(rows.filter((row) => row.status === "notstarted"), (row) => row.name);
  const handedIn = handedInByScore(rows);
  const hardest = [...questions].filter((q) => q.wrong > 0).sort((a, b) => b.wrong - a.wrong || a.number - b.number).slice(0, 4);

  return (
    <Box sx={{ display: "grid", gap: 1.75, gridTemplateColumns: { lg: "minmax(0, 1fr) 316px" }, minWidth: 0 }}>
      <Box sx={{ minWidth: 0 }}>
        <Group count={`${doing.length} em · em cần để ý xếp trước`} title="Đang làm ngay lúc này">
          {doing.map((row) => <DoingRow key={row.id} onOpen={onOpen} remind={remind} row={row} />)}
          {doing.length ? null : <Empty text="Không có em nào đang làm." />}
        </Group>
        <Group count={[`${notOpened.length} em`, notOpened.length ? `${dueLine} Mỗi em nhắc lại được sau 10 phút.`.trim() : ""].filter(Boolean).join(" · ")} title="Chưa mở bài">
          {notOpened.map((row) => (
            <Box key={row.id} sx={rowSx}>
              <Person name={row.name} />
              <Box>
                <Chip tone="neutral">Chưa mở</Chip>
                {remind.remindedLabel(row.id) ? <Typography sx={{ ...metaSx, mt: 0.5 }}>{remind.remindedLabel(row.id)}</Typography> : null}
              </Box>
              <Box sx={{ display: { lg: "block", xs: "none" } }} />
              <RowAction label="Nhắc em" onClick={() => remind.remindOne(row.id)} pending={remind.isPending} />
            </Box>
          ))}
          {notOpened.length ? null : <Empty text="Em nào cũng đã mở bài." />}
        </Group>
        <Group count={`${handedIn.length} em · điểm cao nhất của mỗi em · em điểm thấp xếp trước`} title="Đã nộp">
          <Box sx={{ display: "grid", gap: 0.75, gridTemplateColumns: { lg: "repeat(6, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))", xs: "repeat(2, minmax(0, 1fr))" }, px: 1.5, py: 1.25 }}>
            {handedIn.slice(0, TILE_LIMIT).map((row) => <ScoreTile key={row.id} onOpen={onOpen} row={row} />)}
          </Box>
          {handedIn.length ? null : <Empty text="Chưa em nào nộp bài." />}
          <Typography sx={{ ...metaSx, borderTop: `1px solid ${t.color.divider}`, px: 1.75, py: 1.125 }}>
            {handedIn.length > TILE_LIMIT ? `Hiện ${TILE_LIMIT} / ${handedIn.length} em, còn lại xem ở "Theo học sinh" · ` : ""}
            đỏ: dưới 50% · vàng: 50% đến dưới 80% · xanh: từ 80% · bấm vào một em để xem em chọn đáp án gì và các lần làm
          </Typography>
        </Group>
      </Box>

      <Box component="aside" sx={{ display: "grid", alignContent: "start", gap: 1.5, minWidth: 0 }}>
        <Box sx={{ ...cardSx, px: 1.75, py: 1.5 }}>
          <Typography component="h3" sx={{ mb: 1 }} variant="h5">Câu cả lớp sai nhiều</Typography>
          {hardest.map((q) => (
            <Box key={q.questionId} sx={{ borderBottom: `1px solid ${t.color.divider}`, py: 1, ...t.type.small, "&:last-of-type": { borderBottom: 0 } }}>
              <Box sx={{ display: "flex", gap: 1, justifyContent: "space-between" }}>
                <span><Box component="b" sx={{ fontWeight: "fontWeightBold" }}>Câu {q.number}</Box> · {q.kindLabel}</span>
                <Box component="span" sx={{ color: "error.dark", flexShrink: 0, fontWeight: "fontWeightBold" }}>{q.wrong} / {q.answered} em sai</Box>
              </Box>
              <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height: 6, my: 0.5, overflow: "hidden" }}>
                <Box sx={{ bgcolor: "error.main", height: "100%", width: `${q.answered ? (q.wrong / q.answered) * 100 : 0}%` }} />
              </Box>
              <Typography sx={{ ...metaSx, ...t.type.small }}>
                {q.commonWrong[0] ? `Hay chọn sai: ${q.commonWrong[0].chosen}` : q.title}
              </Typography>
            </Box>
          ))}
          {hardest.length ? null : <Typography sx={metaSx}>Chưa có câu nào bị làm sai.</Typography>}
          {questions.length ? <Button onClick={onAllQuestions} size="small" sx={{ mt: 1 }} variant="outlined">Xem cả {questions.length} câu</Button> : null}
        </Box>
        <Box sx={{ ...cardSx, px: 1.75, py: 1.5 }}>
          <Typography component="h3" sx={{ mb: 0.5 }} variant="h5">Vừa xảy ra</Typography>
          <Box aria-live="polite" component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {feed.map((event) => (
              <Box component="li" key={event.key} sx={{ display: "flex", gap: 1, py: 0.625, ...t.type.small }}>
                <Box component="time" sx={{ color: "text.secondary", flex: "none", fontVariantNumeric: "tabular-nums", width: 38 }}>{formatTimeVi(event.at)}</Box>
                <span><Box component="b" sx={{ fontWeight: "fontWeightBold" }}>{event.name}</Box> {event.text}</span>
              </Box>
            ))}
          </Box>
          {feed.length ? null : <Typography sx={metaSx}>Chưa có gì mới từ lúc mở trang.</Typography>}
        </Box>
      </Box>
    </Box>
  );
}

function DoingRow({ onOpen, remind, row }: { onOpen: (id: string) => void; remind: LiveRemind; row: StudentProgressRow }) {
  const streak = wrongStreak(row.marks);
  const presence = row.presence ?? "active";
  const chip = presence !== "active"
    ? { tone: presenceCopy[presence].tone, label: presenceCopy[presence].label }
    : streak >= 3 ? { tone: "error" as const, label: `Sai ${streak} câu liền` } : { tone: "info" as const, label: "Đang làm" };
  const sub = [row.opens ? `Mở ${row.opens} lần` : "", row.tabLeaves ? `rời tab ${row.tabLeaves} lần` : ""].filter(Boolean).join(" · ");
  const tally = row.marks ? `Đúng ${countMarks(row.marks, "c")} · sai ${countMarks(row.marks, "w")}` : "";
  const [position] = (row.detail ?? "").split(" · ");
  const nudge = presence !== "active";
  return (
    <Box sx={rowSx}>
      <Person name={row.name} note={sub} />
      <Box>
        <Chip tone={chip.tone}>{chip.label}</Chip>
        {position ? <Typography sx={{ ...metaSx, mt: 0.5 }}>{position.replace("Câu", "Đang ở câu").replace("/", " / ")}</Typography> : null}
      </Box>
      <Box sx={{ gridColumn: { lg: "auto", xs: "1 / -1" }, minWidth: 0 }}>
        {row.marks ? <QuestionMarksStrip current={row.current} marks={row.marks} size={13} /> : null}
        <Typography sx={{ ...metaSx, mt: 0.5 }}>{[tally, `lần trả lời cuối ${row.timestamp}`].filter(Boolean).join(" · ")}</Typography>
      </Box>
      {nudge
        ? <RowAction label="Nhắc em" onClick={() => remind.remindOne(row.id)} pending={remind.isPending} />
        : <RowAction label="Xem bài" onClick={() => onOpen(row.id)} />}
    </Box>
  );
}

function Person({ name, note }: { name: string; note?: string }) {
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, minWidth: 0 }}>
      <ErgPersonAvatar name={name} size={32} />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: "fontWeightBold" }} variant="body2">{name}</Typography>
        {note ? <Typography sx={metaSx}>{note}</Typography> : null}
      </Box>
    </Box>
  );
}

function ScoreTile({ onOpen, row }: { onOpen: (id: string) => void; row: StudentProgressRow }) {
  const tone = scoreTone(scoreRatio(row));
  const tint = t.statusTint[tone ?? "neutral"];
  const wrong = countMarks(row.marks, "w");
  const score = typeof row.score === "number" ? scoreOnScale(row) : "Chờ chấm";
  return (
    <ButtonBase
      onClick={() => onOpen(row.id)}
      sx={{ bgcolor: tint.bg, border: 1, borderColor: t.color.divider, borderRadius: `${t.radius.control}px`, color: tint.color, display: "block", minWidth: 0, px: 1.125, py: 0.75, textAlign: "left" }}
    >
      <Typography noWrap sx={{ ...t.type.smallStrong }}>{row.name}</Typography>
      <Typography noWrap sx={{ fontVariantNumeric: "tabular-nums", ...t.type.note }}>
        {row.marks ? `${score} · ${wrong ? `sai ${wrong}` : "không sai"}` : score}
      </Typography>
    </ButtonBase>
  );
}

function Group({ children, count, title }: { children: ReactNode; count: string; title: string }) {
  return (
    <Box component="section" sx={{ mb: 1.5 }}>
      <Typography component="h2" sx={{ alignItems: "baseline", display: "flex", gap: 1, mb: 1, ...t.type.smallStrong }}>
        {title} <Box component="small" sx={metaSx}>{count}</Box>
      </Typography>
      <Box sx={cardSx}>{children}</Box>
    </Box>
  );
}

function Chip({ children, tone }: { children: ReactNode; tone: "success" | "warning" | "error" | "info" | "neutral" }) {
  const tint = t.statusTint[tone];
  return <Box component="span" sx={{ bgcolor: tint.bg, borderRadius: `${t.radius.chip}px`, color: tint.color, display: "inline-block", px: 1.125, py: 0.25, whiteSpace: "nowrap", ...t.type.label }}>{children}</Box>;
}

function RowAction({ label, onClick, pending }: { label: string; onClick: () => void; pending?: boolean }) {
  return (
    <Box sx={{ textAlign: "right" }}>
      <Button disabled={pending} onClick={onClick} size="small" variant="outlined">{label}</Button>
    </Box>
  );
}

function Empty({ text }: { text: string }) {
  return <Typography sx={{ ...metaSx, px: 1.75, py: 1.5 }}>{text}</Typography>;
}
