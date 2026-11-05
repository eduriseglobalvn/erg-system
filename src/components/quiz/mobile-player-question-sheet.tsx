import { useState } from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import CloseIcon from "@mui/icons-material/Close";
import ViewListIcon from "@mui/icons-material/ViewList";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";

import { QuestionNavigator } from "@/components/quiz/question-navigator";
import type { Question } from "@/domain/quiz/types";

export function MobileQuestionSheet({
  answeredQuestionIds,
  bookmarkCount,
  bookmarkedQuestionIds,
  currentIndex,
  questions,
  onJumpToQuestion,
}: {
  answeredQuestionIds: string[];
  bookmarkCount: number;
  bookmarkedQuestionIds: string[];
  currentIndex: number;
  questions: Question[];
  onJumpToQuestion: (index: number) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton aria-label="Mở mục lục câu hỏi" color="primary" sx={{ height: 44, width: 44 }} onClick={() => setOpen(true)}>
        <ViewListIcon fontSize="small" />
      </IconButton>
      <Drawer
        anchor="top"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { sx: { height: "100svh", maxHeight: "100svh", width: "100vw", maxWidth: "none", backgroundColor: "background.default" } } }}
      >
        <Box sx={{ bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", position: "relative", px: 2, py: 1.5 }}>
          <IconButton
            aria-label="Đóng mục lục câu hỏi"
            color="primary"
            sx={{ left: 16, position: "absolute", top: "50%", transform: "translateY(-50%)" }}
            onClick={() => setOpen(false)}
          >
            <ChevronLeftIcon />
          </IconButton>
          <Box sx={{ color: "text.primary", fontWeight: "fontWeightBold", textAlign: "center", typography: "body1" }}>Mục lục</Box>
          <Box sx={{ color: "text.secondary", fontWeight: "fontWeightBold", textAlign: "center", typography: "caption" }}>
            {bookmarkCount} câu đã đánh dấu
          </Box>
          <IconButton
            aria-label="Đóng mục lục câu hỏi"
            color="primary"
            sx={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)" }}
            onClick={() => setOpen(false)}
          >
            <CloseIcon />
          </IconButton>
        </Box>
        <QuestionNavigator
          answeredQuestionIds={answeredQuestionIds}
          sx={{ border: 0, borderRadius: 0, boxShadow: "none", minHeight: "calc(100svh - 68px)" }}
          currentIndex={currentIndex}
          flaggedQuestionIds={bookmarkedQuestionIds}
          onJumpToQuestion={(index) => {
            onJumpToQuestion(index);
            setOpen(false);
          }}
          questions={questions}
          started
        />
      </Drawer>
    </>
  );
}

export function IntroStat({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, boxShadow: 1, px: 1.5, py: 1.5, textAlign: "center" }}>
      <Box sx={{ color: "text.secondary", fontWeight: "fontWeightBold", typography: "caption" }}>{label}</Box>
      <Box sx={{ color: "primary.main", fontWeight: "fontWeightMedium", mt: 0.5, typography: "body2" }}>{value}</Box>
    </Box>
  );
}
