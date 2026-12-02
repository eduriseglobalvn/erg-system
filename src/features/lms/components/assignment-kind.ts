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

/** Default kind for the picked packages: Kiểm tra only when every one is a test package (quiz kind "test"/"testing"). */
export function packageAssignmentKind(packageKinds: ReadonlyArray<string | null | undefined>): AssignmentKind {
  const isTest = (k: string | null | undefined) => ["test", "testing"].includes(k?.trim().toLowerCase() ?? "");
  return packageKinds.length > 0 && packageKinds.every(isTest) ? "testing" : "training";
}

/**
 * Same numbering as the server (AssignmentReassignNaming): the 2nd assign of a package to a class renames an
 * untouched first one to "<base> 1" and takes "<base> 2"; later ones take "<base> n+1".
 */
export function reassignNotice(earlierTitles: ReadonlyArray<string | null | undefined>, title: string, className: string) {
  const base = title.trim();
  if (earlierTitles.length === 0 || !base) return null;
  const count = earlierTitles.length;
  // Like the server: a number left by an archived assignment is never reused.
  const numbers = earlierTitles.map((t) => (t ?? "").trim()).filter((t) => t.startsWith(`${base} `)).map((t) => t.slice(base.length + 1));
  const next = Math.max(count, ...numbers.filter((n) => /^[0-9]{1,6}$/.test(n)).map(Number)) + 1;
  const nextTitle = `${base} ${next}`;
  const renamesFirst = count === 1 && (earlierTitles[0] ?? "").trim() === base;
  const lines = [`Lần giao này sẽ là một bài riêng, tên ${nextTitle}.`];
  if (renamesFirst) lines.push(`Bài đã giao trước đổi tên thành ${base} 1.`);
  lines.push(
    count === 1
      ? `Điểm và lượt làm của hai bài tách riêng, học sinh đã làm bài 1 vẫn phải làm bài ${next}.`
      : `Điểm và lượt làm của các bài tách riêng, học sinh đã làm bài trước vẫn phải làm bài ${next}.`,
  );
  return {
    heading: `Gói này đã giao cho lớp ${className} ${count === 1 ? "một" : count} lần`,
    body: lines.join(" "),
    nextTitle,
  };
}
