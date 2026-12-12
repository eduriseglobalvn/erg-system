import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useEffect, useRef } from "react";

import { questionGridLayout, type GridSurface } from "@/components/quiz/question-grid-layout";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";

export type QuestionCellState = "done" | "current" | "todo" | "correct" | "wrong" | "skipped";
export type QuestionCell = { index: number; state: QuestionCellState; flagged: boolean; hidden?: boolean; answered?: boolean; current?: boolean };
// Review cells keep their result colour and mark the open question with `current` (a ring) instead of the "current" state.
const isCurrent = (cell: QuestionCell) => cell.state === "current" || Boolean(cell.current);

const STATE_ORDER: QuestionCellState[] = ["done", "current", "todo", "correct", "wrong", "skipped"];
const STATE_LABEL: Record<QuestionCellState, string> = {
  done: "đã làm",
  current: "đang làm",
  todo: "chưa làm",
  correct: "đúng",
  wrong: "sai",
  skipped: "bỏ trống",
};

const BORDER = "1.5px solid";
const stateSx: Record<QuestionCellState, object> = {
  done: { bgcolor: `var(--quiz-accent, ${tk.color.primary})`, borderColor: `var(--quiz-accent, ${tk.color.primary})`, color: `var(--quiz-accent-contrast, ${tk.color.surface})` },
  current: { bgcolor: tk.color.surface, borderColor: `var(--quiz-accent, ${tk.color.primary})`, color: tk.color.text },
  todo: { bgcolor: tk.color.surface, borderColor: tk.color.border, color: tk.color.textSecondary },
  correct: { bgcolor: tk.statusTint.success.bg, borderColor: ergAlpha(tk.color.success, 0.3), color: tk.statusTint.success.color },
  wrong: { bgcolor: tk.color.danger, borderColor: tk.color.danger, color: "error.contrastText" },
  skipped: { bgcolor: tk.color.surface, borderColor: tk.color.borderStrong, borderStyle: "dashed", color: tk.color.textSecondary },
};

const cellLabel = ({ index, state, flagged }: QuestionCell) =>
  `Câu ${index + 1}, ${STATE_LABEL[state]}${flagged ? ", đã đánh dấu" : ""}`;
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type QuestionNavigatorProps = {
  cells: QuestionCell[];
  surface: GridSurface;
  onSelect: (index: number) => void;
  legend: QuestionCellState[] | "auto";
  ariaLabel?: string;
  /** Cap on the scrolling grid; pass "none" when a parent (the phone sheet) already bounds the height. */
  gridMaxHeight?: number | "none";
};

export function QuestionNavigator({ cells, surface, onSelect, legend, ariaLabel = "Danh sách câu hỏi", gridMaxHeight = 320 }: QuestionNavigatorProps) {
  const layout = questionGridLayout(cells.length, surface);
  const visible = cells.filter((cell) => !cell.hidden);
  const scrollRef = useRef<HTMLDivElement>(null);
  const currentIndex = cells.find(isCurrent)?.index;

  // Opening the list lands on the question being worked on.
  useEffect(() => {
    const box = scrollRef.current;
    const current = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (box && current && box.scrollHeight > box.clientHeight) box.scrollTop = Math.max(0, current.offsetTop - box.clientHeight / 2);
  }, [currentIndex]);

  // From all cells, not just visible ones, so the legend doesn't jump while filtering.
  const legendStates = legend === "auto" ? STATE_ORDER.filter((state) => cells.some((cell) => cell.state === state)) : legend;
  const showFlagLegend = cells.some((cell) => cell.flagged);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minHeight: 0 }}>
      <Box
        ref={scrollRef}
        role="group"
        aria-label={ariaLabel}
        // Web always scrolls: in a height-bound side panel (13" laptop, 97 questions) this box is the flex child that
        // shrinks, and with overflow visible the cells spilled under the button below with no way to wheel to them.
        sx={{ maxHeight: layout.scroll ? gridMaxHeight : undefined, minHeight: 0, overflowY: layout.scroll || surface === "web" ? "auto" : "visible", p: 0.5, position: "relative" }}
      >
        <Box sx={{ display: "grid", gap: `${layout.gap}px`, gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))` }}>
          {visible.map((cell) => (
            <ButtonBase
              key={cell.index}
              type="button"
              aria-label={cellLabel(cell)}
              aria-current={isCurrent(cell) ? "true" : undefined}
              onClick={() => onSelect(cell.index)}
              sx={{
                border: BORDER,
                ...stateSx[cell.state],
                // Dense 10-column grid (21+ questions): thinner border and smaller radius, as in WL5.
                borderRadius: `${layout.fontSize === "caption" ? tk.radius.sm : tk.radius.control}px`,
                borderWidth: layout.fontSize === "caption" ? 1 : undefined,
                fontVariantNumeric: "tabular-nums",
                height: layout.cell,
                position: "relative",
                typography: layout.fontSize === "caption" ? "caption" : "body2",
                fontWeight: "fontWeightBold",
                width: "100%",
                boxShadow: cell.current ? `0 0 0 2px ${tk.color.surface}, 0 0 0 4px ${tk.color.primary}` : undefined,
                "&::after": cell.flagged ? flagDotSx : undefined,
                "&:focus-visible": { outline: `2px solid ${tk.color.primary}`, outlineOffset: 2 },
              }}
            >
              {cell.index + 1}
            </ButtonBase>
          ))}
        </Box>
      </Box>

      <Box component="ul" aria-label="Chú thích" sx={{ color: tk.color.textMuted, display: "flex", flexWrap: "wrap", gap: "6px 14px", listStyle: "none", m: 0, p: 0, typography: "caption" }}>
        {legendStates.map((state) => (
          <Box component="li" key={state} sx={{ alignItems: "center", display: "inline-flex", gap: 0.5 }}>
            <Box component="span" aria-hidden sx={{ border: BORDER, ...stateSx[state], borderRadius: "3px", boxSizing: "border-box", height: 12, width: 12 }} />
            {sentence(STATE_LABEL[state])}
          </Box>
        ))}
        {showFlagLegend ? (
          <Box component="li" sx={{ alignItems: "center", display: "inline-flex", gap: 0.5 }}>
            <Box component="span" aria-hidden sx={{ bgcolor: tk.color.warning, borderRadius: "50%", height: 12, width: 12 }} />
            Đánh dấu
          </Box>
        ) : null}
      </Box>
    </Box>
  );
}

const flagDotSx = {
  bgcolor: tk.color.warning,
  border: `2px solid ${tk.color.surface}`,
  borderRadius: "50%",
  boxSizing: "border-box",
  content: '""',
  height: 10,
  position: "absolute",
  right: -4,
  top: -4,
  width: 10,
} as const;
