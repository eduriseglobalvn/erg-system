import { useState } from "react";

import { JudgementQuestion } from "@/components/quiz/questions/judgement-question";
import type { AnswerPayload, Question } from "@/domain/quiz/types";

const SAMPLE: Question = {
  id: "demo-judgement",
  kind: "judgement_matrix",
  title: "Các nhận định sau về nước đúng hay sai?",
  points: 10,
  feedback: { correct: "", incorrect: "", partial: "" },
  judgementColumns: [
    { id: "col-1", label: "Đúng" },
    { id: "col-2", label: "Sai" },
  ],
  judgementRows: [
    { id: "row-1", label: "Nước sôi ở 100 °C ở áp suất thường." },
    { id: "row-2", label: "Nước đá nặng hơn nước lỏng cùng thể tích." },
    { id: "row-3", label: "Nước là hợp chất của hiđro và oxi." },
  ],
};

export function JudgementMock() {
  const [value, setValue] = useState<AnswerPayload>({ judgementResponses: { "row-1": "col-1" } });
  return <JudgementQuestion question={SAMPLE} value={value} onChange={setValue} />;
}
