import { useEffect, useMemo, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgCard, ergCardRowSx } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgDrawer } from "@/components/erg-mui/erg-overlays";
import { classroomStudents } from "@/features/lms/classroom/api/classroom-defaults";
import type { ClassroomSnapshot } from "@/domain/school/classroom-types";
import { sortByStudentName } from "@/domain/school/student-name-order";
import {
  useCreateLmsStudentGroupMutation,
  useDeleteLmsStudentGroupMutation,
  useLmsStudentGroupsQuery,
  useUpdateLmsStudentGroupMutation,
} from "@/features/lms/api/lms-assignment-command-query";
import { useLmsClassRosters } from "@/features/lms/api/lms-class-rosters-query";
import { mapClassWorkspaceToStudents } from "@/features/lms/api/lms-classroom-api";
import { hasApiBase } from "@/lib/api-client";
import {
  groupColorOptions,
  notifyStudentGroupSyncError,
  resolveStudentGroupsError,
  toStudentGroupPayload,
  toUiStudentGroup,
  type StudentGroup,
} from "@/features/lms/components/student-groups-parts";
import { GroupTile, StudentGroupEditor } from "@/features/lms/components/student-group-editor";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { CreateStudentGroupDialog } from "@/features/lms/components/student-group-create-dialog";
import { StudentGroupsMobile } from "@/features/lms/components/student-groups-mobile";
import { useLmsMobileBreakpoint } from "@/features/lms/mobile/hooks/use-lms-mobile-breakpoint";

const allClassesFilterValue = "all-classes";
const initialStudentGroups = (): StudentGroup[] => [
  {
    id: "g-1",
    name: "Nhóm A (Khá)",
    note: "Nhóm học sinh làm thêm bài nâng cao sau buổi học.",
    color: groupColorOptions[0].value,
    studentIds: classroomStudents.filter((student) => student.status === "ahead").slice(0, 6).map((student) => student.id),
  },
  {
    id: "g-2",
    name: "Nhóm B (Cần hỗ trợ)",
    note: "Nhóm cần giao bài ngắn theo checkpoint và theo dõi tiến độ sát hơn.",
    color: groupColorOptions[2].value,
    studentIds: classroomStudents.filter((student) => student.status === "support").slice(0, 6).map((student) => student.id),
  },
];

