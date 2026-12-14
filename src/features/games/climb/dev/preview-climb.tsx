// DEV ONLY: /student/games/preview?game=climb plays the climb game against a fixed question list and simulated
// classmates, without a socket or backend (answers are graded in the browser). Reached through a dynamic import
// behind import.meta.env.DEV, so it is not in production builds. ?start=<n> opens it n steps up, ?screen=summit at the top.
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { scoreQuestion } from "@/domain/quiz/quiz";
import type { AnswerResult, Question } from "@/domain/quiz/types";
import { ClimbRoomView } from "@/features/games/climb/climb-room";
import { gradeAnswer, initialClimbState, nextQuestion, startClimb, type Climber, type ClimbState } from "@/features/games/climb/climb-model";
import { CLIMBERS } from "@/features/games/climb/climbers";
import { studentPath } from "@/platform/workspaces/workspace-paths";

const feedback = { correct: "", incorrect: "", partial: "" };
const single = (id: string, title: string, labels: string[], right: number): Question => ({ id, kind: "single_choice", points: 1, feedback, title, choices: labels.map((label, index) => ({ id: `${id}-${index}`, label, correct: index === right })) });
const truth = (id: string, title: string, right: boolean): Question => ({ id, kind: "true_false", points: 1, feedback, title, choices: [{ id: `${id}-t`, label: "Đúng", correct: right }, { id: `${id}-f`, label: "Sai", correct: !right }] });

const QUESTIONS: Question[] = [
  single("q1", "Phần mở rộng nào sau đây là của một tệp hình ảnh?", [".docx", ".png", ".mp3", ".xlsx"], 1),
  truth("q2", "Khi xóa một tệp khỏi USB, tệp đó được chuyển vào Thùng rác của máy tính.", false),
  single("q3", "Tổ hợp phím nào dùng để sao chép tệp đang chọn trên Windows?", ["Ctrl + V", "Ctrl + X", "Ctrl + C", "Ctrl + Z"], 2),
  single("q4", "Đơn vị nhỏ nhất để lưu thông tin trong máy tính là gì?", ["Byte", "Bit", "Kilobyte", "Megabyte"], 1),
  truth("q5", "RAM là bộ nhớ tạm thời: dữ liệu trong RAM mất đi khi tắt máy.", true),
  { id: "q6", kind: "multiple_response", points: 1, feedback, title: "Những thiết bị nào sau đây là thiết bị vào?", choices: ["Bàn phím", "Màn hình", "Chuột", "Máy in"].map((label, index) => ({ id: `q6-${index}`, label, correct: index === 0 || index === 2 })) },
  single("q7", "Ứng dụng nào dùng để mở tệp .xlsx?", ["Microsoft Word", "Microsoft Excel", "Microsoft PowerPoint", "Paint"], 1),
  single("q8", "1 GB bằng bao nhiêu MB?", ["100", "1 000", "1 024", "2 048"], 2),
  truth("q9", "Tổ hợp phím Ctrl + S dùng để lưu tệp đang mở.", true),
  single("q10", "Thiết bị nào sau đây dùng để lưu trữ dữ liệu lâu dài?", ["RAM", "CPU", "Ổ cứng", "Màn hình"], 2),
];

const NAMES = ["Hoàng Bảo", "Thu Khánh", "Gia Huy", "Phương Linh", "Đức Trí", "Vân Hà", "Khánh Ly", "Quốc An", "Bảo Ngọc", "Tuấn Kiệt", "Minh Thư"];
const BOT_TICK_MS = 4000;

export default function PreviewClimb() {
  const navigate = useNavigate();
  const [state, setState] = useState<ClimbState>(() => {
    const params = new URLSearchParams(window.location.search);
    const first = initialClimbState(QUESTIONS.map((question) => question.id));
    const steps = params.get("screen") === "summit" ? QUESTIONS.length : Math.min(QUESTIONS.length - 1, Number(params.get("start")) || 0);
    if (!steps) return first;
    let next = startClimb(first, CLIMBERS[0].id);
    for (let i = 0; i < steps; i += 1) next = nextQuestion(gradeAnswer(next, true));
    return next;
  });
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [others, setOthers] = useState<Climber[]>(() => NAMES.map((name, index) => ({ id: `bot-${index}`, name, climberId: CLIMBERS[(index + 1) % CLIMBERS.length].id, altitude: state.altitude ? (index * 3) % QUESTIONS.length : 0 })));

  // Simulated classmates: every few seconds some of them master one more question.
  const climbing = state.phase !== "PICK";
  useEffect(() => {
    if (!climbing) return undefined;
    const timer = window.setInterval(() => {
      setOthers((list) => list.map((other) => (Math.random() < 0.35 ? { ...other, altitude: Math.min(QUESTIONS.length, other.altitude + 1) } : other)));
    }, BOT_TICK_MS);
    return () => window.clearInterval(timer);
  }, [climbing]);

  return (
    <ClimbRoomView
      state={state}
      questions={QUESTIONS}
      result={result}
      playerName="Minh Anh"
      others={others}
      onStart={(climberId) => setState((current) => startClimb(current, climberId))}
      onSubmit={(answer) => {
        const question = QUESTIONS.find((item) => item.id === state.queue[0]);
        if (!question) return;
        const scored = scoreQuestion(question, answer);
        setResult(scored);
        setState((current) => gradeAnswer(current, scored.correct));
      }}
      onNext={() => {
        setResult(null);
        setState(nextQuestion);
      }}
      onLeave={() => { void navigate({ href: studentPath("/games") }); }}
    />
  );
}
