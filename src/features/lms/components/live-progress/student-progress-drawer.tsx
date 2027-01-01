import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { AppSelect } from "@/components/erg-mui/app-select";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgDrawer } from "@/components/erg-mui/erg-overlays";
import { formatDateTimeVi, formatTimeVi } from "@/domain/formatters/format-date";
import { loadAttemptLog } from "@/features/lms/api/lms-class-score-board-api";
import { liveProgressKeys, useGrantRetake, useLiveStudentActivity, type LiveActivityEntry } from "@/features/lms/api/lms-live-progress-api";
import { assignmentKindOf } from "@/features/lms/components/assignment-kind";
import { scoreLabel } from "@/features/lms/components/assignment-progress-mobile/progress-student-row";
import { retakeRefusal } from "@/features/lms/components/live-progress/retake-refusal";
import { reviewsOfAttempt, type AnswerReview } from "@/features/lms/components/live-progress/live-answer-review";
import { fastAnswerNote, integrityNote, type StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";
import { AnswerReviewDetail, ReviewChip } from "@/features/lms/components/live-progress/review-chip";
import { useLiveRemind } from "@/features/lms/components/live-progress/use-live-remind";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type ClassWrong = Map<string, { wrong: number; answered: number }>;

const MARK_WORD: Record<string, string> = { c: "đúng", w: "sai", p: "chờ chấm" };
const DEVICE_WORD: Record<string, string> = { phone: "điện thoại", tablet: "máy tính bảng", desktop: "máy tính" };

/** "điện thoại", "máy tính bảng", "máy tính"; "" when the player sent no hint. */
export function deviceLabel(device?: string | null) {
  return (device && DEVICE_WORD[device]) || "";
}

/** One line of the activity log in words. */
export function activityText(entry: LiveActivityEntry) {
  switch (entry.type) {
    case "open": return deviceLabel(entry.device) ? `Mở bài trên ${deviceLabel(entry.device)}` : "Mở bài";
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

/** Average visible time over the questions the student spent time on; null when none was measured. */
export function averageQuestionMs(questionMs: Readonly<Record<string, number>> | undefined) {
  const spent = Object.values(questionMs ?? {}).filter((ms) => ms > 0);
  return spent.length ? Math.round(spent.reduce((sum, ms) => sum + ms, 0) / spent.length) : null;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, px: 1.25, py: 1, minWidth: 0 }}>
      <Typography component="dt" variant="caption" sx={{ color: "text.secondary" }}>{label}</Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: "anywhere", fontWeight: "fontWeightBold", fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
    </Box>
  );
}

/**
 * One student (full-screen sheet on a phone): figures, every question in package order with what was given and the
 * time on it, the activity log, "Nhắc" while not handed in and "Cho làm lại" (Kiểm tra, attempts used up).
 * Luyện tập: an attempt picker over the attempt log.
 */
