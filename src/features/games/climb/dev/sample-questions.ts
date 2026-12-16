// DEV ONLY: questions of the trial climb. A real room gets them from the quiz the teacher picked.
import type { Question } from "@/domain/quiz/types";

const base = { points: 1, feedback: { correct: "", incorrect: "", partial: "" } };

const choice = (id: string, title: string, labels: string[], right: number[], kind: Question["kind"] = "single_choice"): Question => ({
  ...base,
  id,
  kind,
  title,
  choices: labels.map((label, index) => ({ id: `${id}-${index}`, label, correct: right.includes(index) })),
});
const truth = (id: string, title: string, right: boolean) => choice(id, title, ["Đúng", "Sai"], [right ? 0 : 1], "true_false");

export const SAMPLE_QUESTIONS: readonly Question[] = [
  choice("q1", "Phần mở rộng nào sau đây là của một tệp hình ảnh?", [".docx", ".png", ".mp3", ".xlsx"], [1]),
  truth("q2", "Khi xóa một tệp khỏi USB, tệp đó được chuyển vào Thùng rác của máy tính.", false),
  choice("q3", "Tổ hợp phím nào dùng để sao chép tệp đang chọn trên Windows?", ["Ctrl + V", "Ctrl + X", "Ctrl + C", "Ctrl + Z"], [2]),
  choice("q4", "Đơn vị nhỏ nhất để lưu thông tin trong máy tính là gì?", ["Byte", "Bit", "Kilobyte", "Megabyte"], [1]),
  truth("q5", "RAM là bộ nhớ tạm thời: dữ liệu trong RAM mất đi khi tắt máy.", true),
  choice("q6", "Những thiết bị nào sau đây là thiết bị vào?", ["Bàn phím", "Màn hình", "Chuột", "Máy in"], [0, 2], "multiple_response"),
  choice("q7", "Ứng dụng nào dùng để mở tệp .xlsx?", ["Microsoft Word", "Microsoft Excel", "Microsoft PowerPoint", "Paint"], [1]),
  choice("q8", "1 GB bằng bao nhiêu MB?", ["100", "1 000", "1 024", "2 048"], [2]),
  truth("q9", "Tổ hợp phím Ctrl + S dùng để lưu tệp đang mở.", true),
  choice("q10", "Thiết bị nào sau đây dùng để lưu trữ dữ liệu lâu dài?", ["RAM", "CPU", "Ổ cứng", "Màn hình"], [2]),
];
