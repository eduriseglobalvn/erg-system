import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ChangeEvent } from "react";

import { QuestionBodyWithImage } from "@/components/quiz/questions/shared";
import type { QuestionComponentProps } from "@/components/quiz/questions/types";
import { useIsMobile } from "@/hooks/use-mobile";
import type { EssayRubricCriterion, NumericAnswer, TextBlank } from "@/domain/quiz/types";

const successColor = "#118D57";
const dangerColor = "#e82828";
const underlineColor = "#cbd5e1";

const focusRing = { boxShadow: "0 0 0 2px rgba(0,0,139,0.14)" } as const;
const answerGridSx = { display: "grid", gap: 2 } as const;
const numericGridSx = { display: "grid", gap: 2, gridTemplateColumns: { sm: "minmax(0,1fr) 180px" } } as const;
const labelSx: SxProps<Theme> = { color: "text.secondary", typography: "body2", fontWeight: "fontWeightBold" };
const unitBoxSx = {
  bgcolor: "grey.50",
  border: "1px solid",
  borderColor: "divider",
  borderRadius: 1,
  color: "text.secondary",
  fontSize: "var(--quiz-readable-size)",
  fontWeight: "fontWeightBold",
  minHeight: 64,
  px: 2.5,
} as const;
const bigInputSx = (borderColor: string) => ({
  bgcolor: "common.white",
  border: "1px solid",
  borderColor,
  borderRadius: 1,
  color: "var(--quiz-option-text)",
  fontSize: "var(--quiz-readable-size-lg)",
  fontWeight: "fontWeightBold",
  minHeight: 64,
  outline: "none",
  px: 2.5,
  transition: "box-shadow 0.15s",
  "&:focus": focusRing,
  "&:disabled": { cursor: "default" },
});
const underlineInputSx = (borderColor: string, width: string, minHeight: number) => ({
  bgcolor: "transparent",
  border: 0,
  borderBottom: "2px solid",
  borderColor,
  color: "var(--quiz-option-text)",
  maxWidth: "100%",
  minHeight,
  outline: "none",
  pb: 0.5,
  px: 0.5,
  typography: "h6",
  fontWeight: "fontWeightBold",
  width,
  "&:disabled": { cursor: "default" },
});

export function ShortAnswerQuestion(props: QuestionComponentProps) {
  return <TextBlankQuestion {...props} variant="short" />;
}

export function FillBlankQuestion(props: QuestionComponentProps) {
  return <TextBlankQuestion {...props} variant="blank" />;
}

export function NumericQuestion({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  result,
  editable = false,
  onQuestionChange,
}: QuestionComponentProps) {
  const isMobile = useIsMobile();
  const isCorrect = reviewMode && result?.correct;
  const numericAnswer = question.numericAnswer ?? { correctValue: 0, unit: "" };

  function updateNumericAnswer(patch: Partial<NumericAnswer>) {
    onQuestionChange?.({ ...question, numericAnswer: { ...numericAnswer, ...patch } });
  }

  if (editable && onQuestionChange) {
    return (
      <QuestionBodyWithImage question={question}>
        <Box className="quiz-answer-region" sx={numericGridSx}>
          <Box
            component="input"
            type="number"
            value={numericAnswer.correctValue}
            onChange={(event: ChangeEvent<HTMLInputElement>) => updateNumericAnswer({ correctValue: Number(event.target.value) })}
            sx={bigInputSx("var(--quiz-canvas-border)")}
            placeholder="Nhập số"
          />
          <Box
            component="input"
            value={numericAnswer.unit ?? ""}
            onChange={(event: ChangeEvent<HTMLInputElement>) => updateNumericAnswer({ unit: event.target.value })}
            sx={{ ...unitBoxSx, outline: "none", textAlign: "center", "&:focus": focusRing }}
            placeholder="đơn vị"
          />
        </Box>
      </QuestionBodyWithImage>
    );
  }

  if (isMobile) {
    const currentValue = value.numericValue ?? "";
    const inputWidth = `${Math.max(currentValue.length + 2, 5)}ch`;

    return (
      <QuestionBodyWithImage question={question}>
        <Box sx={{ alignItems: "flex-end", display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Box
            component="input"
            type="number"
            value={currentValue}
            disabled={submitted}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onChange({ numericValue: event.target.value })}
            sx={underlineInputSx(isCorrect ? successColor : reviewMode ? dangerColor : underlineColor, inputWidth, 36)}
            placeholder="....."
          />
          <Box component="span" sx={{ color: "text.primary", pb: 0.5, typography: "h6", fontWeight: "fontWeightBold" }}>
            {question.numericAnswer?.unit ?? ""}
          </Box>
        </Box>
        {reviewMode && result?.correctNumericValue ? (
          <Box sx={{ color: successColor, typography: "body2", fontWeight: "fontWeightBold" }}>Đáp án đúng: {result.correctNumericValue}</Box>
        ) : null}
      </QuestionBodyWithImage>
    );
  }

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region" sx={numericGridSx}>
        <Box
          component="input"
          type="number"
          value={value.numericValue ?? ""}
          disabled={submitted}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange({ numericValue: event.target.value })}
          sx={bigInputSx(isCorrect ? successColor : reviewMode ? dangerColor : "var(--quiz-canvas-border)")}
          placeholder="Nhập số"
        />
        <Box sx={{ ...unitBoxSx, display: "grid", placeItems: "center" }}>
          {question.numericAnswer?.unit ?? "đơn vị"}
        </Box>
        {reviewMode && result?.correctNumericValue ? (
          <Box
            sx={{
              bgcolor: "success.light",
              borderRadius: 1,
              color: "success.dark",
              gridColumn: { sm: "span 2" },
              px: 2,
              py: 1.5,
              typography: "body2",
              fontWeight: "fontWeightMedium",
            }}
          >
            Đáp án đúng: {result.correctNumericValue}
          </Box>
        ) : null}
      </Box>
    </QuestionBodyWithImage>
  );
}

