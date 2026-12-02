import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import type { QuestionSummary } from "@/features/lms/components/live-progress/live-answer-review";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/**
 * "Theo câu hỏi": each question in package order with how many answered, how many got it wrong, the wrong answers
 * given most often and who gave them. Most-missed questions are marked so the teacher sees what to re-teach.
 */
export function LiveQuestionsView({ names, onOpenStudent, questions }: {
  names: Map<string, string>;
  onOpenStudent: (studentId: string) => void;
  questions: QuestionSummary[];
}) {
  if (!questions.length) {
    return <Typography variant="body2" sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>Chưa có bài làm nào để tổng hợp theo câu.</Typography>;
  }
  const most = Math.max(...questions.map((question) => question.wrong));
  return (
    <Box sx={{ p: 1.5 }}>
      <Typography variant="caption" component="p" sx={{ color: "text.secondary", mb: 1 }}>Số câu trong gói gốc, không theo thứ tự trộn.</Typography>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 1 }}>
        {questions.map((question) => (
          <Box component="li" key={question.questionId} sx={{ border: 1, borderColor: question.wrong && question.wrong === most ? "error.main" : "divider", borderRadius: `${t.radius.control}px`, p: 1.5 }}>
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: "fontWeightBold" }}>{`Câu ${question.number}`}</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>{question.kindLabel}</Typography>
              <Typography variant="body2" sx={{ ml: "auto", color: question.wrong ? "error.main" : "text.secondary", fontWeight: "fontWeightMedium" }}>
                {`${question.wrong}/${question.answered} em sai`}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ mt: 0.25 }}>{question.title}</Typography>
            {question.commonWrong.length ? (
              <Typography variant="caption" component="p" sx={{ color: "text.secondary", mt: 0.5 }}>
                {`Hay chọn sai: ${question.commonWrong.map((item) => `${item.chosen} (${item.count})`).join(" · ")}`}
              </Typography>
            ) : null}
            {question.wrongStudents.length ? (
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.75 }}>
                {question.wrongStudents.map((student) => (
                  <Box
                    component="button"
                    key={student.studentId}
                    onClick={() => onOpenStudent(student.studentId)}
                    title={student.chosen}
                    type="button"
                    sx={{ border: 1, borderColor: "divider", borderRadius: `${t.radius.chip}px`, bgcolor: "background.paper", color: "text.primary", cursor: "pointer", px: 1, py: 0.25, typography: "caption", "&:hover": { bgcolor: "action.hover" } }}
                  >
                    {names.get(student.studentId) ?? student.studentId}
                  </Box>
                ))}
              </Box>
            ) : null}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
