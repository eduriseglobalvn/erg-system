import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { AssignStepCard } from "@/features/lms/components/assign-homework-desktop-view/assign-step-card";
import { ClassTargetCard } from "@/features/lms/components/assign-homework-desktop-view/class-target-card";
import { GradeTargetCard } from "@/features/lms/components/assign-homework-desktop-view/grade-target-card";
import { GroupTargetCard } from "@/features/lms/components/assign-homework-desktop-view/group-target-card";
import { ASSIGN_TARGETS } from "@/features/lms/components/assign-homework-recipient";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";

/** Part 3: a class with a student pick, whole classes of a grade, or study groups. */
export function TargetStep({ model, recipientCount }: { model: AssignHomeworkController; recipientCount: number }) {
  return (
    <AssignStepCard aside={<Typography color="text.secondary" variant="body2">{recipientCount} học sinh</Typography>} number={3} title="Người nhận">
      <Tabs aria-label="Đối tượng giao bài" onChange={(_, value: AssignHomeworkController["targetType"]) => model.setTargetType(value)} sx={{ ...ergSegmentedTabsSx, alignSelf: "flex-start" }} value={model.targetType}>
        {ASSIGN_TARGETS.map((target) => <Tab key={target.value} label={target.label} value={target.value} />)}
      </Tabs>
      {model.targetType === "class" ? <ClassTargetCard model={model} /> : model.targetType === "group" ? <GroupTargetCard model={model} /> : <GradeTargetCard model={model} />}
    </AssignStepCard>
  );
}
