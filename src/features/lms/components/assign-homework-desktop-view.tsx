import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { AssignStepCard } from "@/features/lms/components/assign-homework-desktop-view/assign-step-card";
import { ResourceStep } from "@/features/lms/components/assign-homework-desktop-view/resource-step";
import { ReviewCard } from "@/features/lms/components/assign-homework-desktop-view/review-card";
import { ScheduleStep } from "@/features/lms/components/assign-homework-desktop-view/schedule-step";
import { TargetStep } from "@/features/lms/components/assign-homework-desktop-view/target-step";
import { countAssignRecipients } from "@/features/lms/components/assign-homework-mobile/count-assign-recipients";
import { AssignmentKindCards } from "@/features/lms/components/assignment-kind-field";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";

/** «Giao bài» on a computer: four numbered parts on one page, and a card that sums them up and sends. */
export function AssignHomeworkDesktopView({ model }: { model: AssignHomeworkController }) {
  const recipientCount = countAssignRecipients(model);
  return (
    <TeacherPageFrame
      actions={<ErgButton disabled={model.isSubmitting} onClick={model.onBack} variant="outlined">Hủy</ErgButton>}
      description="Chọn bài, chọn người nhận, đặt hạn rồi giao"
      title="Giao bài"
    >
      {model.validationError ? <Alert onClose={() => model.setValidationError("")} severity="error">{model.validationError}</Alert> : null}
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 320px" } }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <ResourceStep model={model} />
          <AssignStepCard number={2} title="Loại bài"><AssignmentKindCards kind={model.kind} onChange={model.setKind} /></AssignStepCard>
          <TargetStep model={model} recipientCount={recipientCount} />
          <ScheduleStep model={model} />
        </Box>
        <ReviewCard model={model} recipientCount={recipientCount} />
      </Box>
    </TeacherPageFrame>
  );
}
