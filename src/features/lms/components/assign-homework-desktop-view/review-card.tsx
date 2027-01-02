import type { ReactNode } from "react";
import SendIcon from "@mui/icons-material/Send";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgCard } from "@/components/erg-mui/erg-card-parts";
import { formatShortDateTimeVi } from "@/features/lms/api/lms-date-label";
import { parseAssignDateTime } from "@/features/lms/components/assign-homework-recipient";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

function targetLabel(m: AssignHomeworkController) {
  if (m.targetType === "class") return m.assignmentClass?.className ?? "";
  if (m.targetType === "grade") return m.gradeClasses.filter((c) => m.selectedGradeClassIds.has(c.id)).map((c) => c.className).join(", ");
  return m.activeAssignmentGroups.filter((g) => m.selectedAssignmentGroupIds.has(g.id)).map((g) => g.name).join(", ");
}

/** What is about to be sent, always in view beside the form, with the one button that sends it. */
export function ReviewCard({ model: m, recipientCount }: { model: AssignHomeworkController; recipientCount: number }) {
  const when = (value: string) => formatShortDateTimeVi(parseAssignDateTime(value)) || value;
  const picked = m.availableSubjects.flatMap((s) => s.levels.flatMap((l) => l.topics.flatMap((topic) => topic.items))).filter((item) => m.selectedResourceIds.has(item.id));
  const target = targetLabel(m);
  const rows: Array<[string, ReactNode]> = [
    ["Bài", picked.length ? picked.map((item) => <Box component="span" key={item.id} sx={{ display: "block" }}>{item.title}</Box>) : "Chưa chọn"],
    ["Loại", m.kind === "testing" ? `Kiểm tra, làm 1 lần${m.maxDurationMinutes ? `, ${m.maxDurationMinutes} phút` : ""}` : "Luyện tập, làm lại thoải mái"],
    ["Người nhận", target ? `${recipientCount} em · ${target}` : "Chưa chọn"],
    ["Mở lúc", when(m.startDate)],
    ["Hạn nộp", when(m.endDate)],
    ...(m.copies > 1 ? [["Số lần giao", `${m.copies} bài riêng`] as [string, ReactNode]] : []),
    ...(m.supplementary ? [["Bổ sung", "Không tính điểm trung bình chính"] as [string, ReactNode]] : []),
  ];
  return (
    <ErgCard sx={{ alignSelf: "start", position: { lg: "sticky" }, top: 16 }} title="Xem lại trước khi giao">
      <Box component="dl" sx={{ display: "grid", gap: 1.25, gridTemplateColumns: "88px minmax(0, 1fr)", m: 0 }}>
        {rows.map(([label, value]) => (
          <Box key={label} sx={{ display: "contents" }}>
            <Typography color="text.secondary" component="dt" sx={t.type.small}>{label}</Typography>
            <Typography component="dd" sx={{ ...t.type.small, fontWeight: "fontWeightMedium", m: 0, overflowWrap: "anywhere" }}>{value}</Typography>
          </Box>
        ))}
      </Box>
      {m.formError ? <Typography color="text.secondary" component="p" id="assign-review-reason" sx={{ mt: 2 }} variant="caption">{m.formError}</Typography> : null}
      <ErgButton aria-describedby={m.formError ? "assign-review-reason" : undefined} disabled={Boolean(m.formError)} fullWidth loading={m.isSubmitting} onClick={() => void m.handleFinish()} startIcon={<SendIcon />} sx={{ mt: m.formError ? 1 : 2 }} variant="contained">
        Giao bài
      </ErgButton>
    </ErgCard>
  );
}
