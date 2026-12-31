import { reportUnhandledMutationError } from "@/lib/query-client";
import { configRoot } from "@/features/timekeeping/api/timekeeping-config-query";
import { isNameTaken, isStaleSchool, locationToSend, NAME_TAKEN } from "@/features/lcms/school-management/types/school-draft";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { parseClassNameAndGrade } from "@/features/lcms/school-management/utils/vietnamese-school-sheet-parser";
import { ApiClientError } from "@/lib/api-client";
import {
  activateAcademicYear,
  archiveSchool,
  restoreSchool,
  bulkEnrollSchoolStudents,
  closeAcademicYear,
  updateAcademicYear,
  createAcademicYear,
  createSchoolClass,
  createGrade,
  createSchool,
  createSchoolStudent,
  importSchoolStudents,
  importSchoolStudentsWithAccounts,
  mergeSchoolClasses,
  updateSchoolClass,
  archiveSchoolClass,
  getSchoolDirectory,
  getSchoolOperations,
  schoolManagementQueryKeys,
  syncDefaultGrades,
  updateGrade,
  updateSchool,
} from "@/features/lcms/school-management/api/school-management-api";
import { isWorkingSchool, type SchoolClass, type SchoolDraft, type SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import type { OperationalClassRecord, SchoolClassInput, SchoolStudentAccountInput, SchoolStudentInput } from "@/features/lcms/school-management/api/school-management-api";
import { lmsAssignmentReadQueryKeys } from "@/features/lms/api/lms-assignment-command-query";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

// The sidebar links carry no ?schoolId, so the school picked last is kept for this tab and account
// and "Người học" → "Bảng điểm lớp" stays on the same school.
const lastSchoolKey = () => `erg.lcms.last-school:${getCurrentAccountId("lcms")}`;
function readLastSchool() {
  try { return window.sessionStorage.getItem(lastSchoolKey()) ?? ""; } catch { return ""; }
}
function writeLastSchool(schoolId: string) {
  if (!schoolId) return;
  try { window.sessionStorage.setItem(lastSchoolKey(), schoolId); } catch { /* storage blocked: the school just is not remembered */ }
}

export function useSchoolManagement(initialSchoolId?: string | null) {
  const queryClient = useQueryClient();
  const [selectedSchoolId, setSelectedSchoolId] = useState(() => initialSchoolId || readLastSchool());
  // Set only when the selection came from storage: that id may be stale, a URL id is the caller's choice.
  const [rememberedSchoolId] = useState(initialSchoolId ? "" : selectedSchoolId);
  useEffect(() => writeLastSchool(selectedSchoolId), [selectedSchoolId]);
  const tenantId = getDefaultTenantId();
  const accountId = getCurrentAccountId("lcms");
  const directoryQuery = useQuery({
    queryKey: schoolManagementQueryKeys.directory(tenantId, accountId),
    queryFn: ({ signal }) => getSchoolDirectory("", signal),
    staleTime: QUERY_POLICIES.transactional.staleTime,
    gcTime: QUERY_POLICIES.transactional.gcTime,
  });
  const directorySchools = useMemo(() => directoryQuery.data?.items ?? [], [directoryQuery.data]);

  // Follow the URL only when it changes, so create/archive selections are not reverted to the stale param.
  const [seenSchoolId, setSeenSchoolId] = useState(initialSchoolId);
  if (initialSchoolId !== seenSchoolId) {
    setSeenSchoolId(initialSchoolId);
    if (initialSchoolId) setSelectedSchoolId(initialSchoolId);
  }

  useEffect(() => {
    if (!directorySchools.length) return;
    // A remembered school that is no longer in the directory falls back to the default like no selection at all.
    if (!selectedSchoolId || (selectedSchoolId === rememberedSchoolId && !directorySchools.some((school) => school.id === selectedSchoolId))) {
      setSelectedSchoolId((directorySchools.find(isWorkingSchool) ?? directorySchools[0]).id);
    }
  }, [directorySchools, rememberedSchoolId, selectedSchoolId]);

  const operationsQuery = useQuery({
    queryKey: schoolManagementQueryKeys.operations(tenantId, accountId, selectedSchoolId),
    queryFn: ({ signal }) => getSchoolOperations(selectedSchoolId, signal),
    enabled: Boolean(selectedSchoolId),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
  });

  // The selected school shows its loaded detail, but keeps the directory's class counts: only the directory knows how many
  // classes of the current year have a timetable, and its two numbers belong together ("9/9").
  const schools = useMemo(() => directorySchools.map((school) => (
    school.id === selectedSchoolId && operationsQuery.data
      ? { ...operationsQuery.data, classCount: school.classCount, scheduledClassCount: school.scheduledClassCount }
      : school
  )), [directorySchools, operationsQuery.data, selectedSchoolId]);
  const selectedSchool = operationsQuery.data
    ?? schools.find((school) => school.id === selectedSchoolId)
    ?? null;

  const refreshSchoolData = useCallback(async (schoolId?: string) => {
    await queryClient.invalidateQueries({ queryKey: schoolManagementQueryKeys.directory(tenantId, accountId) });
    // Classes and rosters edited here are what the teacher class pages read; drop them so this user sees the change at once.
    void queryClient.invalidateQueries({ queryKey: lmsAssignmentReadQueryKeys.classWorkspaceRoot });
    // The school's location is a punch site: the settings screen reads it again.
    void queryClient.invalidateQueries({ queryKey: configRoot });
    if (schoolId) {
      await queryClient.invalidateQueries({
        queryKey: schoolManagementQueryKeys.operations(tenantId, accountId, schoolId),
      });
      void queryClient.invalidateQueries({ queryKey: schoolManagementQueryKeys.students(tenantId, accountId, schoolId) });
    }
  }, [accountId, queryClient, tenantId]);

  const saveMutation = useMutation({
    // The information step says itself that the school changed elsewhere; every other failure still toasts.
    onError: (error, { conflictShownHere }) => { if (!(conflictShownHere && (isStaleSchool(error) || isNameTaken(error)))) reportUnhandledMutationError(error, {}); },
    mutationFn: async ({ draft, schoolId, version }: { draft: SchoolDraft; schoolId?: string; version?: number; conflictShownHere?: boolean }) => {
      try {
        const location = locationToSend(draft, schools.find((school) => school.id === schoolId));
        return await (schoolId ? updateSchool(schoolId, version, draft, location) : createSchool(draft, location));
      } catch (error) {
        // Backend gửi câu tiếng Anh khi trùng tên; đổi sang tiếng Việt cho người dùng.
        if (error instanceof ApiClientError && error.status === 409 && /name already exists/i.test(error.message)) {
          throw new ApiClientError("Tên trường đã tồn tại. Vui lòng nhập tên khác.", NAME_TAKEN, error.status, undefined, error.requestId);
        }
        throw error;
      }
    },
  });
  const archiveMutation = useMutation({ mutationFn: archiveSchool });
  const restoreMutation = useMutation({ mutationFn: restoreSchool });
  const yearCreateMutation = useMutation({ mutationFn: ({ schoolId, input }: { schoolId: string; input: Parameters<typeof createAcademicYear>[1] }) => createAcademicYear(schoolId, input) });
  const yearActivateMutation = useMutation({ mutationFn: ({ schoolId, yearId, version }: { schoolId: string; yearId: string; version: number }) => activateAcademicYear(schoolId, yearId, version) });
  const yearUpdateMutation = useMutation({ mutationFn: ({ schoolId, yearId, version, dates }: { schoolId: string; yearId: string; version: number; dates: Parameters<typeof updateAcademicYear>[3] }) => updateAcademicYear(schoolId, yearId, version, dates) });
  const yearCloseMutation = useMutation({ mutationFn: ({ schoolId, yearId, version }: { schoolId: string; yearId: string; version: number }) => closeAcademicYear(schoolId, yearId, version) });
  const gradeSyncMutation = useMutation({ mutationFn: syncDefaultGrades });
  const gradeCreateMutation = useMutation({ mutationFn: ({ schoolId, input }: { schoolId: string; input: Parameters<typeof createGrade>[1] }) => createGrade(schoolId, input) });
  const gradeUpdateMutation = useMutation({ mutationFn: ({ schoolId, gradeId, input }: { schoolId: string; gradeId: string; input: Parameters<typeof updateGrade>[2] }) => updateGrade(schoolId, gradeId, input) });
  const classCreateMutation = useMutation({ mutationFn: ({ schoolId, input }: { schoolId: string; input: SchoolClassInput }) => createSchoolClass(schoolId, input) });
  const classUpdateMutation = useMutation({ mutationFn: ({ schoolId, classId, version, input }: { schoolId: string; classId: string; version: number; input: Partial<SchoolClassInput> }) => updateSchoolClass(schoolId, classId, version, input) });
  const classArchiveMutation = useMutation({ mutationFn: ({ schoolId, classId, version }: { schoolId: string; classId: string; version: number }) => archiveSchoolClass(schoolId, classId, version) });
  const classMergeMutation = useMutation({ mutationFn: ({ schoolId, targetClassId, sourceClassIds }: { schoolId: string; targetClassId: string; sourceClassIds: string[] }) => mergeSchoolClasses(schoolId, targetClassId, sourceClassIds) });
  const studentCreateMutation = useMutation({ mutationFn: ({ schoolId, input }: { schoolId: string; input: SchoolStudentInput }) => createSchoolStudent(schoolId, input) });
  const studentImportMutation = useMutation({ mutationFn: ({ schoolId, items }: { schoolId: string; items: SchoolStudentInput[] }) => importSchoolStudents(schoolId, items) });
  const enrollmentMutation = useMutation({ mutationFn: ({ items }: { items: Array<{ studentId: string; classId: string; academicYear?: string | null }> }) => bulkEnrollSchoolStudents(items) });

  const saveSchool = useCallback(async (draft: SchoolDraft, schoolId?: string, options?: { conflictShownHere?: boolean }) => {
    const version = selectedSchool && schoolId === selectedSchool.id ? selectedSchool.version : schools.find((school) => school.id === schoolId)?.version;
    const result = await saveMutation.mutateAsync({ draft, schoolId, version, ...options });
    const resolvedId = result.id;
    setSelectedSchoolId(resolvedId);
    await refreshSchoolData(resolvedId);
    return resolvedId;
  }, [refreshSchoolData, saveMutation, schools, selectedSchool]);

  // Archive keeps the school selected: the detail screen then shows it as archived with a restore button.
  const archiveSchoolById = useCallback(async (schoolId: string) => {
    await archiveMutation.mutateAsync(schoolId);
    await refreshSchoolData(schoolId);
  }, [archiveMutation, refreshSchoolData]);

  const restoreSchoolById = useCallback(async (schoolId: string) => {
    await restoreMutation.mutateAsync(schoolId);
    await refreshSchoolData(schoolId);
  }, [refreshSchoolData, restoreMutation]);

  const createYear = useCallback(async (input: Parameters<typeof createAcademicYear>[1]) => {
    if (!selectedSchoolId) return;
    await yearCreateMutation.mutateAsync({ schoolId: selectedSchoolId, input });
    await refreshSchoolData(selectedSchoolId);
  }, [refreshSchoolData, selectedSchoolId, yearCreateMutation]);

  const updateYear = useCallback(async (yearId: string, version: number, dates: Parameters<typeof updateAcademicYear>[3]) => {
    if (!selectedSchoolId) return;
    await yearUpdateMutation.mutateAsync({ schoolId: selectedSchoolId, yearId, version, dates });
    await refreshSchoolData(selectedSchoolId);
  }, [refreshSchoolData, selectedSchoolId, yearUpdateMutation]);

  const activateYear = useCallback(async (yearId: string, version: number) => {
    if (!selectedSchoolId) return;
    await yearActivateMutation.mutateAsync({ schoolId: selectedSchoolId, yearId, version });
    await refreshSchoolData(selectedSchoolId);
  }, [refreshSchoolData, selectedSchoolId, yearActivateMutation]);

  const closeYear = useCallback(async (yearId: string, version: number) => {
    if (!selectedSchoolId) return;
    await yearCloseMutation.mutateAsync({ schoolId: selectedSchoolId, yearId, version });
    await refreshSchoolData(selectedSchoolId);
  }, [refreshSchoolData, selectedSchoolId, yearCloseMutation]);

  const syncGrades = useCallback(async () => {
    if (!selectedSchoolId) return;
    await gradeSyncMutation.mutateAsync(selectedSchoolId);
    await refreshSchoolData(selectedSchoolId);
  }, [gradeSyncMutation, refreshSchoolData, selectedSchoolId]);

  const addGradeRecord = useCallback(async (input: Parameters<typeof createGrade>[1]) => {
    if (!selectedSchoolId) return;
    await gradeCreateMutation.mutateAsync({ schoolId: selectedSchoolId, input });
    await refreshSchoolData(selectedSchoolId);
  }, [gradeCreateMutation, refreshSchoolData, selectedSchoolId]);

  const editGradeRecord = useCallback(async (gradeId: string, input: Parameters<typeof updateGrade>[2]) => {
    if (!selectedSchoolId) return;
    await gradeUpdateMutation.mutateAsync({ schoolId: selectedSchoolId, gradeId, input });
    await refreshSchoolData(selectedSchoolId);
  }, [gradeUpdateMutation, refreshSchoolData, selectedSchoolId]);

  const addClasses = useCallback(async (rows: Array<Omit<SchoolClass, "id" | "homeroomTeacher">>) => {
    if (!selectedSchoolId) return [];
    const created: OperationalClassRecord[] = [];
    for (const row of rows) {
      const res = await classCreateMutation.mutateAsync({
        schoolId: selectedSchoolId,
        input: {
          name: row.name,
          grade: row.grade || undefined,
          academicYear: row.academicYear || selectedSchool?.academicYear || undefined,
          homeroomTeacherId: row.homeroomTeacherId || undefined,
          status: row.status || "ACTIVE",
        },
      });
      created.push(res);
    }
    await refreshSchoolData(selectedSchoolId);
    return created;
  }, [classCreateMutation, refreshSchoolData, selectedSchool, selectedSchoolId]);

  /** `newClasses` (from the import dialog) are created in the same request as the students, so a failed import leaves neither behind. */
  const addStudents = useCallback(async (rows: Array<Omit<SchoolStudent, "id">>, newClasses: Array<Omit<SchoolClass, "id" | "homeroomTeacher">> = []) => {
    if (!selectedSchoolId) return [];
    const items = rows.map((row) => toStudentInput(row, selectedSchool));
    // A row naming a class the school does not have used to be saved with no class, silently (BUG-B-005, BUG-B-009).
    // Now the class is created with the students (the import dialog lists them before the user confirms).
    const classes = new Map<string, SchoolClassInput>();
    for (const row of newClasses) {
      classes.set(row.name.trim().toLowerCase(), { name: row.name.trim(), grade: row.grade || undefined, academicYear: row.academicYear || selectedSchool?.academicYear || undefined, homeroomTeacherId: row.homeroomTeacherId || undefined, status: row.status || "ACTIVE" });
    }
    rows.forEach((row, index) => {
      const key = row.className.trim().toLowerCase();
      if (!key || items[index].academicClassId || classes.has(key)) return;
      classes.set(key, { name: row.className.trim(), grade: row.grade || parseClassNameAndGrade(row.className).grade || undefined, academicYear: selectedSchool?.academicYear || undefined, status: "ACTIVE" });
    });
    // The backend matches a row to a class of the same request by the exact name it was sent with.
    items.forEach((item, index) => { item.academicClassId ||= classes.get(rows[index].className.trim().toLowerCase())?.name; });
    // Returned in row order: callers match a row to its saved student (and login) by index, since a blank code is issued by the backend.
    const saved: Array<{ studentCode: string; username?: string | null; authUserId?: string | null; replayed?: boolean }> = new Array(items.length);
    // Rows that ask for a login, or new classes, go over REST in one transaction (GraphQL variables must not carry passwords).
    if (classes.size || items.some((item) => "password" in item)) {
      const result = await importSchoolStudentsWithAccounts(selectedSchoolId, items, [...classes.values()]);
      const replayed = new Set(result.replayedStudentIds);
      result.items.forEach((item, i) => { saved[i] = { ...item, replayed: replayed.has(item.id) }; });
    } else if (items.length > 1) (await studentImportMutation.mutateAsync({ schoolId: selectedSchoolId, items })).items.forEach((item, i) => { saved[i] = item; });
    else if (items[0]) saved[0] = await studentCreateMutation.mutateAsync({ schoolId: selectedSchoolId, input: items[0] });
    await refreshSchoolData(selectedSchoolId);
    return saved;
  }, [refreshSchoolData, selectedSchool, selectedSchoolId, studentCreateMutation, studentImportMutation]);

  const updateClassGrade = useCallback(async (classId: string, grade: string) => {
    if (!selectedSchoolId) return;
    const classroom = selectedSchool?.classes.find((item) => item.id === classId);
    if (!classroom || classroom.version === undefined) return;
    await classUpdateMutation.mutateAsync({ schoolId: selectedSchoolId, classId, version: classroom.version, input: { grade } });
    await refreshSchoolData(selectedSchoolId);
  }, [classUpdateMutation, refreshSchoolData, selectedSchool, selectedSchoolId]);

  const renameClass = useCallback(async (classId: string, name: string) => {
    const classroom = selectedSchool?.classes.find((item) => item.id === classId);
    if (!selectedSchoolId || !classroom || classroom.version === undefined || !name.trim()) return;
    await classUpdateMutation.mutateAsync({ schoolId: selectedSchoolId, classId, version: classroom.version, input: { name: name.trim() } });
    await refreshSchoolData(selectedSchoolId);
  }, [classUpdateMutation, refreshSchoolData, selectedSchool, selectedSchoolId]);

  /** Every student of the source classes moves to the target; the sources are archived with their history. */
  const mergeClasses = useCallback(async (targetClassId: string, sourceClassIds: string[]) => {
    if (!selectedSchoolId || !sourceClassIds.length) return;
    try {
      await classMergeMutation.mutateAsync({ schoolId: selectedSchoolId, targetClassId, sourceClassIds });
    } finally {
      await refreshSchoolData(selectedSchoolId);
    }
  }, [classMergeMutation, refreshSchoolData, selectedSchoolId]);

  /** An empty class is deleted for good (its name can be imported again); one with students is archived. */
  const removeClasses = useCallback(async (classIds: string[]) => {
    if (!selectedSchoolId) return;
    try {
      for (const classId of classIds) {
        const version = selectedSchool?.classes.find((item) => item.id === classId)?.version;
        if (version !== undefined) await classArchiveMutation.mutateAsync({ schoolId: selectedSchoolId, classId, version });
      }
    } finally {
      await refreshSchoolData(selectedSchoolId);
    }
  }, [classArchiveMutation, refreshSchoolData, selectedSchool, selectedSchoolId]);

  const enrollStudentsInClass = useCallback(async (studentIds: string[], classId: string, academicYear?: string) => {
    if (!selectedSchoolId || !classId || !studentIds.length) return;
    await enrollmentMutation.mutateAsync({
      items: studentIds.map((studentId) => ({ studentId, classId, academicYear: academicYear || selectedSchool?.academicYear || undefined })),
    });
    await refreshSchoolData(selectedSchoolId);
  }, [enrollmentMutation, refreshSchoolData, selectedSchool, selectedSchoolId]);

  return {
    addClasses,
    addStudents,
    enrollStudentsInClass,
    updateClassGrade,
    renameClass,
    mergeClasses,
    removeClasses,
    saveSchool,
    archiveSchool: archiveSchoolById,
    restoreSchool: restoreSchoolById,
    createYear,
    updateYear,
    activateYear,
    closeYear,
    syncGrades,
    addGradeRecord,
    editGradeRecord,
    schools,
    selectedSchool,
    selectedSchoolId,
    setSelectedSchoolId,
    isLoading: directoryQuery.isLoading || (Boolean(selectedSchoolId) && operationsQuery.isLoading),
    isFetching: directoryQuery.isFetching || operationsQuery.isFetching,
    isSaving: saveMutation.isPending || archiveMutation.isPending || restoreMutation.isPending || yearCreateMutation.isPending || yearUpdateMutation.isPending || yearActivateMutation.isPending || yearCloseMutation.isPending || gradeSyncMutation.isPending || gradeCreateMutation.isPending || gradeUpdateMutation.isPending || classCreateMutation.isPending || classUpdateMutation.isPending || classArchiveMutation.isPending || classMergeMutation.isPending || studentCreateMutation.isPending || studentImportMutation.isPending || enrollmentMutation.isPending,
    // Load errors only: a failed save shows the global toast and must leave the form on screen.
    error: directoryQuery.error ?? operationsQuery.error,
    refetch: () => refreshSchoolData(selectedSchoolId),
    unsupportedApiMessage: "Ghi danh môn học cho học sinh chưa làm được ở màn này.",
  };
}

function toStudentInput(row: Omit<SchoolStudent, "id">, school: ReturnType<typeof useSchoolManagement>["selectedSchool"]): SchoolStudentInput | SchoolStudentAccountInput {
  const classroom = school?.classes.find((item) => item.name.trim().toLocaleLowerCase() === row.className.trim().toLocaleLowerCase());
  return {
    studentCode: row.code.trim(),
    fullName: row.fullName.trim(),
    academicClassId: row.academicClassId || classroom?.id || undefined,
    birthday: row.birthDate || undefined,
    parentPhone: row.guardianPhone || undefined,
    status: row.status === "studying" ? "ACTIVE" : row.status === "at-risk" ? "AT_RISK" : "INACTIVE",
    ...(row.account ? { username: row.account.username, password: row.account.password } : {}),
  };
}
