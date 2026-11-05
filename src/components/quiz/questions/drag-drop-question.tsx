import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";

import { QuestionBodyWithImage } from "@/components/quiz/questions/shared";
import type { QuestionComponentProps } from "@/components/quiz/questions/types";
import type { DragDropItem, DropTarget } from "@/domain/quiz/types";

const NAVY = "#000088";
const INK = "#172033";

const regionSx = { display: "grid", gap: { xs: 3.5, lg: 4 } } as const;
const targetGridSx = { display: "grid", gap: 2.5, gridTemplateColumns: { lg: "repeat(2, 1fr)" } } as const;
const targetCardSx = {
  background: "linear-gradient(180deg,rgba(255,255,255,0.96),rgba(247,248,255,0.84))",
  border: "1px dashed rgba(0,0,136,0.20)",
  borderRadius: "20px",
  boxShadow: "0 14px 30px rgba(0,0,136,0.06)",
  minHeight: 192,
  p: { xs: 3, sm: 3.5 },
} as const;
const targetHeaderSx = { alignItems: "center", display: "flex", gap: 1.5, justifyContent: "space-between" } as const;
const targetLabelSx = { color: NAVY, fontWeight: "fontWeightBold", letterSpacing: "0.02em", textTransform: "uppercase", typography: "body2" } as const;
const countChipSx = {
  bgcolor: "background.paper",
  border: "1px solid rgba(0,0,136,0.12)",
  borderRadius: 9999,
  color: "text.secondary",
  fontWeight: "fontWeightBold",
  px: 1.5,
  py: 0.5,
  typography: "caption",
} as const;
const chipListSx = { display: "flex", flexWrap: "wrap", gap: 1.75, mt: 2.5 } as const;
const itemChipSx = {
  bgcolor: "background.paper",
  border: "1px solid rgba(0,0,136,0.12)",
  borderRadius: "12px",
  boxShadow: 1,
  color: NAVY,
  fontSize: "var(--quiz-readable-size)",
  fontWeight: "fontWeightBold",
  px: 2.5,
  py: 1.5,
} as const;
const emptyChipSx = {
  bgcolor: "rgba(255,255,255,0.72)",
  border: "1px dashed rgba(0,0,136,0.14)",
  borderRadius: "12px",
  color: "text.disabled",
  fontSize: "var(--quiz-readable-size)",
  fontWeight: "fontWeightMedium",
  px: 2,
  py: 1.5,
} as const;
const itemsPanelSx = {
  background: "linear-gradient(135deg,rgba(0,0,136,0.055),rgba(255,255,255,0.94) 48%,rgba(232,40,40,0.045))",
  border: "1px solid rgba(0,0,136,0.12)",
  borderRadius: "20px",
  boxShadow: "0 18px 40px rgba(0,0,136,0.07)",
  display: "grid",
  gap: 2.5,
  p: { xs: 2.5, sm: 3 },
} as const;
const itemCardBaseSx = {
  bgcolor: "background.paper",
  borderRadius: "16px",
  boxShadow: "0 12px 28px rgba(0,0,136,0.06)",
  p: { xs: 3, sm: 3.5 },
  transition: "all 0.15s",
} as const;
const itemHeaderSx = { alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" } as const;
const itemLabelSx = { color: INK, fontSize: "var(--quiz-readable-size-lg)", fontWeight: "fontWeightBold" } as const;
const choiceRowSx = { display: "flex", flexWrap: "wrap", gap: 2, mt: 3 } as const;

function choiceButtonSx(selected: boolean): SxProps<Theme> {
  return {
    alignItems: "center",
    bgcolor: selected ? "rgba(0,0,136,0.07)" : "background.paper",
    border: 1,
    borderColor: selected ? NAVY : "rgba(0,0,136,0.14)",
    borderRadius: "12px",
    boxShadow: 1,
    color: selected ? NAVY : "#174f91",
    cursor: "pointer",
    display: "inline-flex",
    fontFamily: "inherit",
    fontSize: "var(--quiz-control-text-size)",
    fontWeight: "fontWeightBold",
    justifyContent: "center",
    minHeight: "var(--quiz-control-height)",
    minWidth: { xs: 128, sm: 160 },
    px: { xs: 4, sm: 5 },
    textAlign: "center",
    transition: "transform 0.15s",
    "&:hover:not(:disabled)": { transform: "translateY(-2px)" },
    "&:disabled": { cursor: "default" },
  };
}

export function DragDropQuestion({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  result,
  editable = false,
  onQuestionChange,
}: QuestionComponentProps) {
  const targets = question.dropTargets ?? [];
  const items = question.dragDropItems ?? [];
  const placements = value.dragDropPlacements ?? {};

  function placeItem(itemId: string, targetId: string) {
    if (submitted) return;

    onChange({
      dragDropPlacements: {
        ...placements,
        [itemId]: targetId,
      },
    });
  }

  function emitTargetsAndItems(nextTargets: DropTarget[], nextItems: DragDropItem[] = items) {
    onQuestionChange?.({ ...question, dropTargets: nextTargets, dragDropItems: nextItems });
  }

  function emitItems(nextItems: DragDropItem[]) {
    onQuestionChange?.({ ...question, dragDropItems: nextItems });
  }

  function updateTarget(targetId: string, patch: Partial<DropTarget>) {
    emitTargetsAndItems(targets.map((target) => (target.id === targetId ? { ...target, ...patch } : target)));
  }

  function addTarget() {
    const nextTarget = {
      id: createRuntimeId("target"),
      label: `Drop target ${targets.length + 1}`,
    };

    emitTargetsAndItems([...targets, nextTarget]);
  }

  function removeTarget(targetId: string) {
    if (targets.length <= 1) return;

    const nextTargets = targets.filter((target) => target.id !== targetId);
    const fallbackTargetId = nextTargets[0]?.id ?? "";
    const nextItems = items.map((item) =>
      item.correctTargetId === targetId ? { ...item, correctTargetId: fallbackTargetId } : item,
    );

    emitTargetsAndItems(nextTargets, nextItems);
  }

  function updateItem(itemId: string, patch: Partial<DragDropItem>) {
    emitItems(items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)));
  }

  function addItem() {
    emitItems([
      ...items,
      {
        id: createRuntimeId("item"),
        label: `Item ${items.length + 1}`,
        correctTargetId: targets[0]?.id ?? "",
      },
    ]);
  }

  function removeItem(itemId: string) {
    emitItems(items.filter((item) => item.id !== itemId));
  }

  if (editable && onQuestionChange) {
    return (
      <QuestionBodyWithImage question={question}>
        <Box className="quiz-answer-region-wide" sx={regionSx}>
          <Box sx={targetGridSx}>
            {targets.map((target) => {
              const assignedItems = items.filter((item) => item.correctTargetId === target.id);

              return (
                <Box key={target.id} sx={targetCardSx}>
                  <Box sx={targetHeaderSx}>
                    <Box
                      component="input"
                      className="quiz-runtime-edit-input"
                      sx={targetLabelSx}
                      value={target.label}
                      onChange={(event) => updateTarget(target.id, { label: event.target.value })}
                      aria-label={target.label}
                    />
                    <Box component="span" sx={countChipSx}>{assignedItems.length}</Box>
                  </Box>
                  <Box sx={chipListSx}>
                    {assignedItems.length ? (
                      assignedItems.map((item) => (
                        <Box component="span" key={item.id} sx={itemChipSx}>
                          {item.label}
                        </Box>
                      ))
                    ) : (
                      <Box component="span" sx={emptyChipSx}>No items yet</Box>
                    )}
                  </Box>
                  {targets.length > 1 ? (
                    <Box component="button" type="button" className="quiz-runtime-edit-remove" sx={{ mt: 2.5 }} onClick={() => removeTarget(target.id)}>
                      Remove target
                    </Box>
                  ) : null}
                </Box>
              );
            })}
            <Box component="button" type="button" className="quiz-runtime-edit-add" sx={{ alignSelf: "start" }} onClick={addTarget}>
              Add target
            </Box>
          </Box>

          <Box sx={itemsPanelSx}>
            {items.map((item) => (
              <Box key={item.id} sx={[itemCardBaseSx, { border: "1px solid rgba(0,0,136,0.12)" }]}>
                <Box sx={itemHeaderSx}>
                  <Box
                    component="input"
                    className="quiz-runtime-edit-input"
                    sx={itemLabelSx}
                    value={item.label}
                    onChange={(event) => updateItem(item.id, { label: event.target.value })}
                    aria-label={item.label}
                  />
                  {items.length > 1 ? (
                    <Box component="button" type="button" className="quiz-runtime-edit-remove" onClick={() => removeItem(item.id)}>
                      Remove
                    </Box>
                  ) : null}
                </Box>
                <Box sx={choiceRowSx}>
                  {targets.map((target) => (
                    <Box
                      component="button"
                      key={target.id}
                      type="button"
                      sx={choiceButtonSx(item.correctTargetId === target.id)}
                      onClick={() => updateItem(item.id, { correctTargetId: target.id })}
                    >
                      {target.label}
                    </Box>
                  ))}
                </Box>
              </Box>
            ))}
            <Box component="button" type="button" className="quiz-runtime-edit-add" onClick={addItem}>
              Add item
            </Box>
          </Box>
        </Box>
      </QuestionBodyWithImage>
    );
  }

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region-wide" sx={regionSx}>
        <Box sx={targetGridSx}>
          {targets.map((target) => {
            const assignedItems = items.filter((item) => placements[item.id] === target.id);

            return (
              <Box key={target.id} sx={targetCardSx}>
                <Box sx={targetHeaderSx}>
                  <Box sx={targetLabelSx}>{target.label}</Box>
                  <Box component="span" sx={countChipSx}>{assignedItems.length}</Box>
                </Box>
                <Box sx={chipListSx}>
                  {assignedItems.length ? (
                    assignedItems.map((item) => (
                      <Box component="span" key={item.id} sx={itemChipSx}>
                        {item.label}
                      </Box>
                    ))
                  ) : (
                    <Box component="span" sx={emptyChipSx}>Chưa có thẻ nào</Box>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>

        <Box sx={itemsPanelSx}>
          {items.map((item) => {
            const selectedTargetId = placements[item.id] ?? "";
            const correctTargetId = result?.correctDragDropPlacements?.[item.id] ?? item.correctTargetId;
            const isCorrect = reviewMode && selectedTargetId === correctTargetId;
            const correctTarget = targets.find((target) => target.id === correctTargetId);

            return (
              <Box
                key={item.id}
                sx={[
                  itemCardBaseSx,
                  { border: 1, borderColor: reviewMode ? (isCorrect ? "success.main" : "error.main") : "rgba(0,0,136,0.12)" },
                ]}
              >
                <Box sx={itemHeaderSx}>
                  <Box component="span" sx={itemLabelSx}>{item.label}</Box>
                  {reviewMode && !isCorrect ? (
                    <Box
                      component="span"
                      sx={{ bgcolor: "success.light", borderRadius: 9999, color: "success.dark", fontWeight: "fontWeightMedium", px: 1.5, py: 0.5, typography: "caption" }}
                    >
                      Đúng: {correctTarget?.label}
                    </Box>
                  ) : null}
                </Box>
                <Box sx={choiceRowSx}>
                  {targets.map((target) => (
                    <Box
                      component="button"
                      key={target.id}
                      type="button"
                      disabled={submitted}
                      sx={choiceButtonSx(selectedTargetId === target.id)}
                      onClick={() => placeItem(item.id, target.id)}
                    >
                      {target.label}
                    </Box>
                  ))}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    </QuestionBodyWithImage>
  );
}

function createRuntimeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 1000)}`;
}
