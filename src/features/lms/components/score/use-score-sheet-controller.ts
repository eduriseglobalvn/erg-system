import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { foldSearchText } from "@/domain/formatters/search-text";
import type { ClassroomStudent } from "@/domain/school/classroom-types";
import type { ClassroomSnapshot } from "@/domain/school/classroom-types";
import { OfflineTeachingCommandError } from "@/features/lms/offline-teaching";
import {
  isPendingAcademicRecordMutation,
  resolveAcademicRecordIdentity,
  useDeleteGradebookScoreMutation,
  useGradebookWorkspaceQuery,
  useUpsertGradebookScoreMutation,
  useUpsertGradebookStudentNoteMutation,
} from "@/features/lms/api/lms-academic-record-query";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useVirtualList } from "@/hooks/use-virtual-list";
import { formatDateVi } from "@/domain/formatters/format-date";
import { disableStudentLogin, unlockStudentLogin } from "@/features/lms/api/lms-student-credential-api";
import { runtimeFixturesEnabled } from "@/lib/runtime-fixtures";
import { useTeacherClassSubject } from "./teacher-class-subject";
import { readLastSubject, writeLastSubject } from "./last-subject";
import { describePaste, isBlockPaste, parseClipboardGrid, parseScoreInput, planScorePaste } from "./score-paste";
import {
  baseScoreColumns,
  classificationOptions,
  getMockAttempts,
  getStudentClassification,
  type Classification,
  type ClassificationSort,
  type ScoreColumn,
  type StudentState,
} from "./score-sheet-model";

export type ScoreContextMenu = { x: number; y: number; student: ClassroomStudent } | null;
export type PendingClassification = {
  student: ClassroomStudent;
  from: Classification;
  to: Classification;
} | null;

// Local changes win; otherwise the server's lock state, so a reload keeps "Khoá tài khoản" (BUG-112).
function studentStateOf(states: Record<string, StudentState>, student: ClassroomStudent): StudentState {
  return states[student.id] ?? (student.loginDisabled ? "disabled" : "active");
}