export function StudentGroupsPage({
  classes,
  selectedClass,
  selectedSchoolName,
  onAssign,
  onBack,
}: {
  classes: ClassroomSnapshot[];
  selectedClass?: ClassroomSnapshot;
  selectedSchoolName: string;
  /** Opens «Giao bài» with this group picked. */
  onAssign?: (groupId: string) => void;
  onBack: () => void;
}) {
  const apiBacked = hasApiBase();
  const isMobile = useLmsMobileBreakpoint("(max-width: 767px)");
  const [groups, setGroups] = useState<StudentGroup[]>(() => (apiBacked ? [] : initialStudentGroups()));
  const [selectedGroupId, setSelectedGroupId] = useState("g-1");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [groupSheetOpen, setGroupSheetOpen] = useState(false);
  const [classFilter, setClassFilter] = useState(selectedClass?.id ?? allClassesFilterValue);
  const studentGroupsQuery = useLmsStudentGroupsQuery(undefined, undefined, { enabled: apiBacked });
  const studentRosterClasses = useMemo(
    () => {
      if (!apiBacked) return [];
      return classFilter === allClassesFilterValue
        ? classes
        : classes.filter((classroom) => classroom.id === classFilter);
    },
    [apiBacked, classFilter, classes],
  );
  const studentRosters = useLmsClassRosters(
    useMemo(() => studentRosterClasses.map((classroom) => classroom.id).filter(Boolean), [studentRosterClasses]),
    { enabled: apiBacked },
  );
  const createGroupMutation = useCreateLmsStudentGroupMutation();
  const updateGroupMutation = useUpdateLmsStudentGroupMutation();
  const deleteGroupMutation = useDeleteLmsStudentGroupMutation();
  const groupMutationPending =
    createGroupMutation.isPending || updateGroupMutation.isPending || deleteGroupMutation.isPending;

  useEffect(() => {
    if (!apiBacked || !studentGroupsQuery.data) return;

    setGroups((current) => {
      const nextGroups = studentGroupsQuery.data.groups.map((group, index) =>
        toUiStudentGroup(group, current.find((item) => item.id === group.id), index),
      );
      setSelectedGroupId((currentId) => {
        if (nextGroups.some((group) => group.id === currentId)) return currentId;
        return nextGroups[0]?.id ?? "";
      });
      return nextGroups;
    });
  }, [apiBacked, studentGroupsQuery.data]);

  const groupsErrorMessage = resolveStudentGroupsError(
    studentGroupsQuery.error ?? studentRosters.error,
  );
  const currentGroup = groups.find((group) => group.id === selectedGroupId) ?? groups[0];
  const studentRoster = useMemo(() => {
    if (!apiBacked) return classroomStudents;
    return sortByStudentName(studentRosterClasses.flatMap((classroom) => {
      const workspace = studentRosters.data?.get(classroom.id);
      return workspace ? mapClassWorkspaceToStudents(workspace, classroom) : [];
    }), (student) => student.name);
  }, [apiBacked, studentRosterClasses, studentRosters.data]);
  async function createGroup(rawName: string): Promise<boolean> {
    const name = rawName.trim();
    if (!name) return false;

    const nextGroup: StudentGroup = {
      id: `g-${Date.now()}`,
      name,
      note: "",
      color: groupColorOptions[groups.length % groupColorOptions.length].value,
      studentIds: [],
    };
    if (apiBacked) {
      try {
        const result = await createGroupMutation.mutateAsync(toStudentGroupPayload(nextGroup, selectedClass?.id));
        nextGroup.id = result.groupId;
        nextGroup.serverBacked = true;
      } catch (error) {
        notifyStudentGroupSyncError(error);
        return false;
      }
    }
    setGroups((current) => [...current, nextGroup]);
    setSelectedGroupId(nextGroup.id);
    return true;
  }

  function updateGroup(updater: (group: StudentGroup) => StudentGroup) {
    if (!currentGroup) return;
    setGroups((current) => current.map((group) => (group.id === currentGroup.id ? updater(group) : group)));
  }

  async function persistGroup(group: StudentGroup) {
    if (!apiBacked) return group;

    if (!group.serverBacked) {
      const result = await createGroupMutation.mutateAsync(toStudentGroupPayload(group, selectedClass?.id));
      const persistedGroup = { ...group, id: result.groupId, serverBacked: true };
      setGroups((current) => current.map((item) => (item.id === group.id ? persistedGroup : item)));
      setSelectedGroupId((currentId) => (currentId === group.id ? persistedGroup.id : currentId));
      return persistedGroup;
    }

    await updateGroupMutation.mutateAsync({
      groupId: group.id,
      payload: toStudentGroupPayload(group, selectedClass?.id),
    });
    return group;
  }

  async function commitGroup(updater: (group: StudentGroup) => StudentGroup) {
    if (!currentGroup) return;
    const nextGroup = updater(currentGroup);
    setGroups((current) => current.map((group) => (group.id === currentGroup.id ? nextGroup : group)));
    try {
      await persistGroup(nextGroup);
    } catch (error) {
      notifyStudentGroupSyncError(error);
    }
  }

  async function commitCurrentGroup() {
    if (!currentGroup) return;
    try {
      await persistGroup(currentGroup);
    } catch (error) {
      notifyStudentGroupSyncError(error);
    }
  }

  async function deleteGroup() {
    if (!currentGroup) return;
    const deletedGroup = currentGroup;

    const nextGroups = groups.filter((group) => group.id !== currentGroup.id);
    setGroups(nextGroups);
    setSelectedGroupId(nextGroups[0]?.id ?? "");
    if (apiBacked && deletedGroup.serverBacked) {
      try {
        await deleteGroupMutation.mutateAsync(deletedGroup.id);
      } catch (error) {
        setGroups((current) => [deletedGroup, ...current]);
        setSelectedGroupId(deletedGroup.id);
        notifyStudentGroupSyncError(error);
      }
    }
  }

  // One editor for both widths: beside the list on desktop, in a full-width sheet on a phone.
  const groupEditor = currentGroup ? (
    <StudentGroupEditor
      classFilter={classFilter}
      classOptions={[{ value: allClassesFilterValue, label: "Tất cả lớp" }, ...classes.map((classroom) => ({ value: classroom.id, label: classroom.className }))]}
      group={currentGroup}
      key={currentGroup.id}
      onAssign={onAssign && currentGroup.studentIds.length ? () => onAssign(currentGroup.id) : undefined}
      onClassFilter={setClassFilter}
      onCommit={(updater) => void commitGroup(updater)}
      onDelete={() => { setGroupSheetOpen(false); void deleteGroup(); }}
      onSaveDraft={() => void commitCurrentGroup()}
      onType={(patch) => updateGroup((group) => ({ ...group, ...patch }))}
      pending={groupMutationPending}
      roster={studentRoster}
    />
  ) : null;

  const createDialog = (
    <CreateStudentGroupDialog
      onClose={() => setCreateDialogOpen(false)}
      onSubmit={createGroup}
      open={createDialogOpen}
      pending={groupMutationPending}
    />
  );

  if (isMobile) {
    return (
      <>
        <StudentGroupsMobile
          classes={classes}
          createPending={groupMutationPending}
          errorMessage={groupsErrorMessage}
          groups={groups}
          onBack={onBack}
          onCreate={() => setCreateDialogOpen(true)}
          onOpenGroup={(id) => { setSelectedGroupId(id); setGroupSheetOpen(true); }}
          status={apiBacked && studentGroupsQuery.isPending ? "loading" : "ready"}
          studentNames={new Map(studentRoster.map((student) => [student.id, student.name]))}
          subtitle={selectedSchoolName}
        />
        {createDialog}
        <ErgDrawer onClose={() => setGroupSheetOpen(false)} open={groupSheetOpen && Boolean(currentGroup)} title={currentGroup?.name ?? ""}>
          {groupEditor}
        </ErgDrawer>
      </>
    );
  }

  const memberCount = new Set(groups.flatMap((group) => group.studentIds)).size;
  return (
    <TeacherPageFrame
      actions={<ErgButton disabled={groupMutationPending} onClick={() => setCreateDialogOpen(true)} startIcon={<AddIcon />} variant="contained">Tạo nhóm</ErgButton>}
      description={`${groups.length} nhóm · ${memberCount} em · gom học sinh từ nhiều lớp để giao bài riêng`}
      title="Nhóm học sinh"
    >
      {groupsErrorMessage ? <Alert severity="error">{groupsErrorMessage}</Alert> : null}
      {currentGroup ? (
        <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { lg: "300px minmax(0, 1fr)", xs: "minmax(0, 1fr)" } }}>
          <ErgCard flush>
            {groups.map((group) => {
              const selected = currentGroup.id === group.id;
              return (
                <ButtonBase aria-pressed={selected} key={group.id} onClick={() => setSelectedGroupId(group.id)} sx={{ ...ergCardRowSx, bgcolor: selected ? t.color.primarySofter : undefined, px: 2, textAlign: "left", width: "100%", "&:first-of-type": { borderTop: 0 }, "&:hover": selected ? undefined : { bgcolor: "action.hover" } }}>
                  <GroupTile color={group.color} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography noWrap variant="subtitle2">{group.name}</Typography>
                    <Typography color="text.secondary" component="p" noWrap variant="caption">{[`${group.studentIds.length} em`, group.note].filter(Boolean).join(" · ")}</Typography>
                  </Box>
                </ButtonBase>
              );
            })}
          </ErgCard>
          {groupEditor}
        </Box>
      ) : apiBacked && studentGroupsQuery.isPending ? <ErgSkeleton height={320} variant="rounded" /> : groupsErrorMessage ? null : (
        <ErgEmptyState description="Gom các em cần kèm thêm hoặc đội thi vào một nhóm để giao bài riêng." icon={<GroupsOutlinedIcon />} title="Chưa có nhóm nào" />
      )}
      {createDialog}
    </TeacherPageFrame>
  );
}
