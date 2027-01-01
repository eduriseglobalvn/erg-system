import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { type ComponentType, useMemo, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { formatDateVi } from "@/domain/formatters/format-date";
import { SchoolPage } from "@/features/lcms/school-management/components/school-page";
import { Segments } from "@/features/lcms/school-management/components/school-ui";
import { exportMonitor } from "@/features/lcms/school-management/monitoring/monitor-export";
import { MonitorLearningTab } from "@/features/lcms/school-management/monitoring/monitor-learning-tab";
import { dayMonth, formatCount, lastWeek, quality } from "@/features/lcms/school-management/monitoring/monitor-model";
import { MonitorOverviewTab } from "@/features/lcms/school-management/monitoring/monitor-overview-tab";
import { schoolFacts } from "@/features/lcms/school-management/monitoring/monitor-ranking-panels";
import { MonitorStudentsTab } from "@/features/lcms/school-management/monitoring/monitor-students-tab";
import { MonitorTeachingTab } from "@/features/lcms/school-management/monitoring/monitor-teaching-tab";
import { buildMonitorView, type MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import { SchoolPicker } from "@/features/lcms/school-management/monitoring/school-picker";
import { MONITOR_WEEKS, trainingMonitorQuery } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { adminPath } from "@/platform/workspaces/workspace-paths";

const TABS: ReadonlyArray<{ Panel: ComponentType<{ view: MonitorView }>; id: string; label: string }> = [
  { Panel: MonitorOverviewTab, id: "overview", label: "Tổng quan" },
  { Panel: MonitorLearningTab, id: "learning", label: "Học tập" },
  { Panel: MonitorStudentsTab, id: "students", label: "Học sinh cần quan tâm" },
  { Panel: MonitorTeachingTab, id: "teaching", label: "Giảng dạy" },
];

/** Every school by default; `?schoolId=` narrows the page to the classes of one, `?view=` opens a tab. */
export default function SchoolReportsScreen() {
  const search = useLocation({ select: (location) => location.searchStr });
  const navigate = useNavigate();
  const { canButton } = useMyAccess();
  const params = new URLSearchParams(search);
  const schoolId = params.get("schoolId") || null;
  const tab = TABS.find((item) => item.id === params.get("view")) ?? TABS[0];
  const [weekCount, setWeekCount] = useState(MONITOR_WEEKS);

  const all = useQuery(trainingMonitorQuery(null));
  const known = schoolId && all.data?.units.some((unit) => unit.id === schoolId) ? schoolId : null;
  const one = useQuery({ ...trainingMonitorQuery(known), enabled: Boolean(known) });
  const monitor = known ? one.data : all.data;

  const view = useMemo(() => {
    if (!all.data || !monitor) return null;
    const go = (path: string, next: Record<string, string>) => void navigate({ href: adminPath(`${path}?${new URLSearchParams(next)}`) });
    return buildMonitorView({
      all: all.data,
      monitor,
      openScores: (school, classId) => go("/schools/scores", { classId, schoolId: school }),
      schoolId: known,
      selectSchool: (school) => go("/schools/reports", { schoolId: school, view: tab.id }),
      weekCount,
    });
  }, [all.data, known, monitor, navigate, tab.id, weekCount]);

  function openTab(next: { schoolId?: string | null; view?: string }) {
    const to = new URLSearchParams({ view: next.view ?? tab.id });
    const school = next.schoolId === undefined ? known : next.schoolId;
    if (school) to.set("schoolId", school);
    void navigate({ href: adminPath(`/schools/reports?${to}`) });
  }

  const failed = all.isError ? all : one.isError ? one : null;
  const period = monitor?.weeks[monitor.weeks.length - 1];
  const facts = view && period
    ? `${view.school
      ? schoolFacts(view.school)
      : `${formatCount(view.allSchools.length)} trường · ${formatCount(view.allSchools.reduce((sum, unit) => sum + unit.studentCount, 0))} học sinh`} · tuần ${dayMonth(period.start)} – ${formatDateVi(period.end)}`
    : "Số liệu của các tuần đã kết thúc";

  return (
    <SchoolPage
      actions={all.data ? (
        <>
          <SchoolPicker onChange={(school) => openTab({ schoolId: school })} schools={all.data.units.map((unit) => ({ district: unit.district, id: unit.id, name: unit.name, quality: quality(lastWeek(unit)) }))} value={known} />
          <Segments label="Khoảng thời gian" onChange={setWeekCount} options={[[4, "4 tuần"], [8, "8 tuần"], [MONITOR_WEEKS, "12 tuần"]]} value={weekCount} />
          {canButton("admin.training_monitor", "export") ? <ErgButton disabled={!view} onClick={() => { if (view) void exportMonitor(view); }} startIcon={<FileDownloadRoundedIcon />} variant="outlined">Xuất báo cáo</ErgButton> : null}
        </>
      ) : undefined}
      facts={facts}
      section="/schools/reports"
      title="Giám sát đào tạo"
    >
      <Tabs aria-label="Nhóm chỉ số" onChange={(_, next: string) => openTab({ view: next })} scrollButtons={false} sx={{ borderBottom: 1, borderColor: "divider" }} value={tab.id} variant="scrollable">
        {TABS.map((item) => <Tab key={item.id} label={item.label} value={item.id} />)}
      </Tabs>
      {failed ? (
        <ErgErrorState action={<ErgButton onClick={() => void failed.refetch()} variant="outlined">Thử lại</ErgButton>} description="Vui lòng kiểm tra kết nối rồi thử lại." title="Không tải được số liệu giám sát" />
      ) : !view ? <MonitorSkeleton /> : view.allSchools.length === 0 ? (
        <ErgEmptyState description="Số liệu hiện ra khi có trường và lớp đang hoạt động." title="Chưa có trường nào" />
      ) : (
        // A new school starts with a fresh panel: no class or topic picked from the one before.
        <Box key={known ?? "all"} role="tabpanel" sx={{ display: "flex", flexDirection: "column", gap: 2 }}><tab.Panel view={view} /></Box>
      )}
    </SchoolPage>
  );
}

function MonitorSkeleton() {
  return (
    <Box aria-label="Đang tải số liệu" role="status" sx={{ display: "grid", gap: 2 }}>
      <Skeleton height={104} variant="rounded" />
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "2fr 1fr" } }}><Skeleton height={400} variant="rounded" /><Skeleton height={400} variant="rounded" /></Box>
      <Skeleton height={320} variant="rounded" />
    </Box>
  );
}
