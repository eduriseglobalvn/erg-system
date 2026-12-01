import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { QuestionBodyWithImage } from "@/components/quiz/questions/shared";
import type { QuestionComponentProps } from "@/components/quiz/questions/types";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

/**
 * Statement rows x answer columns, one pick per row. Each row is its own grid with the same tracks (no subgrid or
 * display: contents, which Safari 15 handles badly); on phones the header hides and every cell names its column.
 */
export function JudgementQuestion({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  result,
}: QuestionComponentProps) {
  const rows = question.judgementRows ?? [];
  const columns = question.judgementColumns ?? [];
  const responses = value.judgementResponses ?? {};
  const tracks = {
    xs: `repeat(${columns.length}, minmax(0, 1fr))`,
    // The statement keeps 120px even with 7 columns at 600px, so it is never squeezed out of view.
    sm: `minmax(120px, 2fr) repeat(${columns.length}, minmax(48px, 1fr))`,
  };

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region-wide" sx={{ border: `1px solid ${tokens.color.border}`, borderRadius: `${tokens.radius.card}px`, bgcolor: "background.paper", overflow: "hidden" }}>
        <Box aria-hidden sx={{ display: { xs: "none", sm: "grid" }, gridTemplateColumns: tracks.sm, gap: 1, px: 2, py: 1.25, bgcolor: tokens.color.surfaceMuted, borderBottom: `1px solid ${tokens.color.border}`, typography: "caption", color: "text.secondary" }}>
          <span>Nhận định</span>
          {columns.map((column) => (
            <Box key={column.id} component="span" sx={{ textAlign: "center", fontWeight: "fontWeightBold" }}>{column.label}</Box>
          ))}
        </Box>
        {rows.map((row, index) => {
          const picked = responses[row.id];
          const correctId = result?.correctJudgementResponses?.[row.id] ?? row.correctColumnId;
          return (
            <Box
              key={row.id}
              role="radiogroup"
              aria-label={row.label}
              sx={{ display: "grid", gridTemplateColumns: tracks, gap: 1, alignItems: "center", px: 2, py: 1.25, borderTop: index === 0 ? 0 : `1px solid ${tokens.color.divider}` }}
            >
              <Box sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, typography: "body2", overflowWrap: "anywhere" }}>{row.label}</Box>
              {columns.map((column) => {
                const active = picked === column.id;
                // Review colours like choice options: the right column green, a wrong pick red.
                const tone = !reviewMode ? null : column.id === correctId ? "success.main" : active ? "error.main" : null;
                return (
                  <ButtonBase
                    key={column.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`${row.label}: ${column.label}`}
                    disabled={submitted}
                    onClick={() => onChange({ judgementResponses: { ...responses, [row.id]: column.id } })}
                    sx={(theme) => {
                      const accent = `var(--quiz-accent, ${theme.palette.primary.main})`;
                      return {
                        typography: "subtitle2",
                        alignItems: "center",
                        border: "1.5px solid",
                        borderColor: tone ?? (active ? accent : tokens.color.border),
                        borderRadius: `${tokens.radius.control}px`,
                        color: active ? "text.primary" : "text.secondary",
                        display: "flex",
                        gap: 0.75,
                        justifyContent: "center",
                        minHeight: 44,
                        minWidth: 0,
                        px: 0.75,
                        "&:hover": active || submitted ? {} : { borderColor: tokens.color.borderStrong, bgcolor: tokens.color.surfaceMuted },
                        "&.Mui-focusVisible": { boxShadow: tokens.shadow.focus },
                        "&.Mui-disabled": { cursor: "default" },
                      };
                    }}
                  >
                    <Box
                      component="span"
                      aria-hidden
                      sx={(theme) => ({
                        border: "2px solid",
                        borderColor: active ? `var(--quiz-accent, ${theme.palette.primary.main})` : tokens.color.borderStrong,
                        borderRadius: "50%",
                        boxShadow: active ? `inset 0 0 0 3px ${theme.palette.background.paper}` : "none",
                        bgcolor: active ? `var(--quiz-accent, ${theme.palette.primary.main})` : "transparent",
                        flexShrink: 0,
                        height: 18,
                        width: 18,
                      })}
                    />
                    <Box component="span" aria-hidden sx={{ display: { xs: "inline", sm: "none" }, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {column.label}
                    </Box>
                  </ButtonBase>
                );
              })}
            </Box>
          );
        })}
      </Box>
    </QuestionBodyWithImage>
  );
}
