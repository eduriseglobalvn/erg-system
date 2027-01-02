import type { ReactNode } from "react";
import FitnessCenterRoundedIcon from "@mui/icons-material/FitnessCenterRounded";
import QuizRoundedIcon from "@mui/icons-material/QuizRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import type { AssignmentKind } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const KIND = {
  PRACTICE: { Icon: FitnessCenterRoundedIcon, label: "Luyện tập", note: "Làm lại bao nhiêu lần cũng được, tính điểm cao nhất", tint: t.statusTint.success },
  TEST: { Icon: QuizRoundedIcon, label: "Kiểm tra", note: "Chỉ làm 1 lần", tint: t.statusTint.warning },
} as const;

/** One kind of work on Bài tập: its own heading and count. Kiểm tra and Luyện tập never share a list, and Kiểm tra comes first (owner, 02/01/2027). */
export function KindSection({ kind, count, mobile, children }: { kind: AssignmentKind; count: number; mobile: boolean; children: ReactNode }) {
  const { Icon, label, note, tint } = KIND[kind];
  const id = `student-work-${kind.toLowerCase()}`;
  return (
    <Box aria-labelledby={id} component="section" data-design={`kind-${kind.toLowerCase()}`} sx={{ display: "grid", gap: mobile ? 1.25 : 1.5, gridTemplateColumns: "minmax(0, 1fr)", "& + &": { mt: mobile ? 2 : 1.5 } }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
        <Box aria-hidden sx={{ alignItems: "center", bgcolor: tint.bg, borderRadius: `${t.radius.control}px`, color: tint.color, display: "flex", flexShrink: 0, height: 36, justifyContent: "center", width: 36 }}><Icon sx={{ fontSize: t.size.iconMd }} /></Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" id={id} variant="h6">{label}<Typography color="textSecondary" component="span" variant="body2">{` · ${count} bài`}</Typography></Typography>
          <Typography color="textSecondary" component="p" variant="caption">{note}</Typography>
        </Box>
      </Box>
      {children}
    </Box>
  );
}
