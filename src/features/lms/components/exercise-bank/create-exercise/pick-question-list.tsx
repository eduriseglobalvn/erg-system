import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HelpOutlineIcon from "@mui/icons-material/HelpOutlined";
import { ErgEmptyState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { getQuestionTypeConfig } from "../exercise-question-detail-dialog";
import type { BankQuestion } from "./types";

const difficultyChip = {
  core: { label: "Cơ bản", tone: "success" },
  stretch: { label: "Nâng cao", tone: "warning" },
  challenge: { label: "Thử thách", tone: "error" },
} as const;

export function PickQuestionList({
  isQuestionsLoading,
  displayedQuestions,
  selectedQuestionIds,
  toggleQuestion,
}: {
  isQuestionsLoading: boolean;
  displayedQuestions: BankQuestion[];
  selectedQuestionIds: string[];
  toggleQuestion: (id: string) => void;
}) {
  if (isQuestionsLoading && displayedQuestions.length === 0) {
    return (
      <Stack spacing={1.5} sx={{ flex: 1, p: { xs: 2, sm: 3 } }}>
        {[1, 2, 3, 4].map((i) => (
          <Box key={i} sx={{ display: "grid", gap: 1 }}>
            <ErgSkeleton height={16} width="60%" />
            <ErgSkeleton height={12} width="35%" />
          </Box>
        ))}
      </Stack>
    );
  }

  if (displayedQuestions.length === 0) {
    return (
      <Box sx={{ flex: 1, p: 3 }}>
        <ErgEmptyState icon={<HelpOutlineIcon />} title="Không có câu hỏi khớp bộ lọc." />
      </Box>
    );
  }

  return (
    <Box sx={{ flex: 1, overflowY: "auto", px: { xs: 2, sm: 3 }, py: 1.5 }}>
      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          listStyle: "none",
          border: 1,
          borderColor: "divider",
          borderRadius: `${ergEnterpriseTokens.radius.card}px`,
          overflow: "hidden",
          bgcolor: "background.paper",
        }}
      >
        {displayedQuestions.map((q, idx) => {
          const isSelected = selectedQuestionIds.includes(q.id);
          const difficulty = difficultyChip[q.difficulty as keyof typeof difficultyChip] ?? difficultyChip.challenge;
          const meta = [q.levelLabel, q.categoryLabel, getQuestionTypeConfig(q.type).label].filter(Boolean).join(" · ");

          return (
            <Box component="li" key={q.id} sx={{ "& + &": { borderTop: 1, borderColor: "divider" } }}>
              <ButtonBase
                role="checkbox"
                aria-checked={isSelected}
                onClick={() => toggleQuestion(q.id)}
                sx={{
                  width: "100%",
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "flex-start",
                  gap: 1,
                  px: 1,
                  py: 1,
                  textAlign: "left",
                  bgcolor: isSelected ? "action.selected" : "transparent",
                  "&:hover": { bgcolor: isSelected ? "action.selected" : "action.hover" },
                }}
              >
                <Checkbox size="small" checked={isSelected} tabIndex={-1} disableRipple sx={{ p: 0.5 }} slotProps={{ input: { "aria-hidden": true } }} />
                <Box sx={{ flex: 1, minWidth: 0, pt: 0.5 }}>
                  <Typography variant="body2" sx={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    <Box component="span" sx={{ color: "text.secondary", mr: 0.75 }}>
                      {idx + 1}.
                    </Box>
                    {q.stem}
                  </Typography>
                  <Typography variant="caption" component="p" noWrap sx={{ mt: 0.25, color: "text.secondary" }}>
                    {meta}
                  </Typography>
                </Box>
                <ErgStatusChip dot={false} label={difficulty.label} tone={difficulty.tone} sx={{ flexShrink: 0, mt: 0.5 }} />
              </ButtonBase>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
