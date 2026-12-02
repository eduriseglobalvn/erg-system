import FormatListNumberedRounded from "@mui/icons-material/FormatListNumberedRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useId, useState, type ReactNode, type Ref } from "react";

import { playerFluid } from "@/components/quiz/player-fluid-size";
import { QuestionListPanel } from "@/components/quiz/question-list-panel";
import type { QuestionCell } from "@/components/quiz/question-navigator";
import { quizAccent, webCardSx, webSideSx } from "@/components/quiz/player-web-frame";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";

/** Below this width the list would squeeze the answers: it folds into a slim rail that opens it over the card. */
export const ASIDE_RAIL_QUERY = "(max-width:1099.98px)";

type AsideProps = {
  cells: QuestionCell[];
  children?: ReactNode;
  goToInputRef?: Ref<HTMLInputElement>;
  onSelect: (index: number) => void;
};

/** WL2 right column: "Danh sách câu hỏi" card with progress, filter, grid; `children` (Nộp bài) sits at its foot. */
export function PlayerQuestionAside({ cells, children, goToInputRef, onSelect }: AsideProps) {
  const rail = useMediaQuery(ASIDE_RAIL_QUERY, { noSsr: true });
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const answered = cells.filter((cell) => cell.answered).length;
  const total = cells.length;

  const panel = (select: (index: number) => void) => (
    <Box sx={{ ...webCardSx, display: "flex", flex: 1, flexDirection: "column", gap: 1.5, minHeight: 0, overflowY: "auto", p: playerFluid.cardPad }}>
      <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Typography component="h2" sx={{ color: tk.color.text }} variant="subtitle2">Danh sách câu hỏi</Typography>
        <Typography sx={{ color: tk.color.textMuted, fontVariantNumeric: "tabular-nums" }} variant="caption">{`${answered}/${total} đã làm`}</Typography>
      </Box>
      <Box aria-hidden sx={{ bgcolor: tk.color.divider, borderRadius: `${tk.radius.chip}px`, height: 6, flexShrink: 0, overflow: "hidden" }}>
        <Box sx={{ bgcolor: quizAccent, borderRadius: "inherit", height: "100%", width: `${total ? Math.round((answered / total) * 100) : 0}%` }} />
      </Box>
      <QuestionListPanel cells={cells} goToInputRef={goToInputRef} mode="taking" onSelect={select} surface="web" />
      {children ? <Box sx={{ mt: "auto" }}>{children}</Box> : null}
    </Box>
  );

  if (!rail) return <Box component="aside" sx={webSideSx}>{panel(onSelect)}</Box>;

  return (
    <Box component="aside" sx={{ display: "flex", flex: "none", position: "relative" }}>
      <Box sx={{ ...webCardSx, alignItems: "center", display: "flex", flexDirection: "column", gap: 0.5, p: 0.75 }}>
        <IconButton aria-controls={panelId} aria-expanded={open} aria-label="Danh sách câu hỏi" sx={{ color: quizAccent }} onClick={() => setOpen((value) => !value)}>
          <FormatListNumberedRounded />
        </IconButton>
        <Typography sx={{ color: tk.color.textMuted, fontVariantNumeric: "tabular-nums" }} variant="caption">{`${answered}/${total}`}</Typography>
      </Box>
      {open ? (
        <Box
          id={panelId}
          onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
          sx={{ borderRadius: `${tk.radius.card}px`, bottom: 0, boxShadow: tk.shadow.float, display: "flex", position: "absolute", right: "calc(100% + 8px)", top: 0, width: "min(340px, calc(100vw - 32px))", zIndex: 4 }}
        >
          {panel((index) => { setOpen(false); onSelect(index); })}
        </Box>
      ) : null}
    </Box>
  );
}
