// DEV ONLY: questions of the trial climb. A real room gets them from the quiz the teacher picked.
import type { Question } from "@/domain/quiz/types";

type SampleQuestion = { id: string; title: string; choices: readonly string[]; right: number };

const TRUE_FALSE = ["Đúng", "Sai"] as const;

const SAMPLES: readonly SampleQuestion[] = [
  { id: "q1", title: "Tổ hợp phím nào dùng để sao chép tệp đang chọn trên Windows?", choices: ["Ctrl + V", "Ctrl + X", "Ctrl + C", "Ctrl + Z"], right: 2 },
  { id: "q2", title: "Khi xóa một tệp khỏi USB, tệp đó được chuyển vào Thùng rác của máy tính.", choices: TRUE_FALSE, right: 1 },
  { id: "q3", title: "Phần mở rộng nào sau đây là của một tệp hình ảnh?", choices: [".docx", ".png", ".mp3", ".xlsx"], right: 1 },
  { id: "q4", title: "Đơn vị nhỏ nhất để lưu thông tin trong máy tính là gì?", choices: ["Byte", "Bit", "Kilobyte", "Megabyte"], right: 1 },
  { id: "q5", title: "Dữ liệu trong RAM mất đi khi tắt máy.", choices: TRUE_FALSE, right: 0 },
  { id: "q6", title: "Ứng dụng nào dùng để mở tệp .xlsx?", choices: ["Microsoft Word", "Microsoft Excel", "Microsoft PowerPoint", "Paint"], right: 1 },
  { id: "q7", title: "1 GB bằng bao nhiêu MB?", choices: ["100", "1 000", "1 024", "2 048"], right: 2 },
  { id: "q8", title: "Tổ hợp phím Ctrl + S dùng để lưu tệp đang mở.", choices: TRUE_FALSE, right: 0 },
  { id: "q9", title: "Thiết bị nào sau đây dùng để lưu trữ dữ liệu lâu dài?", choices: ["RAM", "CPU", "Ổ cứng", "Màn hình"], right: 2 },
];

/** The samples as the LMS stores them, so the trial asks in the real homework player. */
export const SAMPLE_QUESTIONS: readonly Question[] = SAMPLES.map(({ id, title, choices, right }) => ({
  id, title, points: 1, kind: choices === TRUE_FALSE ? "true_false" : "single_choice",
  choices: choices.map((label, index) => ({ id: String(index), label, correct: index === right })),
  feedback: { correct: "", incorrect: "", partial: "" },
}) as unknown as Question);
