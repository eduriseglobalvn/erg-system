import { useEffect, useMemo, useState } from "react";

import { allGroupSourcesFilterValue, assignmentGroups } from "@/features/lms/components/assign-homework-groups";
import {
  filterAssignStudents,
  mapLmsStudentGroupsToAssignHomeworkGroups,
  markCrossClassGroups,
  resolveAssignHomeworkClassStudents,
  resolveAssignHomeworkGroups,
} from "@/features/lms/components/assign-homework-student-utils";
import type { ClassroomSnapshot } from "@/domain/school/classroom-types";
import { useLmsStudentGroupsQuery } from "@/features/lms/api/lms-assignment-command-query";
import { useLmsClassRosters } from "@/features/lms/api/lms-class-rosters-query";
import { mapClassWorkspaceToStudents } from "@/features/lms/api/lms-classroom-api";

export function useGroupTargeting({
  apiBacked,
  targetType,
  classes,
  fallbackStudents,
  initialGroupId,
}: {
  apiBacked: boolean;
  targetType: "grade" | "class" | "group";
  /** Every class the teacher can see; a group may hold students from several of them (e.g. an HSG team). */
  classes: ClassroomSnapshot[];
  /** Offline/mock roster used when the API is not available. */
  fallbackStudents: ReturnType<typeof resolveAssignHomeworkClassStudents>;
  /** Group picked before the page opened («Giao bài» on Nhóm học sinh). */
  initialGroupId?: string | null;
}) {
  const [selectedGroupSource, setSelectedGroupSource] = useState(allGroupSourcesFilterValue);
  const [selectedAssignmentGroupIds, setSelectedAssignmentGroupIds] = useState<Set<string>>(() => new Set(initialGroupId ? [initialGroupId] : []));
  const [previewAssignmentGroupId, setPreviewAssignmentGroupId] = useState<string | null>(null);
  const [groupStudentSearch, setGroupStudentSearch] = useState("");
  const [selectedGroupStudentIdsByGroup, setSelectedGroupStudentIdsByGroup] = useState<Record<string, string[]>>({});

  const groupTargeting = apiBacked && targetType === "group";
  // No class filter: the server already limits groups to ones the teacher owns or whose class they can see.
  const studentGroupsQuery = useLmsStudentGroupsQuery(undefined, undefined, { enabled: groupTargeting });
  // Every visible class in one request, to name cross-class members; the groups page reads the same cache entry.
  const rosters = useLmsClassRosters(useMemo(() => classes.map((classroom) => classroom.id).filter(Boolean), [classes]), { enabled: groupTargeting }).data;
  const rosterStudents = useMemo(
    () => classes.flatMap((classroom) => {
      const roster = rosters?.get(classroom.id);
      return roster ? mapClassWorkspaceToStudents(roster, classroom) : [];
    }),
    [classes, rosters],
  );
  const groupStudentPool = apiBacked ? rosterStudents : fallbackStudents;
  const apiAssignmentGroups = useMemo(
    () => (studentGroupsQuery.data ? mapLmsStudentGroupsToAssignHomeworkGroups(studentGroupsQuery.data.groups) : undefined),
    [studentGroupsQuery.data],
  );
  const activeAssignmentGroups = useMemo(
    () => markCrossClassGroups(resolveAssignHomeworkGroups(apiAssignmentGroups, assignmentGroups, apiBacked), groupStudentPool),
    [apiAssignmentGroups, apiBacked, groupStudentPool],
  );
  const groupSourceOptions = useMemo(
    () => Array.from(new Set(activeAssignmentGroups.map((group) => group.source))),
    [activeAssignmentGroups],
  );
  const filteredAssignmentGroups = activeAssignmentGroups.filter(
    (group) => selectedGroupSource === allGroupSourcesFilterValue || group.source === selectedGroupSource,
  );
  const previewAssignmentGroup = activeAssignmentGroups.find((group) => group.id === previewAssignmentGroupId) ?? null;
  const previewAssignmentGroupStudents = groupStudentPool.filter((student) => previewAssignmentGroup?.studentIds.includes(student.id));
  const selectedGroupPopupStudentIds = new Set(previewAssignmentGroupId ? selectedGroupStudentIdsByGroup[previewAssignmentGroupId] ?? [] : []);
  const filteredPreviewAssignmentGroupStudents = filterAssignStudents(previewAssignmentGroupStudents, groupStudentSearch);
  const allAssignmentGroupsSelected =
    filteredAssignmentGroups.length > 0 && filteredAssignmentGroups.every((group) => selectedAssignmentGroupIds.has(group.id));
  const filteredSelectedAssignmentGroupCount = filteredAssignmentGroups.filter((group) => selectedAssignmentGroupIds.has(group.id)).length;
  const allGroupPopupStudentsSelected =
    filteredPreviewAssignmentGroupStudents.length > 0 &&
    filteredPreviewAssignmentGroupStudents.every((student) => selectedGroupPopupStudentIds.has(student.id));

  const groupsLoading = groupTargeting && studentGroupsQuery.isPending;
  useEffect(() => {
    if (groupsLoading) return; // Nothing to check the picked groups against yet.
    if (selectedGroupSource !== allGroupSourcesFilterValue && !groupSourceOptions.includes(selectedGroupSource)) {
      setSelectedGroupSource(allGroupSourcesFilterValue);
    }
    const validGroupIds = new Set(activeAssignmentGroups.map((group) => group.id));
    setSelectedAssignmentGroupIds((current) => {
      const next = new Set(Array.from(current).filter((groupId) => validGroupIds.has(groupId)));
      return next.size === current.size ? current : next;
    });
  }, [activeAssignmentGroups, groupSourceOptions, groupsLoading, selectedGroupSource]);

  const toggleAssignmentGroup = (groupId: string) => {
    const next = new Set(selectedAssignmentGroupIds);
    if (next.has(groupId)) {
      next.delete(groupId);
    } else {
      next.add(groupId);
    }
    setSelectedAssignmentGroupIds(next);
  };

  const toggleAllAssignmentGroups = () => {
    setSelectedAssignmentGroupIds((current) => {
      const next = new Set(current);
      if (allAssignmentGroupsSelected) {
        filteredAssignmentGroups.forEach((group) => next.delete(group.id));
      } else {
        filteredAssignmentGroups.forEach((group) => next.add(group.id));
      }
      return next;
    });
  };

  const openAssignmentGroupPreview = (groupId: string) => {
    const group = activeAssignmentGroups.find((item) => item.id === groupId);
    setPreviewAssignmentGroupId(groupId);
    setGroupStudentSearch("");
    setSelectedGroupStudentIdsByGroup((current) => ({
      ...current,
      [groupId]: current[groupId] ?? group?.studentIds ?? [],
    }));
  };

  const toggleGroupPreviewStudent = (studentId: string) => {
    if (!previewAssignmentGroupId) return;
    const next = new Set(selectedGroupPopupStudentIds);
    if (next.has(studentId)) {
      next.delete(studentId);
    } else {
      next.add(studentId);
    }
    setSelectedGroupStudentIdsByGroup((current) => ({ ...current, [previewAssignmentGroupId]: Array.from(next) }));
  };

  const toggleAllGroupPreviewStudents = () => {
    if (!previewAssignmentGroupId) return;
    const next = new Set(selectedGroupPopupStudentIds);
    if (allGroupPopupStudentsSelected) {
      filteredPreviewAssignmentGroupStudents.forEach((student) => next.delete(student.id));
    } else {
      filteredPreviewAssignmentGroupStudents.forEach((student) => next.add(student.id));
    }
    setSelectedGroupStudentIdsByGroup((current) => ({ ...current, [previewAssignmentGroupId]: Array.from(next) }));
  };

  const resetGroupPreviewStudents = () => {
    if (!previewAssignmentGroupId) return;
    setGroupStudentSearch("");
    setSelectedGroupStudentIdsByGroup((current) => ({
      ...current,
      [previewAssignmentGroupId]: previewAssignmentGroup?.studentIds ?? [],
    }));
  };

  return {
    selectedGroupSource,
    setSelectedGroupSource,
    selectedAssignmentGroupIds,
    setSelectedAssignmentGroupIds,
    previewAssignmentGroupId,
    setPreviewAssignmentGroupId,
    groupStudentSearch,
    setGroupStudentSearch,
    selectedGroupStudentIdsByGroup,
    setSelectedGroupStudentIdsByGroup,
    studentGroupsQuery,
    apiAssignmentGroups,
    activeAssignmentGroups,
    groupSourceOptions,
    filteredAssignmentGroups,
    previewAssignmentGroup,
    previewAssignmentGroupStudents,
    selectedGroupPopupStudentIds,
    filteredPreviewAssignmentGroupStudents,
    allAssignmentGroupsSelected,
    filteredSelectedAssignmentGroupCount,
    allGroupPopupStudentsSelected,
    toggleAssignmentGroup,
    toggleAllAssignmentGroups,
    openAssignmentGroupPreview,
    toggleGroupPreviewStudent,
    toggleAllGroupPreviewStudents,
    resetGroupPreviewStudents,
  };
}
