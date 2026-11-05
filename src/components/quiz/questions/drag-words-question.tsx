import Box from "@mui/material/Box";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import type { ChangeEvent } from "react";

import { QuestionBodyWithImage } from "@/components/quiz/questions/shared";
import type { QuestionComponentProps } from "@/components/quiz/questions/types";
import { AppSelect } from "@/components/erg-mui/app-select";
import type { DragWord, DragWordSlot } from "@/domain/quiz/types";

export function DragWordsQuestion({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  result,
  editable = false,
  onQuestionChange,
}: QuestionComponentProps) {
  const wordBank = question.wordBank ?? [];
  const slots = question.wordSlots ?? [];
  const placements = value.dragWordPlacements ?? {};
  const usedWordIds = new Set(Object.values(placements).filter(Boolean));

  function placeWord(wordId: string) {
    if (submitted) return;

    const emptySlot = slots.find((slot) => !placements[slot.id]);
    if (!emptySlot) return;

    onChange({
      dragWordPlacements: {
        ...placements,
        [emptySlot.id]: wordId,
      },
    });
  }

  function clearSlot(slotId: string) {
    if (submitted) return;

    const nextPlacements = { ...placements };
    delete nextPlacements[slotId];
    onChange({ dragWordPlacements: nextPlacements });
  }

  function emitWordBank(nextWordBank: DragWord[], nextSlots: DragWordSlot[] = slots) {
    onQuestionChange?.({ ...question, wordBank: nextWordBank, wordSlots: nextSlots });
  }

  function emitSlots(nextSlots: DragWordSlot[]) {
    onQuestionChange?.({ ...question, wordSlots: nextSlots });
  }

  function updateWord(wordId: string, patch: Partial<DragWord>) {
    emitWordBank(wordBank.map((word) => (word.id === wordId ? { ...word, ...patch } : word)));
  }

  function addWord() {
    const nextWord = {
      id: createRuntimeId("word"),
      label: createUniqueWordLabel(wordBank),
    };

    emitWordBank([...wordBank, nextWord], slots.length ? slots : [{ id: createRuntimeId("slot"), label: "Blank", correctWordId: nextWord.id }]);
  }

  function removeWord(wordId: string) {
    if (wordBank.length <= 1) return;

    const nextWordBank = wordBank.filter((word) => word.id !== wordId);
    const fallbackWordId = nextWordBank[0]?.id ?? "";
    const nextSlots = slots.map((slot) =>
      slot.correctWordId === wordId ? { ...slot, correctWordId: fallbackWordId } : slot,
    );

    emitWordBank(nextWordBank, nextSlots);
  }

  function updateSlot(slotId: string, patch: Partial<DragWordSlot>) {
    emitSlots(slots.map((slot) => (slot.id === slotId ? { ...slot, ...patch } : slot)));
  }

  function addSlot() {
    emitSlots([
      ...slots,
      {
        id: createRuntimeId("slot"),
        label: `Blank ${slots.length + 1}`,
        correctWordId: wordBank[0]?.id ?? "",
      },
    ]);
  }

  function removeSlot(slotId: string) {
    emitSlots(slots.filter((slot) => slot.id !== slotId));
  }

  if (editable && onQuestionChange) {
    return (
      <QuestionBodyWithImage question={question}>
        <Box className="quiz-answer-region-wide" sx={{ display: "grid", gap: { xs: 3.5, lg: 4 } }}>
          <Box sx={sentencePanelSx}>
            <Box sx={panelHeaderSx}>
              <Box sx={panelTitleSx}>Fill statement</Box>
              <Box sx={accentBarSx} />
            </Box>
            <Box sx={sentenceBoxSx}>
              {slots.map((slot, index) => {
                const selectableWords = normalizeEditableWordBank(wordBank, slot.correctWordId);
                const correctWord = selectableWords.find((word) => word.id === slot.correctWordId);

                return (
                  <Box key={slot.id} component="span" sx={{ alignItems: "center", display: "inline-flex", flexWrap: "wrap", gap: 1, verticalAlign: "middle" }}>
                    {index > 0 ? <span aria-hidden="true">&nbsp;</span> : null}
                    <Box
                      component="input"
                      className="quiz-runtime-edit-input"
                      value={slot.label}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => updateSlot(slot.id, { label: event.target.value })}
                      aria-label={`Slot ${index + 1}`}
                      sx={{ display: "inline-block", fontSize: "var(--quiz-readable-size-lg)", fontWeight: "fontWeightMedium", maxWidth: "min(520px, 100%)", minWidth: 256 }}
                    />
                    <AppSelect
                      aria-label={`Correct word ${index + 1}`}
                      style={{ margin: "8px 4px", minWidth: 208 }}
                      value={slot.correctWordId || selectableWords[0]?.id || ""}
                      onChange={(event) => updateSlot(slot.id, { correctWordId: event.target.value })}
                    >
                      {selectableWords.map((word) => (
                        <option key={word.id} value={word.id}>
                          {word.label}
                        </option>
                      ))}
                    </AppSelect>
                    <Box component="span" sx={{ color: "text.disabled", typography: "body2" }}>({correctWord?.label ?? "empty"})</Box>
                    {slots.length > 1 ? (
                      <Box component="button" type="button" className="quiz-runtime-edit-remove" onClick={() => removeSlot(slot.id)}>
                        Remove blank
                      </Box>
                    ) : null}
                  </Box>
                );
              })}
            </Box>
            <Box component="button" type="button" className="quiz-runtime-edit-add" onClick={addSlot} sx={{ mt: 2.5 }}>
              Add blank
            </Box>
          </Box>

          <Box sx={wordBankPanelSx}>
            <Box sx={{ ...panelHeaderSx, mb: 2.5, gap: 2 }}>
              <Box>
                <Box sx={panelTitleSx}>Word bank</Box>
                <Box sx={panelHintSx}>Words students can place into blanks.</Box>
              </Box>
              <Box component="span" sx={countPillSx}>{wordBank.length} words</Box>
            </Box>
            <Box sx={{ ...wordTraySx, position: "relative", zIndex: 2 }}>
              {wordBank.map((word) => (
                <Box
                  key={word.id}
                  sx={{
                    alignItems: "center",
                    background: "linear-gradient(180deg, #ffffff, #f8f9ff)",
                    border: "1px solid rgba(0,0,136,0.22)",
                    borderRadius: 1.5,
                    boxShadow: 1,
                    color: "#000088",
                    display: "inline-flex",
                    fontSize: "var(--quiz-control-text-size)",
                    fontWeight: "fontWeightBold",
                    gap: 1,
                    justifyContent: "center",
                    minHeight: "calc(var(--quiz-control-height) + 6px)",
                    minWidth: 160,
                    px: 2.5,
                    textAlign: "center",
                  }}
                >
                  <Box
                    component="input"
                    className="quiz-runtime-edit-input"
                    value={word.label}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => updateWord(word.id, { label: event.target.value })}
                    aria-label={`Word ${wordBank.findIndex((item) => item.id === word.id) + 1}`}
                    sx={{ minWidth: 0, textAlign: "center" }}
                  />
                  {wordBank.length > 1 ? (
                    <Box component="button" type="button" className="quiz-runtime-edit-remove" onClick={() => removeWord(word.id)}>
                      Remove
                    </Box>
                  ) : null}
                </Box>
              ))}
              <Box component="button" type="button" className="quiz-runtime-edit-add" onClick={addWord}>
                Add word
              </Box>
            </Box>
          </Box>
        </Box>
      </QuestionBodyWithImage>
    );
  }

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region-wide" sx={{ display: "grid", gap: { xs: 3.5, lg: 4 } }}>
        <Box sx={sentencePanelSx}>
          <Box sx={panelHeaderSx}>
            <Box sx={panelTitleSx}>Câu điền từ</Box>
            <Box sx={accentBarSx} />
          </Box>
          <Box sx={sentenceBoxSx}>
            {slots.map((slot, index) => {
              const selectedWordId = placements[slot.id];
              const selectedWord = wordBank.find((word) => word.id === selectedWordId);
              const correctWordId = result?.correctDragWordPlacements?.[slot.id] ?? slot.correctWordId;
              const correctWord = wordBank.find((word) => word.id === correctWordId);
              const isCorrect = reviewMode && selectedWordId === correctWordId;

              return (
                <span key={slot.id}>
                  {index > 0 ? " " : null}
                  {slot.label}
                  <Box
                    component="button"
                    type="button"
                    disabled={submitted && !reviewMode}
                    onClick={() => clearSlot(slot.id)}
                    sx={{
                      alignItems: "center",
                      backgroundColor: selectedWord ? "#ffffff" : "rgba(0,0,136,0.055)",
                      border: "1px",
                      borderColor: isCorrect ? "#78b816" : reviewMode ? "#ef6b5f" : "var(--quiz-canvas-border)",
                      borderRadius: 1.5,
                      borderStyle: selectedWord ? "solid" : "dashed",
                      boxShadow: 1,
                      color: isCorrect ? "#66a80f" : reviewMode ? "#df4f43" : selectedWord ? "#000088" : "text.secondary",
                      cursor: "pointer",
                      display: "inline-flex",
                      fontSize: "var(--quiz-control-text-size)",
                      fontWeight: "fontWeightBold",
                      justifyContent: "center",
                      mx: 1.5,
                      my: 1,
                      minHeight: "var(--quiz-control-height)",
                      minWidth: 208,
                      px: 3.5,
                      textAlign: "center",
                      transition: "transform 150ms ease",
                      verticalAlign: "middle",
                      "&:hover": { transform: "translateY(-2px)" },
                      "&:disabled": { cursor: "default" },
                      "&:disabled:hover": { transform: "none" },
                    }}
                  >
                    {selectedWord?.label ?? "......"}
                  </Box>
                  {reviewMode && !isCorrect ? (
                    <Box component="span" sx={{ color: "success.dark", fontWeight: "fontWeightMedium", typography: "body2" }}>({correctWord?.label})</Box>
                  ) : null}
                </span>
              );
            })}
          </Box>
        </Box>

        <Box sx={wordBankPanelSx}>
          <Box sx={{ ...panelHeaderSx, mb: 2.5, gap: 2 }}>
            <Box>
              <Box sx={panelTitleSx}>Ngân hàng từ</Box>
              <Box sx={panelHintSx}>Chọn từ phù hợp để đưa vào chỗ trống.</Box>
            </Box>
            <Box component="span" sx={countPillSx}>{usedWordIds.size}/{wordBank.length} đã dùng</Box>
          </Box>
          <Box sx={wordTraySx}>
            {wordBank.map((word) => {
              const used = usedWordIds.has(word.id);

              return (
                <Box
                  key={word.id}
                  component="button"
                  type="button"
                  disabled={submitted || used}
                  onClick={() => placeWord(word.id)}
                  sx={{
                    alignItems: "center",
                    background: used ? "rgba(34,197,94,0.10)" : "linear-gradient(180deg, #ffffff, #f8f9ff)",
                    border: "1px solid",
                    borderColor: used ? "rgba(34,197,94,0.28)" : "rgba(0,0,136,0.22)",
                    borderRadius: 1.5,
                    boxShadow: 1,
                    color: used ? "#118D57" : "#000088",
                    cursor: "pointer",
                    display: "inline-flex",
                    fontSize: "var(--quiz-control-text-size)",
                    fontWeight: "fontWeightBold",
                    gap: 1,
                    justifyContent: "center",
                    minHeight: "calc(var(--quiz-control-height) + 6px)",
                    minWidth: { xs: 128, sm: 160 },
                    opacity: used ? 0.82 : 1,
                    px: { xs: 4, sm: 5 },
                    textAlign: "center",
                    transition: "transform 150ms ease, box-shadow 150ms ease",
                    "&:hover": { boxShadow: "0 14px 28px rgba(0,0,136,0.10)", transform: "translateY(-2px)" },
                    "&:disabled": { cursor: "default" },
                    "&:disabled:hover": { transform: "none" },
                  }}
                >
                  {used ? <CheckCircleIcon fontSize="small" /> : null}
                  {word.label}
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>
    </QuestionBodyWithImage>
  );
}

const panelBaseSx = {
  border: "1px solid rgba(0,0,136,0.12)",
  borderRadius: "20px",
  p: { xs: 3, sm: 3.5 },
} as const;

const sentencePanelSx = {
  ...panelBaseSx,
  background: "linear-gradient(180deg,rgba(255,255,255,0.96),rgba(247,248,255,0.86))",
  boxShadow: "0 18px 38px rgba(0,0,136,0.08)",
} as const;

const wordBankPanelSx = {
  ...panelBaseSx,
  background: "linear-gradient(135deg,rgba(0,0,136,0.06),rgba(255,255,255,0.94) 46%,rgba(232,40,40,0.05))",
  boxShadow: "0 18px 40px rgba(0,0,136,0.08)",
} as const;

const panelHeaderSx = { alignItems: "center", display: "flex", gap: 1.5, justifyContent: "space-between", mb: 2 } as const;

const panelTitleSx = { color: "#000088", fontWeight: "fontWeightBold", letterSpacing: "0.02em", textTransform: "uppercase", typography: "body2" } as const;

const panelHintSx = { color: "text.secondary", fontWeight: "fontWeightMedium", typography: "caption" } as const;

const accentBarSx = { bgcolor: "#e82828", borderRadius: 9999, height: 6, width: 96 } as const;

const sentenceBoxSx = {
  bgcolor: "common.white",
  border: "1px solid rgba(0,0,136,0.10)",
  borderRadius: 2,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 10px 28px rgba(23,32,51,0.05)",
  color: "#172033",
  fontSize: "var(--quiz-readable-size-lg)",
  fontWeight: "fontWeightMedium",
  lineHeight: 2.6,
  px: { xs: 3, sm: 4 },
  py: { xs: 3.5, sm: 4 },
} as const;

const countPillSx = {
  bgcolor: "common.white",
  border: "1px solid rgba(34,197,94,0.18)",
  borderRadius: 9999,
  boxShadow: 1,
  color: "#118D57",
  fontWeight: "fontWeightBold",
  px: 2,
  py: 1,
  typography: "body2",
} as const;

const wordTraySx = {
  bgcolor: "rgba(255,255,255,0.78)",
  border: "1px solid rgba(255,255,255,0.8)",
  borderRadius: 2,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.88)",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
  p: { xs: 2.5, sm: 3 },
} as const;

function createRuntimeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 1000)}`;
}

function normalizeEditableWordBank(wordBank: DragWord[], correctWordId: string) {
  if (!correctWordId || wordBank.some((word) => word.id === correctWordId)) {
    return wordBank;
  }

  return [
    ...wordBank,
    {
      id: correctWordId,
      label: correctWordId,
    },
  ];
}

function createUniqueWordLabel(wordBank: DragWord[]) {
  let index = wordBank.length + 1;
  let nextLabel = `Word ${index}`;
  const labels = new Set(wordBank.map((word) => word.label));

  while (labels.has(nextLabel)) {
    index += 1;
    nextLabel = `Word ${index}`;
  }

  return nextLabel;
}
