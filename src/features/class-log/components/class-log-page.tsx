import { useState } from "react";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";

import { classLogText } from "../domain/class-log-copy";
import { useClassLogView, type ClassLogTab } from "../hooks/use-class-log-view";
import { ClassBookPanel, type ClassOption } from "./class-book-panel";
import { ChangesPanel } from "./class-log-changes-panel";
import { CurriculumDrawer, type CurriculumTarget } from "./curriculum-drawer";
import { TeacherWeekPanel } from "./teacher-week-panel";

type Props = { schoolName: string; classOptions: ReadonlyArray<ClassOption>; defaultClassId: string };

const tabOrder: ClassLogTab[] = ["class", "teacher", "log"];

/** Sổ đầu bài: three tabs over one week selector kept in the URL. */
export function ClassLogPage({ schoolName, classOptions, defaultClassId }: Props) {
  const view = useClassLogView(defaultClassId);
  const [curriculum, setCurriculum] = useState<CurriculumTarget | null>(null);
  const setWeek = (week: string) => view.update({ week });

  const head = {
    schoolName,
    tabs: (
      <Tabs aria-label="Chế độ xem sổ" onChange={(_, tab: ClassLogTab) => view.update({ tab })} sx={ergSegmentedTabsSx} value={view.tab} variant="scrollable">
        {tabOrder.map((tab) => <Tab key={tab} label={classLogText.tabs[tab]} value={tab} />)}
      </Tabs>
    ),
  };

  return (
    <>
      {view.tab === "teacher" ? <TeacherWeekPanel {...head} onCurriculum={setCurriculum} onWeek={setWeek} weekStart={view.weekStart} /> : null}
      {view.tab === "class" ? (
        <ClassBookPanel {...head} classId={view.classId} classOptions={classOptions} onClass={(classId) => view.update({ classId })} onCurriculum={setCurriculum} onWeek={setWeek} weekStart={view.weekStart} />
      ) : null}
      {view.tab === "log" ? <ChangesPanel {...head} onWeek={setWeek} weekStart={view.weekStart} /> : null}
      <CurriculumDrawer onClose={() => setCurriculum(null)} onPick={setCurriculum} target={curriculum} />
    </>
  );
}
