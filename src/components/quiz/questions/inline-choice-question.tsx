import Box from "@mui/material/Box";
import { useEffect, useState, type ChangeEvent } from "react";

import { InlineChoiceSelect, QuestionBodyWithImage } from "@/components/quiz/questions/shared";
import type { QuestionComponentProps } from "@/components/quiz/questions/types";
import { AppSelect } from "@/components/erg-mui/app-select";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePacedStateBatch } from "@/hooks/use-paced-state-batch";
import type { AnswerPayload, InlineBlank } from "@/domain/quiz/types";

export function InlineChoiceQuestion({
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
  const [revealedBlankId, setRevealedBlankId] = useState<string | null>(null);
  const paceStateUpdate = usePacedStateBatch();
  const blanks = question.inlineBlanks ?? [];
  const revealedWrongBlank = reviewMode
    ? question.inlineBlanks?.find((blank) => {
        if (blank.id !== revealedBlankId) {
          return false;
        }

        const selected = value.inlineSelections?.[blank.id];
        const correct = result?.correctInlineSelections?.[blank.id] ?? blank.correctOptionId;
        return selected && selected !== correct;
      })
    : null;
  const revealedWrongCorrectValue = revealedWrongBlank
    ? result?.correctInlineSelections?.[revealedWrongBlank.id] ?? revealedWrongBlank.correctOptionId
    : null;

  useEffect(() => {
    if (!reviewMode || !revealedBlankId) {
      return;
    }

    const revealedBlank = question.inlineBlanks?.find((blank) => blank.id === revealedBlankId);
    const selected = revealedBlank ? value.inlineSelections?.[revealedBlank.id] : null;
    const correct = revealedBlank
      ? result?.correctInlineSelections?.[revealedBlank.id] ?? revealedBlank.correctOptionId
      : null;

    if (!revealedBlank || !selected || selected === correct) {
      paceStateUpdate(() => setRevealedBlankId(null));
    }
  }, [paceStateUpdate, question.inlineBlanks, result?.correctInlineSelections, revealedBlankId, reviewMode, value.inlineSelections]);

  function handleChange(nextValue: AnswerPayload) {
    setRevealedBlankId(null);
    onChange(nextValue);
  }

  function emitBlanks(nextBlanks: InlineBlank[]) {
    onQuestionChange?.({ ...question, inlineBlanks: nextBlanks });
  }

  function updateBlank(blankId: string, patch: Partial<InlineBlank>) {
    emitBlanks(blanks.map((blank) => (blank.id === blankId ? { ...blank, ...patch } : blank)));
  }

  function updateBlankOption(blank: InlineBlank, optionIndex: number, nextOption: string) {
    const previousOption = blank.options[optionIndex] ?? "";
    const nextOptions = blank.options.map((option, index) => (index === optionIndex ? nextOption : option));

    updateBlank(blank.id, {
      options: nextOptions,
      correctOptionId: blank.correctOptionId === previousOption ? nextOption : blank.correctOptionId,
    });
  }

  function addBlankOption(blank: InlineBlank) {
    const nextOption = createUniqueInlineOption(blank.options);
    updateBlank(blank.id, {
      options: [...blank.options, nextOption],
      correctOptionId: blank.correctOptionId || nextOption,
    });
  }

  function removeBlankOption(blank: InlineBlank, optionIndexToRemove: number) {
    if (blank.options.length <= 2) return;

    const optionToRemove = blank.options[optionIndexToRemove] ?? "";
    const nextOptions = blank.options.filter((_, index) => index !== optionIndexToRemove);
    updateBlank(blank.id, {
      options: nextOptions,
      correctOptionId: blank.correctOptionId === optionToRemove ? nextOptions[0] ?? "" : blank.correctOptionId,
    });
  }

  function addBlank() {
    const firstOption = "yes";
    emitBlanks([
      ...blanks,
      {
        id: createInlineBlankId("inline"),
        statement: `Statement ${blanks.length + 1}`,
        options: [firstOption, "no"],
        correctOptionId: firstOption,
        selectPosition: "after",
      },
    ]);
  }

  function removeBlank(blankId: string) {
    emitBlanks(blanks.filter((blank) => blank.id !== blankId));
  }

  const regionSx = { display: "flex", flexDirection: "column", gap: isMobile ? 1.25 : 2.5, position: "relative" } as const;
  const rowCardSx = {
    bgcolor: "common.white",
    border: "1px solid var(--quiz-canvas-border)",
    borderRadius: 1.5,
    boxShadow: 1,
    display: "flex",
    flexDirection: "column",
    gap: isMobile ? 1 : 1.5,
    px: isMobile ? 2 : 3,
    py: isMobile ? 1.5 : 2,
  } as const;
  const statementSx = isMobile
    ? { lineHeight: 1.75, typography: "body1" }
    : { flex: 1, fontSize: "var(--quiz-readable-size-lg)", lineHeight: 1.45, minWidth: 260 };

  if (editable && onQuestionChange) {
    return (
      <QuestionBodyWithImage question={question}>
        <Box className="quiz-answer-region" sx={regionSx}>
          {blanks.map((blank, index) => (
            <Box key={blank.id} sx={rowCardSx}>
              <Box sx={isMobile ? { display: "flex", flexDirection: "column", gap: 1 } : { alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
                {blank.selectPosition !== "after" ? (
                  <EditableInlineChoiceSelect blank={blank} onChange={(correctOptionId) => updateBlank(blank.id, { correctOptionId })} />
                ) : null}
                <Box
                  component="input"
                  className="quiz-runtime-edit-input"
                  value={blank.statement}
                  onChange={(event: ChangeEvent<HTMLInputElement>) => updateBlank(blank.id, { statement: event.target.value })}
                  aria-label={`Statement ${index + 1}`}
                  sx={{ ...statementSx, color: "#174f91", fontWeight: "fontWeightMedium" }}
                />
                {blank.selectPosition === "after" ? (
                  <EditableInlineChoiceSelect blank={blank} onChange={(correctOptionId) => updateBlank(blank.id, { correctOptionId })} />
                ) : null}
              </Box>

              <Box className="quiz-runtime-inline-options" sx={{ alignItems: "center", borderTop: "1px solid", borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1, pt: 1.5, position: "relative", zIndex: 2 }}>
                <AppSelect
                  aria-label="Select position"
                  style={{ minWidth: 132 }}
                  value={blank.selectPosition ?? "before"}
                  onChange={(event) =>
                    updateBlank(blank.id, { selectPosition: event.target.value === "after" ? "after" : "before" })
                  }
                >
                  <option value="before">Select before</option>
                  <option value="after">Select after</option>
                </AppSelect>
                {blank.options.map((option, optionIndex) => (
                  <Box key={`${blank.id}-option-${optionIndex}`} sx={{ alignItems: "center", bgcolor: "action.hover", borderRadius: 1, display: "flex", gap: 0.5, px: 1, py: 0.5 }}>
                    <Box
                      component="input"
                      className="quiz-runtime-edit-input"
                      value={option}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => updateBlankOption(blank, optionIndex, event.target.value)}
                      aria-label={`Option ${optionIndex + 1}`}
                      sx={{ color: "text.primary", fontWeight: "fontWeightMedium", maxWidth: 128, typography: "body2" }}
                    />
                    {blank.options.length > 2 ? (
                      <Box
                        component="button"
                        type="button"
                        className="quiz-runtime-edit-remove"
                        onClick={() => removeBlankOption(blank, optionIndex)}
                      >
                        Remove
                      </Box>
                    ) : null}
                  </Box>
                ))}
                <Box component="button" type="button" className="quiz-runtime-edit-add" onClick={() => addBlankOption(blank)} sx={{ minHeight: 32, px: 1.5, typography: "caption" }}>
                  Add option
                </Box>
                {blanks.length > 1 ? (
                  <Box component="button" type="button" className="quiz-runtime-edit-remove" onClick={() => removeBlank(blank.id)} sx={{ ml: "auto" }}>
                    Remove row
                  </Box>
                ) : null}
              </Box>
            </Box>
          ))}

          <Box component="button" type="button" className="quiz-runtime-edit-add" onClick={addBlank}>
            Add row
          </Box>
        </Box>
      </QuestionBodyWithImage>
    );
  }

  const correctBadgeSx = {
    alignItems: "center",
    bgcolor: "#78b816",
    borderRadius: "50%",
    color: "common.white",
    display: "grid",
    fontWeight: "fontWeightMedium",
    height: isMobile ? 20 : 28,
    placeItems: "center",
    typography: isMobile ? "caption" : "body2",
    width: isMobile ? 20 : 28,
  } as const;

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region" sx={regionSx}>
        {blanks.map((blank) => (
          <Box key={blank.id} sx={rowCardSx}>
            <Box sx={isMobile ? { alignItems: "flex-start", display: "flex", gap: 1 } : { alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
              {blank.selectPosition !== "after" ? (
                <InlineChoiceSelect
                  blank={blank}
                  correctValue={result?.correctInlineSelections?.[blank.id] ?? blank.correctOptionId}
                  reviewMode={reviewMode}
                  submitted={submitted}
                  value={value}
                  onChange={handleChange}
                  onRevealCorrectAnswer={() => setRevealedBlankId(blank.id)}
                />
              ) : null}
              <Box component="span" sx={{ ...statementSx, color: isMobile ? "text.secondary" : "#174f91", fontWeight: isMobile ? undefined : "fontWeightMedium" }}>
                {blank.statement}
              </Box>
              {blank.selectPosition === "after" ? (
                <InlineChoiceSelect
                  blank={blank}
                  correctValue={result?.correctInlineSelections?.[blank.id] ?? blank.correctOptionId}
                  reviewMode={reviewMode}
                  submitted={submitted}
                  value={value}
                  onChange={handleChange}
                  onRevealCorrectAnswer={() => setRevealedBlankId(blank.id)}
                />
              ) : null}
            </Box>
          </Box>
        ))}
        {revealedWrongBlank && revealedWrongCorrectValue ? (
          <Box
            sx={{
              bgcolor: "common.white",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: isMobile ? 1 : 1.5,
              boxShadow: 1,
              ...(isMobile ? { px: 2, py: 1.5 } : { ml: "min(44vw, 520px)", mt: 0.5, px: 3.5, py: 3, width: 244 }),
            }}
          >
            <Box sx={{ color: "text.primary", fontWeight: "fontWeightMedium", typography: isMobile ? "body2" : "h6" }}>Đáp án đúng</Box>
            <Box sx={{ alignItems: "center", color: "text.primary", display: "flex", gap: isMobile ? 1 : 1.5, mt: isMobile ? 1 : 2.5, typography: isMobile ? "body2" : "body1" }}>
              <Box component="span" sx={correctBadgeSx}>
                ✓
              </Box>
              <span>{formatInlineValue(revealedWrongCorrectValue)}</span>
            </Box>
          </Box>
        ) : null}
      </Box>
    </QuestionBodyWithImage>
  );
}

function EditableInlineChoiceSelect({
  blank,
  onChange,
}: {
  blank: InlineBlank;
  onChange: (value: string) => void;
}) {
  const options = normalizeEditableInlineOptions(blank);

  return (
    <AppSelect
      aria-label={blank.statement}
      value={blank.correctOptionId || options[0] || ""}
      onChange={(event) => onChange(event.target.value)}
      style={{
        minWidth: 180,
        borderColor: "var(--quiz-canvas-border)",
        backgroundColor: "var(--quiz-input-bg)",
        color: "var(--quiz-option-text)",
      }}
    >
      {options.map((option, index) => (
        <option key={`${blank.id}-correct-${index}-${option}`} value={option}>
          {formatInlineValue(option)}
        </option>
      ))}
    </AppSelect>
  );
}

function normalizeEditableInlineOptions(blank: InlineBlank) {
  const options = blank.options.filter((option) => option.trim().length > 0);
  if (blank.correctOptionId && !options.includes(blank.correctOptionId)) {
    options.push(blank.correctOptionId);
  }
  return options;
}

function createUniqueInlineOption(options: string[]) {
  let index = options.length + 1;
  let nextOption = `option-${index}`;
  while (options.includes(nextOption)) {
    index += 1;
    nextOption = `option-${index}`;
  }
  return nextOption;
}

function formatInlineValue(value: string) {
  if (value === "yes") {
    return "Có";
  }

  if (value === "no") {
    return "Không";
  }

  return value;
}

function createInlineBlankId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 1000)}`;
}