export function useScoreSheetController(students: ClassroomStudent[], selectedClass?: ClassroomSnapshot) {
  const [offlineColumns, setOfflineColumns] = useState<ScoreColumn[]>([]);
  const [offlineColumnName, setOfflineColumnName] = useState("");
  const [manualScores, setManualScores] = useState<Record<string, string>>({});
  const [bonusDrafts, setBonusDrafts] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [pickedSubject, setPickedSubject] = useState<string | null>(null);
  const [classificationFilter, setClassificationFilter] = useState<Classification[]>(classificationOptions);
  const [classificationSort, setClassificationSort] = useState<ClassificationSort>(null);
  const [pendingClassification, setPendingClassification] = useState<PendingClassification>(null);
  const [classificationComment, setClassificationComment] = useState("");
  const [studentStates, setStudentStates] = useState<Record<string, StudentState>>({});
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ScoreContextMenu>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filterAnchor, setFilterAnchor] = useState<HTMLElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const debouncedSearchQuery = useDebouncedValue(searchQuery);
  const identity = resolveAcademicRecordIdentity();
  const classSubject = useTeacherClassSubject(identity.accountId, identity.tenantId, selectedClass?.schoolId, selectedClass?.id);
  const subjectOptions = classSubject.options;
  // A subject picked for another class does not carry over: scores are stored by the class's own KCT subject id.
  // The timetable decides; only when it cannot, the subject used last time. Without a subject nothing can be saved.
  const wantedSubject = pickedSubject ?? (classSubject.current || readLastSubject(identity.accountId, selectedClass?.id));
  const selectedSubject = subjectOptions.some((item) => item.id === wantedSubject) ? wantedSubject : "";
  const gradebookScope = {
    ...identity,
    classId: selectedClass?.id,
    schoolId: selectedClass?.schoolId,
    subjectId: selectedSubject,
  };
  const gradebookQuery = useGradebookWorkspaceQuery(gradebookScope);
  // Keep offline teaching default-deny until the server publishes an explicit
  // capability for gradebook mutations.
  const scoreMutation = useUpsertGradebookScoreMutation(gradebookScope, { offline: {} });
  const deleteScoreMutation = useDeleteGradebookScoreMutation(gradebookScope);
  const noteMutation = useUpsertGradebookStudentNoteMutation(gradebookScope);
  const notes = gradebookQuery.data?.notes;
  const notesByStudent = useMemo(() => new Map((notes ?? []).map((note) => [note.studentId, note])), [notes]);
  // Saved classifications of the open subject; a save writes its answer into this query at once.
  const manualClassifications = useMemo(() => {
    const saved: Record<string, Classification> = {};
    for (const note of notes ?? []) {
      if (note.classification && classificationOptions.includes(note.classification as Classification)) saved[note.studentId] = note.classification as Classification;
    }
    return saved;
  }, [notes]);
  const bonusScores = useMemo(() => {
    const saved: Record<string, string> = {};
    for (const note of notes ?? []) if (note.bonusScore != null) saved[note.studentId] = String(note.bonusScore);
    return { ...saved, ...bonusDrafts };
  }, [bonusDrafts, notes]);

  const serverColumns = (gradebookQuery.data?.columns ?? []).map((column) => ({
    id: column.id,
    kind: fromApiScoreKind(column.kind),
    label: column.label,
    maxScore: column.maxScore,
  }));
  const scoreColumns = [
    ...baseScoreColumns,
    ...serverColumns.filter((column) => !baseScoreColumns.some((base) => base.id === column.id)),
    ...offlineColumns.filter((column) => !serverColumns.some((server) => server.id === column.id)),
  ];
  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? null;
  const filteredStudents = useMemo(() => {
    let result = [...students];
    if (debouncedSearchQuery) {
      const query = foldSearchText(debouncedSearchQuery);
      result = result.filter((student) => foldSearchText(student.name).includes(query));
    }
    result = result.filter((student) => classificationFilter.includes(getStudentClassification(student, manualClassifications)));
    if (classificationSort) {
      result.sort((left, right) => {
        const leftIndex = classificationOptions.indexOf(getStudentClassification(left, manualClassifications));
        const rightIndex = classificationOptions.indexOf(getStudentClassification(right, manualClassifications));
        return classificationSort === "asc" ? leftIndex - rightIndex : rightIndex - leftIndex;
      });
    }
    const active = result.filter((student) => studentStateOf(studentStates, student) === "active");
    const disabled = result.filter((student) => studentStateOf(studentStates, student) === "disabled");
    return [...active, ...disabled];
  }, [classificationFilter, classificationSort, debouncedSearchQuery, manualClassifications, studentStates, students]);

  const rowVirtualizer = useVirtualList({
    count: filteredStudents.length,
    estimateSize: 40,
    overscan: 10,
    scrollRef: tableScrollRef,
  });
  const measuredVirtualRows = rowVirtualizer.getVirtualItems();

  function addOfflineColumn() {
    const label = offlineColumnName.trim() || `Offline ${offlineColumns.length + 1}`;
    setOfflineColumns((columns) => [
      ...columns,
      { id: `offline-${Date.now()}-${columns.length}`, label, maxScore: 10, kind: "offline" },
    ]);
    setOfflineColumnName("");
  }

  function updateManualScore(columnId: string, studentId: string, score: string) {
    if (!/^\d*([.,]\d*)?$/.test(score)) return;
    setManualScores((current) => ({ ...current, [`${columnId}:${studentId}`]: score.replace(",", ".") }));
  }

  // Only offline columns are hand-entered; quiz/topic columns come from submissions.
  const editableColumns = scoreColumns.filter((column) => column.kind === "offline");

  /** Block paste from Excel at (startRow, startCol) of the editable grid. Returns false for a single value so the browser pastes normally. */
  function pasteScores(startRow: number, startCol: number, text: string) {
    const grid = parseClipboardGrid(text);
    if (!isBlockPaste(grid)) return false;
    const plan = planScorePaste(grid, { row: startRow, col: startCol }, {
      rows: filteredStudents.length,
      colMaxScores: editableColumns.map((column) => column.maxScore),
    });
    for (const { row, col, value } of plan.assignments) {
      const student = filteredStudents[row];
      const column = editableColumns[col];
      updateManualScore(column.id, student.id, String(value));
      commitScore(column.id, student.id, String(value));
    }
    const message = describePaste(plan);
    setNotice(message);
    if (plan.invalid || plan.ignored) toast.warning(message);
    else toast.success(message);
    return true;
  }

  function updateBonusScore(studentId: string, score: string) {
    if (!/^-?\d*([.,]\d*)?$/.test(score)) return;
    setBonusDrafts((current) => ({ ...current, [studentId]: score.replace(",", ".") }));
  }

  function setSelectedSubject(subjectId: string) {
    setPickedSubject(subjectId);
    writeLastSubject(identity.accountId, selectedClass?.id, subjectId);
  }

  /** Why a note cannot be saved now. The saved note must come fresh from the server first: a save overwrites every field of it. */
  function noteBlocker() {
    if (classSubject.isLoading) return "Sổ điểm chưa tải xong. Thầy cô thử lại sau giây lát.";
    if (!selectedSubject) return "Chọn môn học trước khi xếp loại hoặc nhập điểm +/-.";
    if (!gradebookQuery.data || !gradebookQuery.isFetchedAfterMount) return "Sổ điểm chưa tải xong. Thầy cô thử lại sau giây lát.";
    return null;
  }

  function clearBonusDraft(studentId: string) {
    setBonusDrafts((current) => {
      const next = { ...current };
      delete next[studentId];
      return next;
    });
  }

  function saveStudentNote(studentId: string, change: { bonusScore?: number | null; classification?: Classification; comment?: string }) {
    if (!selectedClass?.id || !selectedSubject) return Promise.reject(new Error("Chưa chọn lớp hoặc môn"));
    const current = notesByStudent.get(studentId);
    // The server overwrites every field, so the fields not being changed are sent back as they are.
    return noteMutation.mutateAsync({
      bonusScore: change.bonusScore !== undefined ? change.bonusScore : current?.bonusScore ?? null,
      classId: selectedClass.id,
      classification: change.classification ?? current?.classification ?? null,
      classificationComment: change.comment ?? current?.classificationComment ?? null,
      studentId,
      subjectId: selectedSubject,
      tenantId: identity.tenantId,
    });
  }

  function saveBonusScore(studentId: string) {
    const draft = bonusDrafts[studentId];
    if (draft === undefined) return;
    const blocker = noteBlocker();
    if (blocker) {
      clearBonusDraft(studentId);
      toast.warning(blocker);
      return;
    }
    const trimmed = draft.trim();
    const value = trimmed === "" || trimmed === "-" ? null : Number(trimmed);
    if (value !== null && (!Number.isFinite(value) || Math.abs(value) > 10)) {
      toast.error("Điểm +/- phải là số từ -10 đến 10");
      return;
    }
    if (value === (notesByStudent.get(studentId)?.bonusScore ?? null)) return;
    saveStudentNote(studentId, { bonusScore: value }).then(
      () => clearBonusDraft(studentId),
      () => toast.error("Chưa lưu được điểm +/-. Thầy cô thử lại."),
    );
  }

  function attemptsFor(student: ClassroomStudent, column: ScoreColumn, studentIndex: number, columnIndex: number) {
    const serverScore = gradebookQuery.data?.scores.find((score) => score.studentId === student.id && score.columnId === column.id);
    if (serverScore) {
      return [{ id: `${student.id}:${column.id}:${serverScore.version}`, score: serverScore.score, duration: "Đã đồng bộ", takenAt: formatUpdatedAt(serverScore.updatedAt) }];
    }
    return runtimeFixturesEnabled() ? getMockAttempts(student, column, studentIndex, columnIndex) : [];
  }

  function scoreValueFor(student: ClassroomStudent, column: ScoreColumn, studentIndex: number, columnIndex: number) {
    const manual = manualScores[`${column.id}:${student.id}`];
    if (manual !== undefined) return manual;
    const latest = attemptsFor(student, column, studentIndex, columnIndex)[0];
    return latest ? String(latest.score) : "";
  }

  function commitScore(columnId: string, studentId: string, nextValue?: string) {
    const column = scoreColumns.find((item) => item.id === columnId);
    const raw = nextValue ?? manualScores[`${columnId}:${studentId}`];
    if (!column || !selectedClass?.id || identity.accountId === "anonymous") return;
    const input = parseScoreInput(raw, column.maxScore);
    if (input.kind === "none") return;
    if (input.kind !== "ok") {
      // An emptied cell removes the saved score (never sent as 0); an out-of-scale value is put back.
      const saved = gradebookQuery.data?.scores.some((item) => item.studentId === studentId && item.columnId === columnId);
      if (input.kind === "empty" && saved && selectedSubject) {
        deleteScoreMutation.mutate({ classId: selectedClass.id, columnId, studentId, subjectId: selectedSubject, tenantId: identity.tenantId }, {
          onError: () => toast.error("Không thể xoá điểm. Dữ liệu cũ đã được khôi phục."),
          onSettled: () => clearManualScore(`${columnId}:${studentId}`),
        });
        return;
      }
      clearManualScore(`${columnId}:${studentId}`);
      if (input.kind !== "empty") toast.warning(`Điểm phải từ 0 đến ${column.maxScore}.`);
      return;
    }
    const score = input.score;
    if (!selectedSubject) {
      clearManualScore(`${columnId}:${studentId}`);
      toast.warning("Chọn môn học trước khi nhập điểm.");
      return;
    }
    const current = gradebookQuery.data?.scores.find((item) => item.studentId === studentId && item.columnId === columnId);
    const key = `${columnId}:${studentId}`;
    scoreMutation.mutate({
      classId: selectedClass.id,
      columnId,
      expectedVersion: current?.version,
      kind: column.kind.toUpperCase(),
      label: column.label,
      maxScore: column.maxScore,
      position: scoreColumns.findIndex((item) => item.id === columnId),
      schoolId: selectedClass.schoolId,
      score,
      studentId,
      subjectId: selectedSubject,
      tenantId: identity.tenantId,
    }, {
      onError: (error) => {
        clearManualScore(key);
        if (error instanceof OfflineTeachingCommandError) {
          toast.warning("Offline nhập điểm chưa được máy chủ cấp quyền; thay đổi chưa được lưu.");
          return;
        }
        toast.error("Không thể lưu điểm. Dữ liệu cũ đã được khôi phục.");
      },
      onSuccess: () => clearManualScore(key),
    });
  }

  function clearManualScore(key: string) {
    setManualScores((scores) => {
      const next = { ...scores };
      delete next[key];
      return next;
    });
  }

  function requestClassificationChange(student: ClassroomStudent, next: Classification) {
    const previous = getStudentClassification(student, manualClassifications);
    if (previous === next) return;
    // Said before the dialog opens, so the teacher never types a comment that cannot be saved (#671).
    const blocker = noteBlocker();
    if (blocker) {
      toast.warning(blocker);
      return;
    }
    setPendingClassification({ student, from: previous, to: next });
    setClassificationComment("");
  }

  /** Comment of a saved classification; empty when the student has none. */
  function getClassificationComment(student: ClassroomStudent) {
    return notesByStudent.get(student.id)?.classificationComment ?? "";
  }

  function editClassificationComment(student: ClassroomStudent) {
    const saved = getStudentClassification(student, manualClassifications);
    setPendingClassification({ student, from: saved, to: saved });
    setClassificationComment(getClassificationComment(student));
  }

  function saveClassificationChange() {
    if (!pendingClassification || !classificationComment.trim() || noteMutation.isPending) return;
    const { student, to } = pendingClassification;
    saveStudentNote(student.id, { classification: to, comment: classificationComment.trim() }).then(
      () => {
        setPendingClassification(null);
        setClassificationComment("");
        toast.success("Đã lưu xếp loại và nhận xét");
      },
      () => toast.error("Chưa lưu được xếp loại. Thầy cô thử lại."),
    );
  }

  function openStudentDetail(student: ClassroomStudent) {
    setSelectedStudentId(student.id);
  }

  function enableStudent(student: ClassroomStudent) {
    if (!selectedClass?.id) return;
    unlockStudentLogin({ classId: selectedClass.id, portal: "lms", studentId: student.id }).then(
      () => {
        setStudentStates((current) => ({ ...current, [student.id]: "active" }));
        toast.success("Đã mở khóa tài khoản");
      },
      () => toast.error("Chưa mở khóa được tài khoản. Thầy cô thử lại."),
    );
  }

  function disableStudent(student: ClassroomStudent) {
    if (!selectedClass?.id) return;
    disableStudentLogin({ classId: selectedClass.id, portal: "lms", studentId: student.id }).then(
      () => {
        setStudentStates((current) => ({ ...current, [student.id]: "disabled" }));
        setNotice(`Đã khóa ${student.name}`);
        toast.success("Đã khóa tài khoản. Mở khóa trong Quản lý lớp.");
      },
      () => toast.error("Chưa khóa được tài khoản. Thầy cô thử lại."),
    );
  }

  return {
    addOfflineColumn,
    attemptsFor,
    bonusScores,
    classificationComment,
    classificationFilter,
    classificationSort,
    commitScore,
    contextMenu,
    disableStudent,
    enableStudent,
    filteredStudents,
    filterAnchor,
    editClassificationComment,
    getClassificationComment,
    getClassification: (student: ClassroomStudent) => getStudentClassification(student, manualClassifications),
    getStudentState: (student: ClassroomStudent) => studentStateOf(studentStates, student),
    manualClassifications,
    manualScores,
    measuredVirtualRows,
    notePending: noteMutation.isPending,
    notice,
    offlinePending: isPendingAcademicRecordMutation(scoreMutation.data),
    offlineColumnName,
    editableColumns,
    openStudentDetail,
    pasteScores,
    pendingClassification,
    requestClassificationChange,
    saveBonusScore,
    saveClassificationChange,
    scoreColumns,
    searchQuery,
    selectedStudent,
    selectedSubject,
    setClassificationComment,
    setClassificationFilter,
    setClassificationSort,
    setContextMenu,
    setFilterAnchor,
    setNotice,
    setOfflineColumnName,
    setPendingClassification,
    setSearchQuery,
    setSelectedStudentId,
    setSelectedSubject,
    studentStates,
    subjectOptions,
    tableScrollRef,
    updateBonusScore,
    updateManualScore,
    scoreValueFor,
  };
}

function fromApiScoreKind(kind: string): ScoreColumn["kind"] {
  if (kind === "QUIZ") return "quiz";
  if (kind === "OFFLINE") return "offline";
  return "topic";
}

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : formatDateVi(date);
}

export type ScoreSheetController = ReturnType<typeof useScoreSheetController>;
