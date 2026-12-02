import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { DndContext, type DragEndEvent } from "@dnd-kit/core";
import { useState } from "react";

import type { Question, SequenceItem } from "@/domain/quiz/types";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { moveChoice } from "./move-choice";
import { readQuizImage } from "./read-quiz-image";
import { SequenceStepRow } from "./sequence-step-row";
import { moveRowBy, newRowId, spreadLines, usePendingFocus, useRowSensors, verticalOnly } from "./sortable-rows";

const MIN_STEPS = 2;

/** Every edit writes the new item order and keeps the grading order identical to it. */
const withItems = (question: Question, sequenceItems: SequenceItem[]): Question =>
  ({ ...question, sequenceItems, sequenceCorrectOrder: sequenceItems.map((i) => i.id) });

export function SequenceAuthoring({ question, onUpdate }: {
  question: Question;
  onChange: (next: Question) => void;
  /** Applies a change to the latest question, so edits made in quick succession never overwrite each other. */
  onUpdate: (change: (latest: Question) => Question) => void;
}) {
  const items = question.sequenceItems ?? [];
  const [focusId, setFocusId] = useState<string | null>(null);
  const sensors = useRowSensors();
  const { rootRef, focusLater } = usePendingFocus();
  const update = (change: (latest: SequenceItem[]) => SequenceItem[]) => onUpdate((latest) => withItems(latest, change(latest.sequenceItems ?? [])));

  const append = () => {
    const id = newRowId("step");
    setFocusId(id);
    update((list) => [...list, { id, label: "" }]);
  };

  const move = (id: string, delta: -1 | 1) => {
    focusLater(`[data-handle-id="${id}"]`);
    update((list) => moveRowBy(list, id, delta));
  };

  const remove = (index: number) => {
    const neighbour = items[index + 1] ?? items[index - 1];
    if (neighbour) focusLater(`[data-input-id="${neighbour.id}"]`);
    update((list) => list.filter((i) => i.id !== items[index].id));
  };

  const pickImage = async (id: string, file: File) => {
    const read = await readQuizImage(file);
    if (!read) return;
    const image = { url: read.dataUrl, alt: "" };
    update((list) => list.map((i) => (i.id === id ? { ...i, image } : i)));
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) update((list) => moveChoice(list, String(active.id), String(over.id)));
  };

  return (
    <Box ref={rootRef} sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
      <DndContext modifiers={[verticalOnly]} onDragEnd={onDragEnd} sensors={sensors}>
        {items.map((item, index) => (
          <SequenceStepRow
            autoFocus={item.id === focusId}
            canDelete={items.length > MIN_STEPS}
            index={index}
            item={item}
            key={item.id}
            onDelete={() => remove(index)}
            onEnter={() => { if (index === items.length - 1) append(); }}
            onMove={(delta) => move(item.id, delta)}
            onPatch={(change) => update((list) => list.map((i) => (i.id === item.id ? { ...i, ...change } : i)))}
            onPasteLines={(lines) => update((list) => spreadLines(list, item.id, lines, (label) => ({ id: newRowId("step"), label })))}
            onPickImage={(file) => void pickImage(item.id, file)}
          />
        ))}
      </DndContext>
      <Box>
        <Button
          onClick={append}
          startIcon={<AddIcon />}
          sx={{
            justifyContent: "flex-start", height: 44, width: "min(420px, 100%)", px: 2, color: "primary.main",
            border: "1.5px dashed", borderColor: tokens.color.border, borderRadius: `${tokens.radius.card}px`,
          }}
          variant="text"
        >
          Thêm bước
        </Button>
      </Box>
    </Box>
  );
}