export function StudentProgressDrawer({
  assignmentId,
  assignmentKind,
  classWrong,
  onClose,
  reviews,
  row,
}: {
  assignmentId: string;
  assignmentKind?: string | null;
  classWrong: ClassWrong;
  onClose: () => void;
  /** The latest attempt's reviews from the class digest, shown until this student's own read arrives. */
  reviews: AnswerReview[] | undefined;
  row: StudentProgressRow;
}) {
  const training = assignmentKindOf(assignmentKind) === "training";
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [confirmRetake, setConfirmRetake] = useState(false);
  const attemptLog = useQuery({
    queryKey: [...liveProgressKeys.all(assignmentId), "attempt-log", row.id],
    queryFn: () => loadAttemptLog(assignmentId, row.id),
    enabled: training,
    refetchOnWindowFocus: false,
  });
  const attempts = attemptLog.data?.attempts ?? [];
  const activity = useLiveStudentActivity(assignmentId, row.id, attemptId);
  const reminder = useLiveRemind(assignmentId, [row]);
  const retake = useGrantRetake(assignmentId);
  const data = activity.data;
  const questionMs = data?.questionMs ?? {};
  const list = data?.questions?.length ? reviewsOfAttempt(data.questions, data.answers) : attemptId ? [] : reviews ?? [];
  const right = list.filter((review) => review.mark === "c").length;
  const wrong = list.filter((review) => review.mark === "w").length;
  const answered = list.filter((review) => review.mark !== "-").length;
  const average = averageQuestionMs(questionMs);
  const stats: Array<[string, string]> = [
    ["Điểm", attemptId ? "—" : scoreLabel(row, "—")],
    ["Đã làm", list.length ? `${answered}/${list.length}` : `${row.progress}%`],
    ["Đúng", list.length ? String(right) : "—"],
    ["Sai", list.length ? String(wrong) : "—"],
    ["Lần mở bài", String(data?.opens ?? row.opens ?? 0)],
    ["Lần rời tab", String(data?.tabLeaves ?? row.tabLeaves ?? 0)],
    ["Thời gian rời tab", durationLabel(data?.awayMs ?? 0)],
    ["Dấu hiệu gian lận", integrityNote(data?.integrity ?? row.integrity) || "Không"],
    ["Tốc độ trả lời", fastAnswerNote(data?.integrity ?? row.integrity, list.length || row.marks?.length) || "Bình thường"],
    ["TB mỗi câu", average === null ? "—" : durationLabel(average)],
    ["Thiết bị", deviceLabel(data?.device) || "—"],
    [data?.submittedAt ? "Nộp lúc" : "Bắt đầu", formatDateTimeVi(data?.submittedAt ?? data?.startedAt) || "—"],
  ];
  const canRemind = row.status !== "completed";
  const remindedLabel = reminder.remindedLabel(row.id);

  const grantRetake = () =>
    retake.mutate(row.id, {
      onError: (error) => toast.error(`Không cho làm lại được. ${retakeRefusal(error)}`),
      onSuccess: () => {
        setConfirmRetake(false);
        toast.success(`${row.name} được làm thêm 1 lần. Lần nộp mới sẽ tính điểm.`);
      },
    });

  return (
    <ErgDrawer open onClose={onClose} title={row.name} description={row.className}>
      <Box sx={{ display: "grid", gap: 2.5 }}>
        {training && attempts.length > 1 ? (
          <AppSelect aria-label="Chọn lần làm" onChange={(event) => setAttemptId(event.target.value || null)} style={{ width: "100%" }} value={attemptId ?? ""}>
            <option value="">Lần mới nhất</option>
            {attempts.map((attempt) => <option key={attempt.attemptId} value={attempt.attemptId}>{`Lần ${attempt.number}`}</option>)}
          </AppSelect>
        ) : null}
        <Box component="dl" sx={{ m: 0, display: "grid", gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          {stats.map(([label, value]) => <Stat key={label} label={label} value={value} />)}
        </Box>
        {canRemind ? (
          <Box>
            <ErgButton disabled={Boolean(reminder.disabledReason)} loading={reminder.isPending} onClick={reminder.remind} variant="outlined">
              {row.status === "inprogress" ? "Nhắc em quay lại làm bài" : "Nhắc em làm bài"}
            </ErgButton>
            {reminder.disabledReason || remindedLabel ? (
              <Typography variant="caption" component="p" sx={{ color: "text.secondary", mt: 0.5 }}>{reminder.disabledReason || remindedLabel}</Typography>
            ) : null}
          </Box>
        ) : null}
        {data?.canGrantRetake ? (
          <Box>
            <ErgButton onClick={() => setConfirmRetake(true)} variant="outlined">Cho làm lại</ErgButton>
            <ErgConfirmDialog
              confirmLabel="Cho làm lại"
              description={`${row.name} đã dùng hết lượt làm bài kiểm tra này.`}
              impact="Em được làm thêm 1 lần. Bài cũ vẫn lưu trong lịch sử, nhưng điểm tính theo lần nộp mới nhất."
              loading={retake.isPending}
              onCancel={() => setConfirmRetake(false)}
              onConfirm={grantRetake}
              open={confirmRetake}
              title="Cho em làm lại?"
            />
          </Box>
        ) : null}

        <Box component="section">
          <Typography variant="subtitle2" component="h3">Từng câu</Typography>
          <Typography variant="caption" component="p" sx={{ color: "text.secondary", mb: 1 }}>Số câu trong gói gốc, không theo thứ tự trộn.</Typography>
          {list.length ? (
            <Box sx={{ display: "grid", gap: 0.5, gridTemplateColumns: "repeat(auto-fill, minmax(32px, 1fr))" }}>
              {list.map((review) => <ReviewChip classWrong={classWrong.get(review.questionId)} key={review.questionId} review={review} square />)}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ color: "text.secondary" }}>{activity.isLoading ? "Đang tải…" : "Chưa có bài làm."}</Typography>
          )}
        </Box>

        {list.some((review) => review.mark !== "-") ? (
          <Box component="section">
            <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>Xem bài làm</Typography>
            <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 1 }}>
              {list.map((review) => (
                <Box component="li" key={review.questionId} sx={{ border: 1, borderColor: review.mark === "w" ? "error.light" : "divider", borderRadius: `${t.radius.control}px`, p: 1.25 }}>
                  <AnswerReviewDetail
                    classWrong={classWrong.get(review.questionId)}
                    meta={questionMs[review.questionId] ? durationLabel(questionMs[review.questionId]) : undefined}
                    review={review}
                  />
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
