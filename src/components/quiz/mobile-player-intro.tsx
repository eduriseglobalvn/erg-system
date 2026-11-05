import type { CSSProperties } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { IntroStat } from "@/components/quiz/mobile-player-question-sheet";
import type { Question, Quiz } from "@/domain/quiz/types";

type Props = {
  modeBadgeStyle: CSSProperties;
  playerCardStyle: CSSProperties;
  questions: Question[];
  quiz: Quiz;
  onStart: () => void;
};

export function MobilePlayerIntro({ modeBadgeStyle, playerCardStyle, questions, quiz, onStart }: Props) {
  return (
    <Box sx={{ display: { xs: "block", md: "none" } }}>
      <Box
        component="section"
        sx={{ bgcolor: "background.default", minHeight: "100svh" }}
        style={{ ...playerCardStyle, borderColor: "transparent" }}
      >
        <Box
          sx={{
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
            color: "text.secondary",
            fontWeight: "fontWeightBold",
            px: 2,
            py: 1.5,
            textAlign: "center",
            typography: "body2",
          }}
        >
          {quiz.title}
        </Box>
        <Box sx={{ px: 2, py: 2.5 }}>
          <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, boxShadow: 1, px: 2, py: 2.5 }}>
            <Box
              sx={{ borderRadius: 1, display: "inline-flex", fontWeight: "fontWeightBold", px: 1.5, py: 0.5, typography: "caption" }}
              style={modeBadgeStyle}
            >
              {quiz.settings.mode === "training" ? "Chế độ luyện tập" : "Chế độ kiểm tra"}
            </Box>
            <Typography sx={{ color: "text.secondary", mb: 0, mt: 2 }} variant="body2">
              Bài làm trên mobile hiển thị theo dạng tối giản để dễ thao tác trên Android.
            </Typography>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(2, 1fr)", mt: 2.5, textAlign: "center" }}>
              <IntroStat label="Số câu" value={String(questions.length)} />
              <IntroStat label="Chế độ" value={quiz.settings.mode === "training" ? "Luyện tập" : "Kiểm tra"} />
              {quiz.settings.timeLimitMinutes ? (
                <IntroStat label="Thời lượng" value={`${quiz.settings.timeLimitMinutes} phút`} />
              ) : null}
            </Box>
            <ErgButton fullWidth sx={{ minHeight: 44, mt: 2.5 }} variant="contained" onClick={onStart}>
              Bắt đầu làm bài
            </ErgButton>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
