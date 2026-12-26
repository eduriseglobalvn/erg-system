/* The progress rail's meaning, whatever a theme draws inside: "đã làm mấy trên mấy". */
import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";

export function QuizRailFrame({ answered, total, sx, children }: { answered: number; total: number; sx?: SxProps<Theme>; children: ReactNode }) {
  return (
    <Box aria-label="Số câu đã làm" aria-valuemax={total} aria-valuemin={0} aria-valuenow={answered} aria-valuetext={`Đã làm ${answered} trên ${total} câu`} role="progressbar" sx={sx}>
      {children}
    </Box>
  );
}
