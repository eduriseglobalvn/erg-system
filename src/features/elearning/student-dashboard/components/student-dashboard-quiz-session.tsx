import { useEffect } from "react";
import { toast } from "sonner";
import { useIsStudentPreview } from "@/platform/auth/hooks/use-student-preview";
import ArrowLeft from "@mui/icons-material/ArrowBackRounded";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { PlayerShell } from "@/features/lcms/quiz/player/player-shell";
import { useQuizIntegrityGuard } from "@/features/lcms/quiz/player/integrity/use-quiz-integrity-guard";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { MUI_BG, MUI_TEXT } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace-styles";
import { useNoelQuizSeason } from "@/features/elearning/student-dashboard/hooks/use-noel-quiz-season";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { PlayerShellProps } from "@/features/lcms/quiz/player/player-shell-props";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

export function StudentQuizAssignmentMissing({ onBack }: { onBack: () => void }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", bgcolor: MUI_BG, p: 3 }}>
      <Box sx={{ maxWidth: 520, width: "100%", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 3, p: 3, textAlign: "center" }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Không tìm thấy bài được giao</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Bài này không còn trong dữ liệu tài khoản hiện tại. Không thể mở bằng một bài khác.
        </Typography>
        <Button variant="outlined" sx={{ mt: 2, borderRadius: 2 }} onClick={onBack}>
          Quay lại bảng học tập
        </Button>
      </Box>
    </Box>
  );
}

export function StudentQuizNotReady({ assignment, onBack }: { assignment: StudentDashboardAssignment; onBack: () => void }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", bgcolor: MUI_BG, p: 3 }}>
      <Box sx={{ maxWidth: 560, width: "100%", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 3, p: 3, textAlign: "center" }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Assessment chưa sẵn sàng</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Backend chưa trả về quiz gắn với “{assignment.title}”. Hệ thống không tự suy đoán quiz từ assignment id.
        </Typography>
        <Button variant="outlined" sx={{ mt: 2, borderRadius: 2 }} onClick={onBack}>
          Quay lại bảng học tập
        </Button>
      </Box>
    </Box>
  );
}

export function StudentQuizSession({
  assignment,
  copy,
  onBack,
  practicePart,
  runtimePortal,
}: {
  /** No id: self-practice ("Tự ôn"), started without an assignment. */
  assignment: Pick<StudentDashboardAssignment, "dueAt" | "dueLabel" | "estimatedMinutes" | "kind" | "quizId" | "retakeGranted" | "subjectLabel" | "teacherName" | "title"> & { id?: string; status?: StudentDashboardAssignment["status"] };
  copy: DashboardCopy;
  onBack: () => void;
  practicePart?: PlayerShellProps["practicePart"];
  runtimePortal: "lms" | "elearning";
}) {
  const { areaRef, confirmLeave, leave, onAnswer, onPhaseChange, stay, submitEvents } = useQuizIntegrityGuard(onBack);
  // Preview: reuse the offline player (local grading) so no server attempt is created or submitted.
  const preview = useIsStudentPreview();
  useEffect(() => {
    if (preview) toast.info("Chế độ xem thử: bài làm không được nộp.");
  }, [preview]);
  const season = useNoelQuizSeason(assignment, preview);
  const subjectLabel = assignment.subjectLabel ?? "Chưa có môn học";
  const teacherName = assignment.teacherName ?? "Chưa có giáo viên";
  return (
    <Box
      sx={{
        // Only the web player (from 768px) owns a fixed-height frame; on a phone the page itself scrolls, or the
        // question below the fold is clipped and a focused piece scrolls the hidden frame instead.
        "@media (min-width: 768px)": { height: "100vh", overflow: "hidden" },
        bgcolor: "background.default",
        // The photo sits under a veil of the scheme's ground, so a dark scheme stays dark.
        backgroundImage: (t) =>
          `linear-gradient(180deg, ${alpha(t.palette.background.default, 0.82)}, ${alpha(t.palette.background.default, 0.9)}), url('https://media.erg.edu.vn/logo/bg.jpg')`,
        backgroundPosition: "center",
        backgroundSize: "cover",
        color: MUI_TEXT,
        fontFamily: "var(--font-app)",
      }}
    >
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{
          // The web player (from 768px, the useIsMobile cut) draws its own top bar (WL1–WL5).
          "@media (min-width: 768px)": { display: "none" },
          bgcolor: (t) => alpha(t.palette.background.paper, 0.72),
          borderBottom: "1px solid",
          borderColor: "divider",
          backdropFilter: "blur(18px)",
          boxShadow: "none",
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 48, md: 46 }, gap: { xs: 1, md: 1.5 }, px: { xs: 1.25, md: 2 } }}>
          <Button
            size="small"
            startIcon={<ArrowLeft sx={{ fontSize: 18 }} />}
            variant="outlined"
            onClick={onBack}
            sx={{
              bgcolor: (t) => alpha(t.palette.background.paper, 0.64),
              borderColor: "divider",
              borderRadius: 2,
              color: "primary.main",
              fontWeight: 600,
              minHeight: 34,
              px: 1.35,
              whiteSpace: "nowrap",
              "&:hover": {
                bgcolor: "background.paper",
                borderColor: "primary.main",
              },
            }}
          >
            {copy.backToDashboard}
          </Button>
          <Box sx={{ minWidth: 0, flex: 1, textAlign: "right" }}>
            <Typography noWrap variant="subtitle2" sx={{ color: "primary.main", fontSize: { xs: 12, md: 13 }, fontWeight: 600, lineHeight: 1.2 }}>
              {assignment.title}
            </Typography>
            <Typography noWrap variant="caption" sx={{ color: "text.secondary", display: { xs: "none", md: "block" }, lineHeight: 1.15 }}>
              {assignment.id ? copy.sessionDescription(subjectLabel, teacherName, assignment.dueLabel) : `Tự ôn • ${subjectLabel}`}
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>
      <Box
        ref={areaRef}
        sx={{
          px: 0.75,
          py: 0.75,
          "@media (min-width: 768px)": { height: "100vh", overflow: "hidden", p: 0 },
          // No selecting/copying question text; answer boxes stay selectable so typing and the caret work.
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTouchCallout: "none",
          "& input, & textarea, & [contenteditable=\"true\"]": { userSelect: "text", WebkitUserSelect: "text" },
        }}
      >
        <PlayerShell
          assignmentId={assignment.id}
          quizId={assignment.quizId}
          title={assignment.title}
          portableOffline={preview} season={season}
          resumeAttempt={assignment.status === "in_progress" || assignment.retakeGranted}
          practicePart={practicePart}
          runtimePortal={runtimePortal}
          welcomeMeta={{ preview, dueAt: assignment.dueAt, subjectLabel: assignment.subjectLabel, timeLimitMinutes: assignment.estimatedMinutes }}
          onExit={onBack}
          onPhaseChange={onPhaseChange}
          onAnswer={onAnswer}
          submitEvents={submitEvents}
        />
      </Box>
      <ErgConfirmDialog
        open={confirmLeave}
        title="Thoát bài làm?"
        description="Câu trả lời đã được lưu. Bạn có thể quay lại làm tiếp sau."
        cancelLabel="Ở lại làm bài"
        confirmLabel="Thoát"
        onCancel={stay}
        onConfirm={leave}
      />
    </Box>
  );
}
