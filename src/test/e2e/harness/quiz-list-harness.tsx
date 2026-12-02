// Dev-only page for src/test/e2e/quiz-player-grid.spec.ts: renders the real question-list UI with a
// 90-question quiz so the layout can be checked in a browser without a backend. Never imported by app code.
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";

import "@/styles/globals.css";
import "@/index.css";

import { MobileQuestionSheet } from "@/components/quiz/mobile-player-question-sheet";
import { PlayerDesktopLayout } from "@/components/quiz/player-shell-runtime/player-desktop-layout";
import { PlayerQuestionAside } from "@/components/quiz/player-shell-runtime/player-question-aside";
import { buildTakingCells } from "@/components/quiz/player-shell-runtime/player-shell-runtime-helpers";
import { MatchingQuestion } from "@/components/quiz/questions/matching-question";
import { SingleChoiceQuestion } from "@/components/quiz/questions/single-choice-question";
import { QuestionListPanel } from "@/components/quiz/question-list-panel";
import type { QuestionCell } from "@/components/quiz/question-navigator";
import { createInitialAnswer } from "@/domain/quiz/quiz";
import type { Question } from "@/domain/quiz/types";
import ErgMuiProvider from "@/themes/ErgMuiProvider";

const params = new URLSearchParams(window.location.search);
const total = Number(params.get("n") ?? 90);
const current = Number(params.get("current") ?? 60);
const view = params.get("view") ?? "phone";

const answered = new Set(Array.from({ length: Math.min(current, total) }, (_, i) => i).filter((i) => i % 3 !== 0));
const cells = buildTakingCells(total, answered, new Set([5, 12, 61]), current);
const reviewCells: QuestionCell[] = cells.map((cell) => ({
  ...cell,
  state: cell.index % 5 === 0 ? "wrong" : cell.index % 7 === 0 ? "skipped" : "correct",
}));

const noop = () => undefined;
const question = { id: "q1", kind: "single_choice", title: "Câu hỏi mẫu", points: 1 };
const desktopProps = {
  allQuestionsAnswered: false, answeredCount: answered.size, attemptCompleted: false, canvasStyle: {}, cells,
  countdownProps: { active: false, deadlineAt: null, onExpiredChange: noop, session: null }, currentAnswerComplete: true,
  currentIndex: current, footerMessage: "Dùng Câu trước / Câu tiếp để rà soát bài trước khi nộp.", isCurrentQuestionBookmarked: false,
  isFirstQuestion: false, isLastQuestion: false, isTestingMode: true, isTrainingMode: false, lastResult: null, modeBadgeStyle: {},
  playerCardStyle: {}, questionBody: <p>Nội dung câu hỏi</p>, questionBodyRef: { current: null }, questions: cells, readyAttempt: {},
  readyQuestion: question, resultDisplay: { reviewButtonLabel: "Xem lại", passMessage: "Đạt", failMessage: "Chưa đạt" },
  reviewingSubmittedAttempt: false, saveIndicator: <span>Đã lưu 10:42</span>, submitFailed: false, submitted: false, submitting: false,
  onJumpToQuestion: noop, handleRequestSubmit: noop, handleReviewQuiz: noop, handleToggleBookmark: async () => undefined,
  setCurrentIndex: noop, submitCurrentTrainingQuestion: async () => undefined,
};

const LONG_ANSWER = "Đáp án rất dài ".repeat(9).slice(0, 120);
const matchingQuestion: Question = {
  id: "qm", kind: "matching", title: "Ghép", points: 3, feedback: { correct: "", incorrect: "", partial: "" },
  matching: [
    { id: "m1", prompt: "Ctrl + C", response: LONG_ANSWER },
    { id: "m2", prompt: "Ctrl + V", response: "Dán" },
    { id: "m3", prompt: "Ctrl + X", response: "Cắt" },
  ],
};

function MatchingHarness() {
  const [value, setValue] = useState(() => createInitialAnswer(matchingQuestion));
  return (
    <div style={{ padding: 16 }}>
      <MatchingQuestion question={matchingQuestion} value={value} onChange={(next) => setValue((prev) => ({ ...prev, ...next }))} />
      <div style={{ height: 1600 }}>Trang nền cao hơn màn hình</div>
    </div>
  );
}

