/** Owner rule 02/12/2026: the teacher picks the kind; it decides attempts, feedback timing and the counted score. */
export type AssignmentKind = "training" | "testing";

export const ASSIGNMENT_KIND_OPTIONS: ReadonlyArray<{ value: AssignmentKind; label: string; description: string }> = [
  {
    value: "training",
    label: "Luyện tập",
    description: "Học sinh làm lại bao nhiêu lần cũng được. Làm câu nào biết đúng sai ngay câu đó. Bảng điểm lấy điểm cao nhất, có ghi thêm điểm gần nhất.",
  },
  {
    value: "testing",
    label: "Kiểm tra",
    description: "Mỗi học sinh chỉ làm 1 lần. Nộp bài xong mới biết kết quả. Rớt mạng hay tắt máy giữa chừng thì vào làm tiếp đúng lượt đó.",
  },
];

export const DURATION_HINT = "Chỉ áp dụng cho bài Kiểm tra. Để trống nếu không giới hạn.";

/** Anything the server did not mark as testing behaves as training (the server default). */
export function assignmentKindOf(kind?: string | null): AssignmentKind {
  return kind?.trim().toLowerCase() === "testing" ? "testing" : "training";
}

export const assignmentKindLabel = (kind?: string | null) => (assignmentKindOf(kind) === "testing" ? "Kiểm tra" : "Luyện tập");

/** Default kind for the picked packages: Kiểm tra only when every one is a test package (quiz kind "test"/"testing"). */
export function packageAssignmentKind(packageKinds: ReadonlyArray<string | null | undefined>): AssignmentKind {
  const isTest = (k: string | null | undefined) => ["test", "testing"].includes(k?.trim().toLowerCase() ?? "");
  return packageKinds.length > 0 && packageKinds.every(isTest) ? "testing" : "training";
}

/** Most identical copies one create may make (server: LmsAssignmentCommandService.MAX_COPIES). */
export const MAX_ASSIGN_COPIES = 20;
export const COPIES_HINT = "Tên bài lấy theo chủ đề; giao nhiều lần thành Chủ đề (1), (2)...";

/** The "Số lần giao" input to a whole number of copies within 1..MAX_ASSIGN_COPIES. */
export function clampCopies(value: string) {
  return Math.min(MAX_ASSIGN_COPIES, Math.max(1, Math.round(Number(value)) || 1));
}

/** Server numbering preview (same rule as the create): `nextTitle` is null while the class has none of the topic. */
export type ReassignPreview = { earlierCount: number; nextTitle?: string | null; firstRenamedTo?: string | null };

/** The notice above the form when the class already has the topic; numbers come from the server (AssignmentReassignNaming). */
export function reassignNotice(preview: ReassignPreview | null | undefined, className: string) {
  if (!preview || preview.earlierCount === 0 || !preview.nextTitle) return null;
  const count = preview.earlierCount;
  const nextTitle = preview.nextTitle;
  const next = /\((\d+)\)$/.exec(nextTitle)?.[1] ?? nextTitle;
  const lines = [`Lần giao này sẽ là một bài riêng, tên ${nextTitle}.`];
  if (preview.firstRenamedTo) lines.push(`Bài đã giao trước đổi tên thành ${preview.firstRenamedTo}.`);
  lines.push(
    count === 1
      ? `Điểm và lượt làm của hai bài tách riêng, học sinh đã làm bài trước vẫn phải làm bài ${next}.`
      : `Điểm và lượt làm của các bài tách riêng, học sinh đã làm bài trước vẫn phải làm bài ${next}.`,
  );
  return {
    heading: `Chủ đề này đã giao cho lớp ${className} ${count === 1 ? "một" : count} lần`,
    body: lines.join(" "),
    nextTitle,
  };
}
