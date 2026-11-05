import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import Box from "@mui/material/Box";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import type { SequenceItem } from "@/domain/quiz/types";

import { SequenceInlineImage } from "./sequence-media";

export function SequenceRowTarget({
  rowId,
  children,
}: {
  rowId: string;
  children: ReactNode;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: `sequence-row:${rowId}` });

  return (
    <Box
      ref={setNodeRef}
      sx={{ borderRadius: 1.5, transition: "background-color 150ms ease" }}
      style={isOver ? { backgroundColor: "rgba(0,0,136,0.06)", outline: "2px dashed rgba(0,0,136,0.18)", outlineOffset: 2 } : undefined}
    >
      {children}
    </Box>
  );
}

export function DraggableSequenceItem({
  item,
  disabled,
  active,
  compact,
  correct,
  incorrect,
  reviewIndex,
}: {
  item: SequenceItem;
  disabled: boolean;
  active: boolean;
  compact: boolean;
  correct?: boolean;
  incorrect?: boolean;
  reviewIndex?: number;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    disabled,
  });

  return (
    <Box
      ref={setNodeRef}
      sx={{ flex: 1, minWidth: 0 }}
      style={{
        transform: CSS.Translate.toString(transform),
      }}
    >
      <SequenceCard
        item={item}
        dragging={isDragging}
        active={active}
        compact={compact}
        locked={disabled}
        correct={correct}
        incorrect={incorrect}
        reviewIndex={reviewIndex}
        dragProps={{
          ...(attributes as ButtonHTMLAttributes<HTMLButtonElement>),
          ...(listeners as ButtonHTMLAttributes<HTMLButtonElement>),
        }}
      />
    </Box>
  );
}

export function SequenceCard({
  item,
  dragging = false,
  overlay = false,
  locked = false,
  active = false,
  compact = false,
  correct = false,
  incorrect = false,
  reviewIndex,
  dragProps,
}: {
  item: SequenceItem;
  dragging?: boolean;
  overlay?: boolean;
  locked?: boolean;
  active?: boolean;
  compact?: boolean;
  correct?: boolean;
  incorrect?: boolean;
  reviewIndex?: number;
  dragProps?: ButtonHTMLAttributes<HTMLButtonElement>;
}) {
  const plain = !overlay && !active && !correct && !incorrect;
  const stateSx =
    overlay || active
      ? { bgcolor: "#fff0a8", borderColor: "#c6b66a", boxShadow: "0 16px 30px rgba(15,23,42,0.12)" }
      : correct
        ? { bgcolor: "#f4fff0", borderColor: "#8fb37f" }
        : incorrect
          ? { bgcolor: "#fff5f4", borderColor: "#e1a6a0" }
          : {
              background: "linear-gradient(180deg, #ffffff, #fbfbfc)",
              borderColor: "#d1d5db",
              boxShadow: "0 8px 18px rgba(15,23,42,0.06)",
              "&:hover": { borderColor: "#b8bec8", boxShadow: "0 12px 24px rgba(15,23,42,0.09)" },
            };

  return (
    <Box
      component="button"
      type="button"
      sx={{
        alignItems: "center",
        border: "1px solid",
        boxShadow: 1,
        color: plain ? "#174f91" : "text.primary",
        cursor: locked ? "default" : "grab",
        display: "flex",
        gap: 1,
        justifyContent: "space-between",
        opacity: dragging ? 0.15 : 1,
        textAlign: "left",
        touchAction: "none",
        transition: "background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease",
        width: "100%",
        ...(compact
          ? { borderRadius: 1.5, fontSize: "var(--quiz-control-text-size)", fontWeight: "fontWeightMedium", lineHeight: 1.5, minHeight: 48, px: 2, py: 1.25 }
          : { borderRadius: "10px", fontSize: "var(--quiz-readable-size-lg)", fontWeight: "fontWeightMedium", lineHeight: 1.35, minHeight: "calc(var(--quiz-control-height) + 12px)", pl: "34px", pr: 3.5, py: 2 }),
        ...stateSx,
      }}
      {...dragProps}
    >
      {reviewIndex ? (
        <Box
          component="span"
          sx={{ color: correct ? "#78b816" : incorrect ? "#e65a4d" : "currentColor", flexShrink: 0, fontWeight: "fontWeightMedium" }}
        >
          {reviewIndex}.
        </Box>
      ) : null}
      <SequenceInlineImage image={item.image} label={item.label} />
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: "break-word" }}>{item.label}</Box>
      {!overlay ? (
        <Box aria-hidden="true" component="span" sx={{ color: "text.disabled", display: "grid", height: compact ? 32 : 40, placeItems: "center", width: compact ? 28 : 32 }}>
          {compact ? <DragIndicatorIcon fontSize="small" /> : <SequenceHandle />}
        </Box>
      ) : null}
    </Box>
  );
}

export function SequenceHandle() {
  return (
    <Box component="span" sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gridTemplateRows: "repeat(3, 1fr)", height: 22, placeItems: "center", width: 14 }} aria-hidden="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <Box component="span" key={index} sx={{ bgcolor: "#7b7f86", borderRadius: "50%", height: 4, width: 4 }} />
      ))}
    </Box>
  );
}
