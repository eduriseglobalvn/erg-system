import { formatDateVi, formatTimeVi } from "@/domain/formatters/format-date";
import {
  resolveAssignHomeworkGradeStudentIds,
  type AssignHomeworkGroupOption,
} from "@/features/lms/components/assign-homework-student-utils";

export type AssignmentRecipientInput = {
  recipientMode: "class" | "group" | "students";
  classId?: string | null;
  groupId?: string | null;
  studentIds?: string[];
};

/** The three ways to pick who receives an assignment, in the order of the tabs. */
export const ASSIGN_TARGETS: ReadonlyArray<{ label: string; value: "class" | "grade" | "group" }> = [
  { label: "Theo lớp", value: "class" },
  { label: "Theo khối", value: "grade" },
  { label: "Theo nhóm", value: "group" },
];

export function buildAssignmentRecipientInput({
  assignmentClassId,
  assignmentGroups,
  classStudentIds,
  gradeStudentIdsByClass,
  selectedAssignmentGroupIds,
  selectedGradeClassIds,
  selectedGradeStudentIdsByClass,
  selectedGroupStudentIdsByGroup,
  selectedStudentIds,
  targetType,
}: {
  assignmentClassId?: string;
  assignmentGroups: AssignHomeworkGroupOption[];
  /** Every student of the chosen class; when all are picked the assignment is sent to the class itself. */
  classStudentIds?: string[];
  gradeStudentIdsByClass: Record<string, string[]>;
  selectedAssignmentGroupIds: Set<string>;
  selectedGradeClassIds: Set<string>;
  selectedGradeStudentIdsByClass: Record<string, string[]>;
  selectedGroupStudentIdsByGroup: Record<string, string[]>;
  selectedStudentIds: Set<string>;
  targetType: "grade" | "class" | "group";
}): AssignmentRecipientInput {
  if (targetType === "class") {
    // Whole class stays a class assignment, so students who join later still receive it (BUG-X-005).
    const wholeClass = Boolean(classStudentIds?.length) && classStudentIds!.every((id) => selectedStudentIds.has(id));
    return selectedStudentIds.size > 0 && !wholeClass
      ? {
          classId: assignmentClassId,
          recipientMode: "students",
          studentIds: Array.from(selectedStudentIds),
        }
      : {
          classId: assignmentClassId,
          recipientMode: "class",
        };
  }

  if (targetType === "group") {
    const groupIds = Array.from(selectedAssignmentGroupIds);
    const explicitStudentIds = uniqueValues(groupIds.flatMap((groupId) => selectedGroupStudentIdsByGroup[groupId] ?? []));
    if (groupIds.length === 1 && explicitStudentIds.length === 0) {
      return {
        groupId: groupIds[0],
        recipientMode: "group",
      };
    }
    const allGroupStudentIds = explicitStudentIds.length
      ? explicitStudentIds
      : uniqueValues(groupIds.flatMap((groupId) => assignmentGroups.find((group) => group.id === groupId)?.studentIds ?? []));
    return {
      recipientMode: "students",
      studentIds: allGroupStudentIds,
    };
  }

  const selectedGradeStudentIds = uniqueValues(
    resolveAssignHomeworkGradeStudentIds(
      selectedGradeClassIds,
      selectedGradeStudentIdsByClass,
      gradeStudentIdsByClass,
    ),
  );
  return {
    recipientMode: "students",
    studentIds: selectedGradeStudentIds,
  };
}

export function parseAssignDateTime(value: string) {
  const trimmed = value.trim();
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/.exec(trimmed);
  if (!match) {
    const fallback = new Date(trimmed);
    return Number.isNaN(fallback.getTime()) ? null : fallback.toISOString();
  }
  const [, day, month, year, hour = "0", minute = "0", second = "0"] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Students are locked out until the start (issue #132), so the form says so while it is still ahead. */
export function futureStartHint(value: string, now = Date.now()): string {
  const iso = parseAssignDateTime(value);
  if (!iso || Date.parse(iso) <= now + 60_000) return "";
  return `Học sinh chỉ làm được từ ${formatTimeVi(iso)} ${formatDateVi(iso)}. Muốn làm ngay thì chọn giờ hiện tại.`;
}

/** Why this open/due pair cannot be assigned; "" when it can. */
export function assignScheduleError(startDate: string, endDate: string, now = Date.now()): string {
  const due = parseAssignDateTime(endDate);
  if (!due) return "";
  if (Date.parse(due) <= now) return "Hạn nộp đã qua. Hãy chọn hạn nộp trong tương lai.";
  const start = parseAssignDateTime(startDate);
  return start && Date.parse(start) >= Date.parse(due) ? "Giờ mở bài phải trước hạn nộp." : "";
}

/** A fresh value per opened assign form, mixed into the idempotency key (see createAssignmentIdempotencyKey). */
export function createAssignFormNonce() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createAssignmentIdempotencyKey({
  dueAt,
  formNonce,
  quizIds,
  recipient,
  startAt,
  supplementary,
  title,
}: {
  dueAt: string;
  /**
   * Without it, assigning the same package to the same class twice with the same title and dates hashed to the
   * same key, so the server replayed the old assignment and students' work landed on it as one more attempt.
   */
  formNonce: string;
  quizIds: string[];
  recipient: AssignmentRecipientInput;
  startAt: string;
  supplementary?: boolean;
  title: string;
}) {
  // Recipients are part of the key: the same quiz/dates/title sent to a second group is a new assignment, not a replay.
  const recipientPart = [
    recipient.recipientMode,
    recipient.classId ?? "",
    recipient.groupId ?? "",
    (recipient.studentIds ?? []).slice().sort().join(","),
  ].join("/");
  // The server stores this key as the sync operationId (max 128 chars), so the raw quiz ids cannot go in.
  const fingerprint = cyrb53Hex(`${quizIds.slice().sort().join(",")}|${startAt}|${dueAt}|${title}|${recipientPart}|${formNonce}${supplementary ? "|supplementary" : ""}`);
  return `assign:${slugPart(title).slice(0, 40)}:${fingerprint}`;
}

/** cyrb53: a 53-bit string hash; the same assignment always gives the same key, so a retry stays idempotent. */
function cyrb53Hex(text: string): string {
  let h1 = 3735928559;
  let h2 = 1103547991;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

function slugPart(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "untitled";
}

function uniqueValues(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}
