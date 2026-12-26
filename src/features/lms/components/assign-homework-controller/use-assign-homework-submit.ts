import { useState } from "react";
import type { useCreateLmsAssignmentMutation } from "@/features/lms/api/lms-assignment-command-query";
import type { AssignmentKind } from "@/features/lms/components/assignment-kind";
import {
  assignScheduleError,
  buildAssignmentRecipientInput,
  createAssignFormNonce,
  createAssignmentIdempotencyKey,
  parseAssignDateTime,
} from "@/features/lms/components/assign-homework-recipient";

type RecipientInput = Parameters<typeof buildAssignmentRecipientInput>[0];

export function useAssignHomeworkSubmit(params: {
  /** Shown to the teacher after the create; the server names the assignment itself. */
  displayTitle: string;
  copies: number;
  selectedResourceIds: Set<string>;
  setValidationError: (message: string) => void;
  setIsSubmitting: (value: boolean) => void;
  assignmentClass?: { id: string };
  classStudentIds: string[];
  selectedAssignmentGroupIds: RecipientInput["selectedAssignmentGroupIds"];
  selectedGradeClassIds: RecipientInput["selectedGradeClassIds"];
  gradeStudentIdsByClass: RecipientInput["gradeStudentIdsByClass"];
  selectedGradeStudentIdsByClass: RecipientInput["selectedGradeStudentIdsByClass"];
  selectedGroupStudentIdsByGroup: RecipientInput["selectedGroupStudentIdsByGroup"];
  selectedStudentIds: RecipientInput["selectedStudentIds"];
  activeAssignmentGroups: RecipientInput["assignmentGroups"];
  targetType: RecipientInput["targetType"];
  apiBacked: boolean;
  createAssignmentMutation: ReturnType<typeof useCreateLmsAssignmentMutation>;
  kind: AssignmentKind;
  supplementary: boolean;
  endDate: string;
  startDate: string;
  maxDurationMinutes: number;
  selectedSubject?: { label: string };
  subject: string;
  onCreateAssignment: (title: string, subject: string) => void;
}) {
  const {
    displayTitle,
    copies,
    selectedResourceIds,
    setValidationError,
    setIsSubmitting,
    assignmentClass,
    classStudentIds,
    selectedAssignmentGroupIds,
    selectedGradeClassIds,
    gradeStudentIdsByClass,
    selectedGradeStudentIdsByClass,
    selectedGroupStudentIdsByGroup,
    selectedStudentIds,
    activeAssignmentGroups,
    targetType,
    apiBacked,
    createAssignmentMutation,
    kind,
    supplementary,
    endDate,
    startDate,
    maxDurationMinutes,
    selectedSubject,
    subject,
    onCreateAssignment,
  } = params;
  // One nonce per open form: retries of this submit replay, a later assign of the same package is a new assignment.
  const [formNonce, setFormNonce] = useState(() => createAssignFormNonce());

  const handleFinish = async () => {
    if (selectedResourceIds.size === 0) {
      setValidationError("Vui lòng chọn ít nhất một bài tập.");
      return;
    }

    const scheduleError = assignScheduleError(startDate, endDate);
    if (scheduleError) {
      setValidationError(scheduleError);
      return;
    }

    setValidationError("");
    setIsSubmitting(true);
    try {
      const recipient = buildAssignmentRecipientInput({
        assignmentClassId: assignmentClass?.id,
        classStudentIds,
        selectedAssignmentGroupIds,
        selectedGradeClassIds,
        gradeStudentIdsByClass,
        selectedGradeStudentIdsByClass,
        selectedGroupStudentIdsByGroup,
        selectedStudentIds,
        assignmentGroups: activeAssignmentGroups,
        targetType,
      });
      if (recipient.recipientMode === "students" && (recipient.studentIds?.length ?? 0) === 0) {
        setValidationError("Vui lòng chọn ít nhất một học sinh hoặc nhóm/lớp hợp lệ.");
        setIsSubmitting(false);
        return;
      }

      if (apiBacked) {
        try {
          const result = await createAssignmentMutation.mutateAsync({
            dueAt: parseAssignDateTime(endDate),
            idempotencyKey: createAssignmentIdempotencyKey({
              dueAt: endDate,
              formNonce,
              quizIds: Array.from(selectedResourceIds),
              recipient,
              startAt: startDate,
              supplementary,
              title: copies > 1 ? `${displayTitle} x${copies}` : displayTitle,
            }),
            copies,
            kind,
            // Duration only applies to testing; training is open until the due date.
            maxDurationMinutes: kind === "testing" && maxDurationMinutes > 0 ? maxDurationMinutes : null,
            quizIds: Array.from(selectedResourceIds),
            startAt: parseAssignDateTime(startDate),
            supplementary,
            teacherNote: selectedSubject?.label ?? subject,
            ...recipient,
          });
          if (result && typeof result === "object" && "status" in result && result.status === "pending") {
            setValidationError("Bài giao đã được giữ ở trạng thái chờ đồng bộ; chưa được xác nhận trên máy chủ.");
            setIsSubmitting(false);
            return;
          }
        } catch (apiError) {
          console.error("LMS assignment create error:", apiError);
          setValidationError(
            apiError instanceof Error
              ? `Lỗi khi lưu trên máy chủ: ${apiError.message}`
              : "Máy chủ không thể lưu bài tập. Vui lòng kiểm tra lại kết nối.",
          );
          setIsSubmitting(false);
          return;
        }
      }
      setValidationError("");
      // Confirmed (or local) create: if the form stays mounted, the next submit is a new assignment, not a replay.
      setFormNonce(createAssignFormNonce());
      onCreateAssignment(displayTitle, selectedSubject?.label ?? subject);
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : "Không thể giao bài. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return handleFinish;
}