const essayAreaSx = {
  bgcolor: "common.white",
  border: "1px solid",
  borderRadius: 1,
  color: "var(--quiz-option-text)",
  fontSize: "var(--quiz-readable-size-lg)",
  fontWeight: "fontWeightMedium",
  lineHeight: 2,
  minHeight: 208,
  outline: "none",
  p: 2.5,
  resize: "vertical",
  width: "100%",
} as const;
const rubricPanelSx = { bgcolor: "common.white", border: "1px solid", borderColor: "divider", borderRadius: 1, p: 2 } as const;
const rubricItemSx = { bgcolor: "grey.50", borderRadius: 1, color: "text.primary", px: 1.5, py: 1, typography: "body2", fontWeight: "fontWeightMedium" } as const;
const rubricGridSx = { display: "grid", gap: 1, gridTemplateColumns: { sm: "repeat(3, minmax(0, 1fr))" }, mt: 1.5 } as const;

export function EssayQuestion({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  editable = false,
  onQuestionChange,
}: QuestionComponentProps) {
  const rubric = question.essayRubric ?? [];

  function updateCriterion(criterionId: string, patch: Partial<EssayRubricCriterion>) {
    onQuestionChange?.({
      ...question,
      essayRubric: rubric.map((item) => (item.id === criterionId ? { ...item, ...patch } : item)),
    });
  }

  function addCriterion() {
    onQuestionChange?.({
      ...question,
      essayRubric: [
        ...rubric,
        {
          id: createRuntimeId("rubric"),
          label: `Criterion ${rubric.length + 1}`,
          points: 1,
        },
      ],
    });
  }

  function removeCriterion(criterionId: string) {
    onQuestionChange?.({
      ...question,
      essayRubric: rubric.filter((item) => item.id !== criterionId),
    });
  }

  if (editable && onQuestionChange) {
    return (
      <QuestionBodyWithImage question={question}>
        <Box className="quiz-answer-region" sx={answerGridSx}>
          <Box
            component="textarea"
            disabled
            sx={{ ...essayAreaSx, borderColor: "var(--quiz-canvas-border)" }}
            placeholder="Học sinh sẽ viết câu trả lời ở đây..."
          />
          <Box sx={rubricPanelSx}>
            <Box sx={labelSx}>Rubric gợi ý</Box>
            <Box sx={rubricGridSx}>
              {rubric.map((item) => (
                <Box key={item.id} sx={{ ...rubricItemSx, display: "grid", gap: 1 }}>
                  <input
                    className="quiz-runtime-edit-input"
                    value={item.label}
                    onChange={(event) => updateCriterion(item.id, { label: event.target.value })}
                  />
                  <input
                    className="quiz-runtime-edit-input"
                    type="number"
                    value={item.points}
                    onChange={(event) => updateCriterion(item.id, { points: Number(event.target.value) })}
                  />
                  <button type="button" className="quiz-runtime-edit-remove" onClick={() => removeCriterion(item.id)}>
                    Remove
                  </button>
                </Box>
              ))}
            </Box>
            <button type="button" className="quiz-runtime-edit-add" style={{ marginTop: 12 }} onClick={addCriterion}>
              Add criterion
            </button>
          </Box>
        </Box>
      </QuestionBodyWithImage>
    );
  }

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region" sx={answerGridSx}>
        <Box
          component="textarea"
          value={value.essayText ?? ""}
          disabled={submitted}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange({ essayText: event.target.value })}
          sx={{ ...essayAreaSx, borderColor: reviewMode ? successColor : "var(--quiz-canvas-border)", "&:focus": focusRing, "&:disabled": { cursor: "default" } }}
          placeholder="Viết câu trả lời của em..."
        />
        <Box sx={rubricPanelSx}>
          <Box sx={labelSx}>Rubric gợi ý</Box>
          <Box sx={rubricGridSx}>
            {(question.essayRubric ?? []).map((item) => (
              <Box key={item.id} sx={rubricItemSx}>
                {item.label}: {item.points}đ
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </QuestionBodyWithImage>
  );
}

function TextBlankQuestion({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  result,
  variant,
  editable = false,
  onQuestionChange,
}: QuestionComponentProps & { variant: "short" | "blank" }) {
  const isMobile = useIsMobile();
  const blanks = question.textBlanks ?? [];

  function updateBlank(blankId: string, patch: Partial<TextBlank>) {
    onQuestionChange?.({
      ...question,
      textBlanks: blanks.map((blank) => (blank.id === blankId ? { ...blank, ...patch } : blank)),
    });
  }

  function addBlank() {
    onQuestionChange?.({
      ...question,
      textBlanks: [
        ...blanks,
        {
          id: createRuntimeId("blank"),
          label: variant === "blank" ? `Blank ${blanks.length + 1}` : `Answer ${blanks.length + 1}`,
          placeholder: "......",
          correctAnswers: [""],
        },
      ],
    });
  }

  function removeBlank(blankId: string) {
    onQuestionChange?.({
      ...question,
      textBlanks: blanks.filter((blank) => blank.id !== blankId),
    });
  }

  const affixSx = isMobile
    ? { color: "text.primary", typography: "h6", fontWeight: "fontWeightBold" }
    : { alignItems: "center", color: "text.primary", display: "inline-flex", fontSize: "var(--quiz-readable-size)", fontWeight: "fontWeightMedium", minHeight: 56 };

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region" sx={{ display: "grid", gap: isMobile ? 1.5 : 2 }}>
        {variant === "blank" && !isMobile ? (
          <Box sx={{ bgcolor: "grey.50", border: "1px solid", borderColor: "divider", borderRadius: 1, color: "text.secondary", lineHeight: 2, p: 2, typography: "body1", fontWeight: "fontWeightMedium" }}>
            Điền từng ô còn trống bên dưới. Hệ thống mock sẽ chấm theo đáp án mẫu đã khai báo.
          </Box>
        ) : null}

        {blanks.map((blank, index) => {
          const currentValue = value.textResponses?.[blank.id] ?? "";
          const correctValue = result?.correctTextResponses?.[blank.id] ?? blank.correctAnswers[0] ?? "";
          const isCorrect = reviewMode && normalizeText(currentValue) === normalizeText(correctValue);
          const mobileWidth = `${Math.max((currentValue || ".....").length + 1, 5)}ch`;
          const stateBorder = isCorrect ? successColor : reviewMode ? dangerColor : null;

          return (
            <Box component="label" key={blank.id} sx={{ display: "grid", gap: isMobile ? 0.75 : 1 }}>
              <Box component="span" sx={labelSx}>
                {variant === "blank" ? `Ô trống ${index + 1}` : blank.label}
              </Box>
              <Box sx={isMobile ? { alignItems: "flex-end", display: "flex", flexWrap: "wrap", columnGap: 1, rowGap: 0.5 } : { alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
                {blank.prefix ? <Box component="span" sx={affixSx}>{blank.prefix}</Box> : null}
                <Box
                  component="input"
                  value={editable ? (blank.correctAnswers[0] ?? "") : currentValue}
                  disabled={submitted && !editable}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    editable && onQuestionChange
                      ? updateBlank(blank.id, { correctAnswers: [event.target.value] })
                      : onChange({
                          textResponses: {
                            ...(value.textResponses ?? {}),
                            [blank.id]: event.target.value,
                          },
                        })
                  }
                  sx={
                    isMobile
                      ? underlineInputSx(stateBorder ?? underlineColor, mobileWidth, 32)
                      : { ...bigInputSx(stateBorder ?? "var(--quiz-canvas-border)"), flex: 1, height: 56, lineHeight: 1, minHeight: 0, minWidth: 220, px: 2, py: 0 }
                  }
                  placeholder={isMobile ? "....." : blank.placeholder ?? "Nhập câu trả lời"}
                />
                {blank.suffix ? <Box component="span" sx={affixSx}>{blank.suffix}</Box> : null}
              </Box>
              {reviewMode ? (
                <Box component="span" sx={{ color: successColor, typography: "body2", fontWeight: "fontWeightBold" }}>Đáp án đúng: {correctValue}</Box>
              ) : null}
              {editable && onQuestionChange && blanks.length > 1 ? (
                <button
                  type="button"
                  className="quiz-runtime-edit-remove"
                  style={{ width: "fit-content" }}
                  onClick={(event) => {
                    event.preventDefault();
                    removeBlank(blank.id);
                  }}
                >
                  Remove blank
                </button>
              ) : null}
            </Box>
          );
        })}
        {editable && onQuestionChange ? (
          <button type="button" className="quiz-runtime-edit-add" onClick={addBlank}>
            Add blank
          </button>
        ) : null}
      </Box>
    </QuestionBodyWithImage>
  );
}

function normalizeText(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("vi-VN")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ");
}

function createRuntimeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 1000)}`;
}
