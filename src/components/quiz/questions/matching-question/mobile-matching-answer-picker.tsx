import Box from "@mui/material/Box";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";

import type { DisplayMatchingPair } from "@/components/quiz/questions/matching-question/matching-helpers";
import { MatchingInlineMedia } from "@/components/quiz/questions/matching-question/matching-media";

export function MobileMatchingAnswerPicker({
  activePromptId,
  assignments,
  optionMap,
  options,
  onClose,
  onSelect,
}: {
  activePromptId: string;
  assignments: Record<string, string>;
  optionMap: Map<string, DisplayMatchingPair>;
  options: DisplayMatchingPair[];
  onClose: () => void;
  onSelect: (rowId: string, optionId: string) => void;
}) {
  const selectedId = assignments[activePromptId];
  const activePrompt = optionMap.get(activePromptId);
  const assignedRowByOptionId = Object.fromEntries(
    Object.entries(assignments).map(([rowId, optionId]) => [optionId, rowId]),
  ) as Record<string, string>;

  return (
    <Box sx={{ bgcolor: "rgba(2,6,23,0.55)", inset: 0, px: 2, py: 6, position: "fixed", zIndex: 280 }}>
      <Box sx={{ bgcolor: "common.white", borderRadius: 2, boxShadow: 1, display: "flex", flexDirection: "column", maxHeight: "78vh", maxWidth: 448, mt: 5, mx: "auto", overflow: "hidden", width: "100%" }}>
        <Box sx={{ borderBottom: "1px solid rgba(148,163,184,0.22)", px: 2, py: 1.5, position: "relative", textAlign: "center" }}>
          <Box sx={{ color: "text.primary", fontWeight: "fontWeightMedium", typography: "body2" }}>Chọn đáp án</Box>
          <Box
            component="button"
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            sx={{
              alignItems: "center",
              bgcolor: "transparent",
              border: 0,
              borderRadius: 1,
              color: "var(--erg-blue)",
              cursor: "pointer",
              display: "grid",
              height: 28,
              p: 0,
              placeItems: "center",
              position: "absolute",
              right: 12,
              top: "50%",
              transform: "translateY(-50%)",
              width: 28,
            }}
          >
            <CloseIcon fontSize="small" />
          </Box>
        </Box>
        {activePrompt ? (
          <Box sx={{ borderBottom: "1px solid rgba(148,163,184,0.16)", color: "text.secondary", fontWeight: "fontWeightMedium", px: 2, py: 1.5, typography: "caption" }}>
            {activePrompt.leftText}
          </Box>
        ) : null}
        <Box sx={{ overflow: "auto" }}>
          {options.map((option) => {
            const isSelectedInCurrentRow = selectedId === option.id;
            const assignedRowId = assignedRowByOptionId[option.id];
            const isAssignedAnywhere = Boolean(assignedRowId);

            return (
              <Box
                key={option.id}
                component="button"
                type="button"
                onClick={() => onSelect(activePromptId, option.id)}
                sx={{
                  alignItems: "center",
                  bgcolor: isSelectedInCurrentRow ? "rgba(236,253,245,0.6)" : "transparent",
                  border: 0,
                  borderBottom: "1px solid rgba(148,163,184,0.16)",
                  color: "text.primary",
                  cursor: "pointer",
                  display: "flex",
                  gap: 1.5,
                  minHeight: 72,
                  px: 2,
                  textAlign: "left",
                  typography: "body2",
                  width: "100%",
                }}
              >
                {option.rightImage ? (
                  <Box component="span" sx={{ bgcolor: "common.white", border: "1px solid", borderColor: "divider", borderRadius: 1, display: "grid", flex: "none", height: 48, overflow: "hidden", placeItems: "center", width: 48 }}>
                    <Box component="img" src={option.rightImage.url} alt={option.rightImage.alt ?? option.rightText} sx={{ height: "100%", objectFit: "contain", width: "100%" }} />
                  </Box>
                ) : null}
                <MatchingInlineMedia icon={option.rightIcon} label={option.rightText} />
                <Box component="span" sx={{ flex: 1, minWidth: 0, py: 2 }}>{option.rightText}</Box>
                {isAssignedAnywhere ? (
                  <Box component="span" sx={{ alignItems: "center", bgcolor: "success.main", borderRadius: "50%", color: "common.white", display: "grid", flex: "none", height: 24, placeItems: "center", width: 24 }}>
                    <CheckIcon fontSize="small" />
                  </Box>
                ) : null}
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}
