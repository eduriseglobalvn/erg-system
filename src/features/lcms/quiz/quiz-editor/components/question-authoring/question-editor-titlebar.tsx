import { useState, type ReactNode } from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import type { QuestionType } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { readinessLabel, type QuestionReadiness } from "./question-readiness";
import { QuestionTypeMenu } from "./question-type-menu";
import { QuestionViewToggle, type QuestionView } from "./question-view-toggle";

type Props = {
  position: string;
  type: QuestionType | null;
  readiness: QuestionReadiness;
  syncChip: ReactNode;
  view: QuestionView;
  onViewChange: (view: QuestionView) => void;
  onBack: () => void;
  onChangeType: (type: QuestionType) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

export function QuestionEditorTitlebar({ position, type, readiness, syncChip, view, onViewChange, onBack, onChangeType, onDuplicate, onDelete }: Props) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const run = (action: () => void) => () => {
    setMenuAnchor(null);
    action();
  };

  return (
    <Box sx={{ alignItems: "center", bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1.5, px: 2, py: 1 }}>
      <Button aria-label="Quay lại danh sách câu hỏi" onClick={onBack} startIcon={<ChevronLeftIcon />} sx={{ color: "text.secondary" }} variant="text">
        Danh sách câu hỏi
      </Button>
      <Divider flexItem orientation="vertical" sx={{ my: 0.5 }} />
      {/* Fixed width: "Câu 9 / 30" → "Câu 10 / 30" must not shift the type button and its popover. */}
      <Typography component="h2" sx={{ fontVariantNumeric: "tabular-nums", minWidth: "12ch" }} variant="subtitle2">{position}</Typography>
      {type ? <QuestionTypeMenu onChange={onChangeType} value={type} /> : null}
      {readiness.ready ? (
        <ErgStatusChip label={readinessLabel(readiness)} tone="success" />
      ) : (
        <ErgStatusChip icon={<WarningAmberIcon sx={{ color: "inherit !important", fontSize: tokens.size.iconSm }} />} label={readinessLabel(readiness)} tone="warning" />
      )}
      {/* Takes the free space and never wraps the bar: "Đang lưu…" ↔ "Đã lưu lên máy chủ · 14:32" pushed the editor down ~30px on every save. */}
      <Box sx={{ display: "flex", flexBasis: 0, flexGrow: 1, minWidth: 0, overflow: "hidden", "& > *, & .MuiChip-root": { minWidth: 0, flexShrink: 1 } }}>{syncChip}</Box>
      {/* The view toggle and its menu wrap together, so a narrow bar never strands the menu on its own line. */}
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, ml: "auto" }}>
        <QuestionViewToggle onChange={onViewChange} value={view} />
        <IconButton aria-label="Thêm thao tác" aria-haspopup="menu" onClick={(event) => setMenuAnchor(event.currentTarget)} size="small">
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      </Box>
      <Menu
        anchorEl={menuAnchor}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        onClose={() => setMenuAnchor(null)}
        open={Boolean(menuAnchor)}
        slotProps={{ list: { "aria-label": "Thao tác câu hỏi" }, paper: { sx: { minWidth: 240 } } }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
      >
        <MenuItem onClick={run(onDuplicate)}>Nhân bản</MenuItem>
        <Divider />
        <MenuItem onClick={run(onDelete)} sx={{ color: "error.main" }}>Xoá câu hỏi</MenuItem>
      </Menu>
    </Box>
  );
}
