import AddRoundedIcon from "@mui/icons-material/AddRounded";
import GroupAddRoundedIcon from "@mui/icons-material/GroupAddRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import { useCallback, useMemo, useState } from "react";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ApiClientError } from "@/lib/api-client";
import { useCurriculumCatalogQuery } from "@/features/lcms/school-management/api/curriculum-catalog";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import type { SchoolClassSubjectAllocation } from "@/features/lcms/school-management/api/school-class-subjects-api";
import { assignSubjectToClasses, removeSubjectFromClasses } from "@/features/lcms/school-management/api/school-class-subjects-allocation";
import {
  useSaveSchoolClassSubjectsMutation,
  useSchoolClassSubjectsQuery,
} from "@/features/lcms/school-management/api/school-class-subjects-query";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolEnrollmentDialog } from "@/features/lcms/school-management/components/setup/school-enrollment-dialog";
import { panelTableSx, SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { SchoolSubjectAssignDialog } from "@/features/lcms/school-management/components/setup/school-subject-assign-dialog";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const CONFLICT_MESSAGE = "Phân môn vừa được người khác thay đổi. Tải lại rồi thử lại.";
const saveErrorMessage = (error: unknown) =>
  error instanceof ApiClientError && error.status === 409
    ? CONFLICT_MESSAGE
    : error instanceof Error && error.message ? error.message : "Không lưu được phân bổ môn học theo lớp.";

// Stable fallback so memo deps do not change every render.
const NONE: never[] = [];

/** subject id -> ids of the classes that study it. */
type SubjectClassAllocation = Record<string, string[]>;

function toSubjectMap(allocations: SchoolClassSubjectAllocation[]): SubjectClassAllocation {
  const bySubject: SubjectClassAllocation = {};
  allocations.forEach(({ classId, subjectIds }) =>
    subjectIds.forEach((subjectId) => (bySubject[subjectId] ??= []).push(classId)));
  return bySubject;
}

export function SchoolCurriculumStep() {
  const { canTransfer, canUpdate } = useSchoolActions();
  const { enrollStudentsInClass, selectedSchool } = useSchoolManagementContext();
  const [assignOpen, setAssignOpen] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [initialClassId, setInitialClassId] = useState<string | undefined>();
  const [viewMode, setViewMode] = useState<"by-subject" | "by-class">("by-subject");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [removal, setRemoval] = useState<{ subjectId: string; subjectName: string; classIds: string[]; className?: string } | null>(null);

  const allocationScope = { schoolId: selectedSchool?.id, academicYear: selectedSchool?.academicYear || "current" };
  const allocationQuery = useSchoolClassSubjectsQuery(allocationScope);
  const saveAllocations = useSaveSchoolClassSubjectsMutation(allocationScope);
  const savedSet = allocationQuery.data;
  const allocations = useMemo<SubjectClassAllocation>(() => toSubjectMap(savedSet?.allocations ?? []), [savedSet]);

  const catalogQuery = useCurriculumCatalogQuery();
  const levelNameById = useMemo(
    () => new Map((catalogQuery.data ?? []).flatMap((subject) => subject.levels.map((level) => [level.id, level.name] as const))),
    [catalogQuery.data],
  );
  const levelIdsByClass = useMemo(
    () => new Map((savedSet?.allocations ?? []).map((item) => [item.classId, item.levelIds ?? {}] as const)),
    [savedSet],
  );
  /** Level name a class studies a subject at; each class has its own, so it is never one value per subject. */
  const levelNameFor = useCallback(
    (classId: string, subjectId: string) => levelNameById.get(levelIdsByClass.get(classId)?.[subjectId] ?? ""),
    [levelIdsByClass, levelNameById],
  );

  const schoolClasses = selectedSchool?.classes ?? NONE;
  const sortedClasses = useMemo(() => [...schoolClasses].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true })), [schoolClasses]);
  const schoolSubjects = selectedSchool?.subjects ?? NONE;

  // Derive class-to-subjects map. Hooks stay above the `!selectedSchool` guard so they run on every render.
  const allClassIds = useMemo(() => schoolClasses.map((c) => c.id), [schoolClasses]);
  const classIdsFor = useCallback(
    (subjectId: string) => allocations[subjectId] ?? [],
    [allocations],
  );
  const classSubjectsMap = useMemo(() => {
    const map = new Map<string, Array<{ id: string; name: string; levelName?: string }>>();
    schoolClasses.forEach((cls) => map.set(cls.id, []));

    schoolSubjects.forEach((subj) => {
      const assignedClassIds = classIdsFor(subj.id);
      assignedClassIds.forEach((clsId) => {
        const list = map.get(clsId) || [];
        list.push({ id: subj.id, name: subj.name, levelName: levelNameFor(clsId, subj.id) });
        map.set(clsId, list);
      });
    });
    return map;
  }, [classIdsFor, levelNameFor, schoolClasses, schoolSubjects]);

  const classPage = usePage(sortedClasses, 20);

  if (!selectedSchool) return null;
  const meta = schoolTypeMeta[selectedSchool.schoolType];

  async function handleSaveSubject(payload: { selectedClassIds: string[]; subjectCatalogId: string; levelCatalogId: string }) {
    setSaveError(null);
    const allocations = assignSubjectToClasses(savedSet?.allocations ?? [], {
      classIds: allClassIds,
      selectedClassIds: payload.selectedClassIds,
      subjectId: payload.subjectCatalogId,
      levelId: payload.levelCatalogId || undefined,
    });
    try {
      await saveAllocations.mutateAsync({ allocations, expectedVersion: savedSet?.version ?? 0 });
    } catch (error) {
      const message = saveErrorMessage(error);
      setSaveError(message);
      // The assign dialog prints the thrown message: give it the Vietnamese one, not the server's English.
      throw new Error(message, { cause: error });
    }
  }

  async function confirmRemoval() {
    if (!removal) return;
    setSaveError(null);
    try {
      await saveAllocations.mutateAsync({
        allocations: removeSubjectFromClasses(savedSet?.allocations ?? [], removal),
        expectedVersion: savedSet?.version ?? 0,
      });
    } catch (error) {
      setSaveError(saveErrorMessage(error));
    } finally {
      setRemoval(null);
    }
  }

  const removeDisabled = !allocationQuery.isSuccess || saveAllocations.isPending;
  const removeIcon = (label: string) => <CancelRoundedIcon aria-hidden={false} aria-label={label} role="img" />;

  const openAssign = (classId?: string) => {
    setInitialClassId(classId);
    setAssignOpen(true);
  };
  const subjectLabel = meta.subjectLabel.toLowerCase();

  return (
    <>
      <SchoolPanel
        action={
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            <Segments label="Cách xem" onChange={setViewMode} options={[["by-subject", "Theo môn học"], ["by-class", "Theo lớp học"]]} value={viewMode} />
            {canTransfer ? <Button disabled={!selectedSchool.studentCount || !selectedSchool.classes.length} onClick={() => setEnrollOpen(true)} startIcon={<GroupAddRoundedIcon />} variant="outlined">Ghi danh vào lớp</Button> : null}
            {canUpdate ? <Button disabled={!allocationQuery.isSuccess} onClick={() => openAssign()} startIcon={<AddRoundedIcon />} variant="outlined">Thêm {subjectLabel} & level</Button> : null}
          </Box>
        }
        title={selectedSchool.subjects.length ? `${selectedSchool.subjects.length} ${subjectLabel}` : `Chưa đăng ký ${subjectLabel}`}
      >
        {allocationQuery.isError ? (
          <Alert action={<Button color="inherit" onClick={() => void allocationQuery.refetch()} size="small" variant="text">Tải lại</Button>} severity="error">
            Không tải được phân bổ môn học theo lớp. Chưa thể thêm môn mới cho đến khi tải lại thành công.
          </Alert>
        ) : null}
        {saveError ? <Alert onClose={() => setSaveError(null)} severity="error">{saveError}</Alert> : null}
        {allocationQuery.isPending ? <Skeleton aria-label="Đang tải phân bổ môn học" height={160} role="status" variant="rounded" /> : viewMode === "by-subject" ? (
          selectedSchool.subjects.length ? (
            <TableContainer>
              <Table aria-label={meta.subjectLabel} sx={{ ...panelTableSx, minWidth: 640 }}>
                <TableHead><TableRow><TableCell>{meta.subjectLabel}</TableCell><TableCell>Lớp đang học</TableCell><TableCell align="right">Học sinh</TableCell><TableCell aria-label="Thao tác" /></TableRow></TableHead>
                <TableBody>
                  {selectedSchool.subjects.map((subject) => {
                    const assigned = selectedSchool.classes.filter((c) => classIdsFor(subject.id).includes(c.id));
                    const levelNames = new Set(assigned.map((c) => levelNameFor(c.id, subject.id)));
                    const sharedLevel = levelNames.size === 1 ? [...levelNames][0] : undefined;
                    return (
                      <TableRow key={subject.id} sx={{ verticalAlign: "top" }}>
                        <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{sharedLevel ? `${subject.name} · ${sharedLevel}` : subject.name}</TableCell>
                        <TableCell>
                          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                            {assigned.length ? assigned.map((cls) => (
                              <Chip
                                deleteIcon={removeIcon(`Gỡ ${subject.name} khỏi lớp ${cls.name}`)}
                                disabled={canUpdate && removeDisabled}
                                key={cls.id}
                                label={levelNames.size > 1 && levelNameFor(cls.id, subject.id) ? `${cls.name} · ${levelNameFor(cls.id, subject.id)}` : cls.name}
                                onDelete={canUpdate ? () => setRemoval({ subjectId: subject.id, subjectName: subject.name, classIds: [cls.id], className: cls.name }) : undefined}
                                size="small"
                                variant="outlined"
                              />
                            )) : <Box component="span" sx={{ color: t.statusTint.warning.color }}>Chưa phân lớp nào</Box>}
                          </Box>
                        </TableCell>
                        <TableCell align="right">{assigned.reduce((sum, c) => sum + (c.studentCount || 0), 0) || subject.studentCount}</TableCell>
                        <TableCell align="right" sx={{ py: "6px !important", whiteSpace: "nowrap" }}>
                          {canUpdate ? <>
                            <Button onClick={() => openAssign()} size="small" variant="text">Phân lớp</Button>
                            <Button color="error" disabled={removeDisabled || !assigned.length} onClick={() => setRemoval({ subjectId: subject.id, subjectName: subject.name, classIds: assigned.map((c) => c.id) })} size="small" variant="text">Gỡ khỏi trường</Button>
                          </> : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          ) : null
        ) : (
          <>
            <TableContainer>
              <Table aria-label={meta.classLabel} sx={{ ...panelTableSx, minWidth: 560 }}>
                <TableHead><TableRow><TableCell>{meta.classLabel}</TableCell><TableCell>{meta.subjectLabel}</TableCell><TableCell align="right">Học sinh</TableCell><TableCell aria-label="Thao tác" /></TableRow></TableHead>
                <TableBody>
                  {classPage.items.map((cls) => {
                    const subjects = classSubjectsMap.get(cls.id) ?? [];
                    return (
                      <TableRow key={cls.id}>
                        <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{cls.name}</TableCell>
                        <TableCell>
                          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                            {subjects.length ? subjects.map((s) => (
                              <Chip
                                deleteIcon={removeIcon(`Gỡ ${s.name} khỏi lớp ${cls.name}`)}
                                disabled={canUpdate && removeDisabled}
                                key={s.id}
                                label={s.levelName ? `${s.name} · ${s.levelName}` : s.name}
                                onDelete={canUpdate ? () => setRemoval({ subjectId: s.id, subjectName: s.name, classIds: [cls.id], className: cls.name }) : undefined}
                                size="small"
                                variant="outlined"
                              />
                            )) : <Box component="span" sx={{ color: t.statusTint.warning.color }}>Chưa gán môn</Box>}
                          </Box>
                        </TableCell>
                        <TableCell align="right">{cls.studentCount || 0}</TableCell>
                        <TableCell align="right" sx={{ py: "6px !important" }}>{canUpdate ? <Button disabled={!allocationQuery.isSuccess} onClick={() => openAssign(cls.id)} size="small" variant="text">Gán môn & level</Button> : null}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <SchoolPager page={classPage} />
          </>
        )}
      </SchoolPanel>

      {assignOpen ? (
        <SchoolSubjectAssignDialog
          initialClassId={initialClassId}
          onClose={() => setAssignOpen(false)}
          onSave={handleSaveSubject}
          school={selectedSchool}
        />
      ) : null}

      <ErgConfirmDialog
        confirmLabel="Gỡ môn"
        description={
          removal?.className
            ? `Gỡ môn ${removal.subjectName} khỏi lớp ${removal.className}? Nếu môn còn lịch dạy, sổ đầu bài hoặc công tiết trong vòng 1 tháng thì chưa gỡ được.`
            : `Gỡ môn ${removal?.subjectName} khỏi trường ${selectedSchool.name}? Môn sẽ bị gỡ khỏi ${removal?.classIds.length} lớp. Nếu môn còn lịch dạy, sổ đầu bài hoặc công tiết trong vòng 1 tháng thì chưa gỡ được.`
        }
        destructive
        loading={saveAllocations.isPending}
        onCancel={() => setRemoval(null)}
        onConfirm={() => void confirmRemoval()}
        open={removal !== null}
        title="Gỡ môn học"
      />

      {enrollOpen ? (
        <SchoolEnrollmentDialog
          onClose={() => setEnrollOpen(false)}
          onEnroll={enrollStudentsInClass}
          school={selectedSchool}
        />
      ) : null}
    </>
  );
}
