import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDrawer } from "@/components/erg-mui/erg-overlays";
import { formatDateTimeVi, formatTimeVi } from "@/domain/formatters/format-date";
import { useLiveStudentActivity, type LiveActivityEntry } from "@/features/lms/api/lms-live-progress-api";
import { useRemindPending } from "@/features/lms/components/assignment-progress-mobile/use-remind-pending";
import { scoreLabel } from "@/features/lms/components/assignment-progress-mobile/progress-student-row";
import type { AnswerReview } from "@/features/lms/components/live-progress/live-answer-review";
import type { StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";
import { AnswerReviewDetail, ReviewChip } from "@/features/lms/components/live-progress/review-chip";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type ClassWrong = Map<string, { wrong: number; answered: number }>;

const MARK_WORD: Record<string, string> = { c: "đúng", w: "sai", p: "chờ chấm" };

/** One line of the activity log in words. */
export function activityText(entry: LiveActivityEntry) {
  switch (entry.type) {
    case "open": return "Mở bài";
    case "hide": return "Rời tab";
    case "back": return `Quay lại tab${entry.ms ? ` sau ${durationLabel(entry.ms)}` : ""}`;
    case "close": return "Đóng bài";
    case "drop": return "Mất kết nối";
    case "answer": return `Trả lời câu ${entry.question ?? "?"}${entry.mark && MARK_WORD[entry.mark] ? ` (${MARK_WORD[entry.mark]})` : ""}`;
    case "submit": return "Nộp bài";
    default: return entry.type ?? "";
  }
}

export function durationLabel(ms: number) {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} giây`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} phút ${seconds % 60} giây` : `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, px: 1.25, py: 1, minWidth: 0 }}>
      <Typography component="dt" variant="caption" sx={{ color: "text.secondary" }}>{label}</Typography>
      <Typography component="dd" variant="body2" noWrap sx={{ m: 0, fontWeight: "fontWeightBold", fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
    </Box>
  );
}

/** One student: 8 figures, every question, where it went wrong (with the class rate) and what happened when. */
export function StudentProgressDrawer({
  assignmentId,
  assignmentTitle,
  classWrong,
  onClose,
  reviews,
  row,
}: {
  assignmentId: string;
  assignmentTitle: string;
  classWrong: ClassWrong;
  onClose: () => void;
  reviews: AnswerReview[] | undefined;
  row: StudentProgressRow;
}) {
  const activity = useLiveStudentActivity(assignmentId, row.id);
  const reminder = useRemindPending([row], assignmentTitle, row.status === "inprogress");
  const data = activity.data;
  const list = reviews ?? [];
  const right = list.filter((review) => review.mark === "c").length;
  const wrongReviews = list.filter((review) => review.mark === "w");
  const answered = list.filter((review) => review.mark !== "-").length;
  const stats: Array<[string, string]> = [
    ["Điểm", scoreLabel(row, "—")],
    ["Đã làm", list.length ? `${answered}/${list.length}` : `${row.progress}%`],
    ["Đúng", list.length ? String(right) : "—"],
    ["Sai", list.length ? String(wrongReviews.length) : "—"],
    ["Lần mở bài", String(data?.opens ?? row.opens ?? 0)],
    ["Lần rời tab", String(data?.tabLeaves ?? row.tabLeaves ?? 0)],
    ["Thời gian rời tab", durationLabel(data?.awayMs ?? 0)],
    [data?.submittedAt ? "Nộp lúc" : "Bắt đầu", formatDateTimeVi(data?.submittedAt ?? data?.startedAt) || "—"],
  ];
  const canRemind = row.status !== "completed";

  return (
    <ErgDrawer open onClose={onClose} title={row.name} description={row.className}>
      <Box sx={{ display: "grid", gap: 2.5 }}>
        <Box component="dl" sx={{ m: 0, display: "grid", gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          {stats.map(([label, value]) => <Stat key={label} label={label} value={value} />)}
        </Box>
        {canRemind ? (
          <Box>
            <ErgButton disabled={Boolean(reminder.disabledReason)} loading={reminder.isPending} onClick={reminder.remind} variant="outlined">
              {row.status === "inprogress" ? "Nhắc em quay lại làm bài" : "Nhắc em làm bài"}
            </ErgButton>
            {reminder.disabledReason ? <Typography variant="caption" component="p" sx={{ color: "text.secondary", mt: 0.5 }}>{reminder.disabledReason}</Typography> : null}
          </Box>
        ) : null}

        <Box component="section">
          <Typography variant="subtitle2" component="h3">Từng câu</Typography>
          <Typography variant="caption" component="p" sx={{ color: "text.secondary", mb: 1 }}>Số câu trong gói gốc, không theo thứ tự trộn.</Typography>
          {list.length ? (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
              {list.map((review) => <ReviewChip classWrong={classWrong.get(review.questionId)} key={review.questionId} review={review} />)}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa có bài làm.</Typography>
          )}
        </Box>

        {wrongReviews.length ? (
          <Box component="section">
            <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>Sai ở đâu</Typography>
            <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 1 }}>
              {wrongReviews.map((review) => (
                <Box component="li" key={review.questionId} sx={{ border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, p: 1.25 }}>
                  <AnswerReviewDetail classWrong={classWrong.get(review.questionId)} review={review} />
                </Box>
              ))}
            </Box>
          </Box>
        ) : null}

        <Box component="section">
          <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>Hoạt động</Typography>
          {activity.isError || !data?.log?.length ? (
            <Typography variant="body2" sx={{ color: "text.secondary" }}>{activity.isLoading ? "Đang tải…" : "Chưa có hoạt động."}</Typography>
          ) : (
            <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 0.5 }}>
              {[...data.log].reverse().map((entry, index) => (
                <Box component="li" key={index} sx={{ display: "flex", gap: 1.5, typography: "body2" }}>
                  <Box component="time" dateTime={entry.at} sx={{ color: "text.secondary", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{formatTimeVi(entry.at)}</Box>
                  <Box component="span" sx={{ color: entry.type === "hide" || entry.type === "close" || entry.type === "drop" ? "error.main" : "text.primary" }}>{activityText(entry)}</Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Box>
    </ErgDrawer>
  );
}