// view=player&q=choice|choice-long|matching: the full desktop player around a real question, for sizing screenshots.
const choiceQuestion: Question = {
  id: "qc", kind: "single_choice", points: 1, feedback: { correct: "", incorrect: "", partial: "" },
  title: "Trong Microsoft Word, tổ hợp phím nào dùng để lưu tài liệu đang mở?",
  choices: [
    { id: "a", label: "Ctrl + S", correct: true },
    { id: "b", label: "Ctrl + P", correct: false },
    { id: "c", label: "Ctrl + O", correct: false },
    { id: "d", label: "Ctrl + N", correct: false },
  ],
};
const longChoiceQuestion: Question = {
  ...choiceQuestion,
  id: "ql",
  title: "Khi trình bày một báo cáo nhiều trang, cách nào giúp người đọc tìm nhanh từng phần nhất?",
  choices: [
    { id: "a", label: "Tạo mục lục tự động từ các kiểu Heading và cập nhật lại mục lục mỗi khi thêm hoặc bớt phần.", correct: true },
    { id: "b", label: "Gõ tay số trang của từng phần vào trang đầu tiên của báo cáo.", correct: false },
    { id: "c", label: "Đặt tất cả tiêu đề bằng chữ in hoa, cỡ chữ lớn hơn phần nội dung.", correct: false },
    { id: "d", label: "Chèn ngắt trang trước mỗi phần để phần mới luôn bắt đầu ở trang mới.", correct: false },
  ],
};
const playerMatching: Question = {
  ...matchingQuestion,
  title: "Ghép mỗi tổ hợp phím với thao tác tương ứng",
  matching: matchingQuestion.matching?.map((pair, index) => (index === 0 ? { ...pair, response: "Sao chép" } : pair)),
};

function PlayerHarness() {
  const kind = params.get("q") ?? "choice";
  const ready = kind === "matching" ? playerMatching : kind === "choice-long" ? longChoiceQuestion : choiceQuestion;
  const [value, setValue] = useState(() => createInitialAnswer(ready));
  const onChange = (next: Partial<typeof value>) => setValue((prev) => ({ ...prev, ...next }));
  const body = ready.kind === "matching"
    ? <MatchingQuestion question={ready} value={value} onChange={onChange} />
    : <SingleChoiceQuestion question={ready} value={value} onChange={onChange} />;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <div style={{ height: "100vh" }}><PlayerDesktopLayout {...(desktopProps as any)} questionBody={body} quizTitle="Kiểm tra Tin học 7" quizMeta="Tin học 7 · Kiểm tra" readyQuestion={ready} /></div>;
}

function Harness() {
  if (view === "matching") return <MatchingHarness />;
  if (view === "player") return <PlayerHarness />;
  if (view === "web") {
    return (
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "340px 340px", height: 640, padding: 12 }}>
        <PlayerQuestionAside cells={cells} onSelect={() => undefined}>
          <button type="button">Nộp bài</button>
        </PlayerQuestionAside>
        <aside data-testid="review-column" style={{ border: "1px solid #ccc", padding: 16 }}>
          <QuestionListPanel cells={reviewCells} mode="review" onSelect={() => undefined} surface="web" />
        </aside>
      </div>
    );
  }
  if (view === "phone-review") {
    return (
      <div data-testid="review-column" style={{ padding: 16 }}>
        <QuestionListPanel cells={reviewCells} mode="review" onSelect={() => undefined} surface="phone" />
      </div>
    );
  }
  return (
    <div style={{ height: 3000 }}>
      <p>Trang nền cao hơn màn hình, để kiểm tra trang không cuộn khi mở sheet.</p>
      <MobileQuestionSheet cells={cells} onJumpToQuestion={() => undefined} onRequestSubmit={() => undefined} />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErgMuiProvider>
      <Harness />
    </ErgMuiProvider>
  </StrictMode>,
);
