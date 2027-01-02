import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { AssignStepCard } from "@/features/lms/components/assign-homework-desktop-view/assign-step-card";
import { AssignmentCheckbox } from "@/features/lms/components/assign-homework-parts";
import { ReassignNotice } from "@/features/lms/components/assignment-kind-field";
import { AssignQuizThemeSlot } from "@/features/lms/components/assign-quiz-theme-slot";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Part 1: the packages of one subject and level, grouped by topic. */
export function ResourceStep({ model: m }: { model: AssignHomeworkController }) {
  return (
    <AssignStepCard aside={<Typography color="text.secondary" variant="body2">{m.selectedResourceLabel}</Typography>} number={1} title="Chọn bài tập">
      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "180px 200px minmax(0, 1fr)" }}>
        <ErgSelect onChange={(event) => m.handleSubjectChange(event.target.value)} options={m.availableSubjects.map((item) => ({ label: item.label, value: item.id }))} size="small" slotProps={{ htmlInput: { "aria-label": "Môn học" } }} value={m.selectedSubject?.id ?? ""} />
        <ErgSelect
          onChange={(event) => { m.setSelectedLevelId(event.target.value); m.setResourceSearch(""); }}
          options={m.selectedSubject?.levels.map((level) => ({ label: level.label, value: level.id })) ?? []}
          size="small"
          slotProps={{ htmlInput: { "aria-label": "Cấp độ" } }}
          value={m.selectedLevel?.id ?? ""}
        />
        <ErgSearchField onChange={(event) => m.setResourceSearch(event.target.value)} placeholder="Tìm bài trong cấp độ đang chọn..." value={m.resourceSearch} />
      </Box>
      {m.levelMismatch ? <Alert severity="warning" sx={{ py: 0 }}>Cấp độ này khác cấp độ lớp {m.assignmentClass?.className} đang học.</Alert> : null}
      <Box sx={{ border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, maxHeight: 420, overflowY: "auto" }}>
        {m.filteredResourceTopics.map((topic) => (
          <Box component="section" key={topic.id} sx={{ "& + &": { borderTop: `1px solid ${t.color.border}` } }}>
            <Box sx={{ alignItems: "baseline", bgcolor: t.color.surfaceSubtle, display: "flex", gap: 1, justifyContent: "space-between", px: 2, py: 1 }}>
              <Typography component="h3" variant="subtitle2">{topic.label}</Typography>
              <Typography color="text.secondary" component="span" variant="caption">{topic.items.length} bài</Typography>
            </Box>
            {topic.items.map((item) => {
              const checked = m.selectedResourceIds.has(item.id);
              return (
                <ButtonBase
                  key={item.id}
                  onClick={() => m.toggleResourceSelection(item.id)}
                  sx={{ alignItems: "center", bgcolor: checked ? t.color.primarySofter : "background.paper", borderTop: `1px solid ${t.color.divider}`, display: "grid", gap: 1.5, gridTemplateColumns: "24px minmax(0, 1fr) auto", px: 2, py: 1.25, textAlign: "left", width: "100%", "&:hover": checked ? undefined : { bgcolor: "action.hover" } }}
                >
                  <AssignmentCheckbox checked={checked} label={`Chọn ${item.title}`} onChange={() => m.toggleResourceSelection(item.id)} />
                  <Box component="span" sx={{ minWidth: 0 }}>
                    <Typography component="span" sx={{ display: "block" }} variant="subtitle2">{item.title}</Typography>
                    <Typography color="text.secondary" component="span" sx={{ display: "block" }} variant="caption">{`${item.activityLabel} · ${item.questionCount} câu · ${item.durationLabel}`}</Typography>
                  </Box>
                  <ErgStatusChip dot={false} label={item.kind === "test" ? "Kiểm tra" : "Luyện tập"} tone={item.kind === "test" ? "error" : "info"} />
                </ButtonBase>
              );
            })}
          </Box>
        ))}
        {m.filteredResourceTopics.length === 0 ? <Typography color="text.secondary" sx={{ p: 3, textAlign: "center" }} variant="body2">Không tìm thấy bài phù hợp trong cấp độ đang chọn.</Typography> : null}
      </Box>
      <ReassignNotice classLabel={m.assignmentClass?.className ?? ""} preview={m.reassignPreview} />
      <Box sx={{ "&:empty": { display: "none" } }}><AssignQuizThemeSlot selectedQuizIds={m.selectedResourceIds} /></Box>
    </AssignStepCard>
  );
}
