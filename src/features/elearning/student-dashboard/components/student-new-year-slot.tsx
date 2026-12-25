/* Where Tet sits on the student portal; the theme's parts and the goal card are lazy chunks. */
import { lazy, Suspense, type ComponentType } from "react";
import Box from "@mui/material/Box";

import { loadPart, usePart } from "@/components/seasonal/new-year/pack";
import { quizSize } from "@/components/seasonal/new-year/shared/quiz-size";
import type { QuizListProps } from "@/components/seasonal/new-year/types";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { softImport } from "@/domain/seasonal/new-year-season";
import { NewYearGreetingGate } from "@/features/seasonal/components/new-year-greeting-gate";
import { useActiveErgScheme } from "@/themes/student-theme-store";
import { useNewYearPhase } from "@/themes/use-new-year-phase";

import type { StudentNewYearBannerProps } from "./student-new-year-banner";
import { StudentNewYearGround } from "./student-new-year-ground";

const Banner = lazy<ComponentType<StudentNewYearBannerProps>>(() => {
  // The theme's banner is asked for beside the wrapper, not after it.
  void loadPart("student-banner");
  return softImport(() => import("./student-new-year-banner")).catch(() => ({ default: () => null }));
});
const Goal = lazy<ComponentType<{ accountId: string }>>(() => softImport(() => import("./student-new-year-goal")).catch(() => ({ default: () => null })));

function ListBand(props: Omit<QuizListProps, "time">) {
  const quiz = usePart("quiz");
  const time = useNoelTime();
  if (quiz) return <quiz.ListBand {...props} time={time} />;
  return quiz === null ? null : <Box aria-hidden sx={quizSize("list", props.phone)} />;
}

/** The band over the homework list; nothing to count, nothing shown. */
export function StudentNewYearListSlot(props: Omit<QuizListProps, "time">) {
  return useNewYearPhase() && props.total > 0 ? <ListBand {...props} /> : null;
}

export function StudentNewYearSlot(props: Omit<StudentNewYearBannerProps, "phase">) {
  const phase = useNewYearPhase();
  const evening = useNoelTime() === "evening";
  const themed = useActiveErgScheme() === "new-year";
  if (!phase) return null;
  return (
    <>
      {evening && themed ? <StudentNewYearGround /> : null}
      <Suspense fallback={<Box aria-hidden sx={{ flexShrink: 0, height: 280 }} />}>
        <Banner key={props.accountId} phase={phase} {...props} />
      </Suspense>
      {phase === "day" ? <NewYearGreetingGate accountId={props.accountId} name={props.name} role="student" /> : null}
    </>
  );
}

export function StudentNewYearGoalSlot({ accountId }: { accountId: string }) {
  if (useNewYearPhase() !== "day" || !accountId) return null;
  return (
    <Suspense fallback={null}>
      <Goal accountId={accountId} key={accountId} />
    </Suspense>
  );
}
