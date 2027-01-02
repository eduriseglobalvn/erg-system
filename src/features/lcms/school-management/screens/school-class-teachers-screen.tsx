import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgSearchField, ErgTextField } from "@/components/erg-mui/erg-form";
import { foldSearchText } from "@/domain/formatters/search-text";
import { useRemindTeachers } from "@/features/class-log/reports/lesson-report-query";
import { type SchoolRowAction, SchoolRowMenu } from "@/features/lcms/school-management/components/school-list-parts";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPage } from "@/features/lcms/school-management/components/school-page";
import { SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { SchoolClassTeachersDialog } from "@/features/lcms/school-management/components/setup/school-class-teachers-dialog";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import { useSchoolClassTeachers } from "@/features/lcms/school-management/hooks/use-school-class-teachers";
import { SchoolPicker } from "@/features/lcms/school-management/monitoring/school-picker";
import { trainingMonitorQuery } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { orderTeachers, type TeacherOrder, teacherGaps, type TeacherRow, teacherRows, type TeacherSchool } from "@/features/lcms/school-management/teachers/class-teachers-model";
import { ClassTeachersPanels } from "@/features/lcms/school-management/teachers/class-teachers-panels";
import { ClassTeachersTable } from "@/features/lcms/school-management/teachers/class-teachers-table";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";

const ORDERS: ReadonlyArray<readonly [TeacherOrder, string]> = [["remind", "Cần nhắc trước"], ["score", "Điểm lớp cao"], ["name", "Tên"]];

/** Every teacher in charge of classes: how their classes do, and which classes and schools they have. */
export default function SchoolClassTeachersScreen() {
  const { schools, selectSchool, selectedSchool } = useSchoolManagementContext();
  // The teacher → schools list is tenant-wide; it is read through whichever school is selected.
  const { clear, query } = useSchoolClassTeachers(selectedSchool?.id, true);
  const { canAssignTeachers } = useSchoolActions();
  const remind = useRemindTeachers();
  const [editing, setEditing] = useState<{ teacherId?: string } | null>(null);
  const [order, setOrder] = useState<TeacherOrder>("remind");
  const [removing, setRemoving] = useState<TeacherSchool | null>(null);
  const [search, setSearch] = useState("");
  // "?schoolId=…" (trang chủ "lớp chưa phân công giáo viên") opens the list already narrowed to that school.
  const linkedSchoolId = useLocation({ select: (location) => new URLSearchParams(location.searchStr).get("schoolId") });
  const [schoolId, setSchoolId] = useState<string | null>(linkedSchoolId);
  const monitor = useQuery({ ...trainingMonitorQuery(schoolId), meta: { silent: true } });

  const all = teacherRows(query.data, monitor.data, schoolId);
  const rows = orderTeachers(all.filter((row) => foldSearchText(row.name).includes(foldSearchText(search))), order);
  const page = usePage(rows, 10, [schoolId, search, order].join("|"));
  // Inside one school the gaps are named, which needs that school's own class list.
  const one = schoolId ? schools.find((school) => school.id === schoolId && school.id === selectedSchool?.id) && selectedSchool : null;
  const gaps = query.data ? teacherGaps(query.data, schools, one ?? null) : [];
  const classCount = schoolId ? one?.classes.length ?? 0 : schools.filter(isWorkingSchool).reduce((sum, school) => sum + (school.classCount ?? 0), 0);
  const covered = classCount - gaps.reduce((sum, gap) => sum + gap.classes, 0);
  const removingName = all.find((row) => row.id === removing?.teacherUserId)?.name ?? "Giáo viên";

  function edit(school: string | undefined, teacherId?: string) {
    if (school) selectSchool(school);
    setEditing({ teacherId });
  }

  async function remove() {
    if (!removing) return;
    try {
      await clear.mutateAsync({ schoolId: removing.schoolId, teacherUserId: removing.teacherUserId });
    } catch {
      return; // the global mutation toast reports it; the confirm stays open
    }
    toast.success(`Đã gỡ ${removingName} khỏi ${removing.schoolName}`);
    setRemoving(null);
  }

  const menu = (row: TeacherRow) => {
    const suffix = (school: TeacherSchool) => (row.schools.length > 1 ? `: ${school.schoolName}` : "");
    const actions: SchoolRowAction[] = [
      ...(row.missing && remind.canRemind ? [{ label: "Nhắc ghi sổ đầu bài", onClick: () => remind.mutate([row.id], { onSuccess: () => toast.success(`Đã nhắc ${row.name}.`) }) }] : []),
      ...(canAssignTeachers ? [
        ...row.schools.map((school) => ({ label: `Sửa lớp${suffix(school)}`, onClick: () => edit(school.schoolId, row.id) })),
        { label: "Gán thêm trường", onClick: () => edit(undefined, row.id) },
        ...row.schools.map((school) => ({ danger: true, label: `Gỡ khỏi trường${suffix(school)}`, onClick: () => setRemoving(school) })),
      ] : []),
    ];
    return <SchoolRowMenu actions={actions} label={`Thao tác với ${row.name}`} />;
  };

  return (
    <SchoolPage
      actions={(
        <>
          <SchoolPicker onChange={(next) => { setSchoolId(next); if (next) selectSchool(next); }} schools={schools.filter((school) => isWorkingSchool(school) || school.id === schoolId)} value={schoolId} />
          {canAssignTeachers ? <ErgButton disabled={!selectedSchool} onClick={() => edit(undefined)} startIcon={<AddRoundedIcon />} variant="contained">Gán giáo viên</ErgButton> : null}
        </>
      )}
      facts={query.data ? `${covered} trên ${classCount} lớp đã có giáo viên · ${all.length} giáo viên` : undefined}
      section="/schools/class-teachers"
      title="Giáo viên phụ trách"
    >
      {monitor.data ? <ClassTeachersPanels gaps={gaps} key={schoolId} monitor={monitor.data} onAssign={canAssignTeachers ? edit : undefined} /> : monitor.isPending ? <Skeleton height={280} variant="rounded" /> : null}
      <SchoolPanel
        action={(
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, maxWidth: "100%" }}>
            <Segments label="Sắp xếp" onChange={setOrder} options={ORDERS} value={order} />
            <ErgSearchField onChange={(event) => setSearch(event.target.value)} placeholder="Tìm giáo viên" slotProps={{ htmlInput: { "aria-label": "Tìm giáo viên" } }} sx={{ width: { xs: "100%", sm: 220 } }} type="search" value={search} />
          </Box>
        )}
        title={query.data ? `${rows.length} giáo viên` : "Giáo viên"}
      >
        {query.isError ? <Alert action={<ErgButton color="inherit" onClick={() => void query.refetch()} size="small" variant="text">Thử lại</ErgButton>} severity="error">Không tải được danh sách giáo viên phụ trách.</Alert> : null}
        {query.isPending ? <Skeleton height={320} variant="rounded" /> : rows.length ? <ClassTeachersTable menu={menu} rows={page.items} /> : query.isError ? null : (
          <Box sx={{ color: "text.secondary", typography: "body2" }}>{all.length ? "Không có giáo viên nào khớp." : `Chưa có giáo viên nào phụ trách lớp.${canAssignTeachers ? " Bấm «Gán giáo viên» để bắt đầu." : ""}`}</Box>
        )}
        <SchoolPager page={page} />
      </SchoolPanel>
      {editing && selectedSchool ? (
        <SchoolClassTeachersDialog
          classes={selectedSchool.classes}
          initialTeacherId={editing.teacherId}
          onClose={() => setEditing(null)}
          schoolId={selectedSchool.id}
          schoolPicker={(
            <ErgTextField label="Trường" onChange={(event) => selectSchool(event.target.value)} select value={selectedSchool.id}>
              {schools.map((school) => <MenuItem key={school.id} value={school.id}>{school.name}</MenuItem>)}
            </ErgTextField>
          )}
        />
      ) : null}
      <ErgConfirmDialog
        confirmLabel="Gỡ khỏi trường"
        description={removing ? `${removingName} sẽ không còn phụ trách lớp ${removing.classNames.join(", ")} của ${removing.schoolName}.` : undefined}
        destructive
        loading={clear.isPending}
        onCancel={() => setRemoving(null)}
        onConfirm={() => void remove()}
        open={removing !== null}
        title="Gỡ giáo viên khỏi trường?"
      />
    </SchoolPage>
  );
}
