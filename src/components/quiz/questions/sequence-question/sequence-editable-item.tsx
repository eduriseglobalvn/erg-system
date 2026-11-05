import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import CloseIcon from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useEffect, useRef, type ButtonHTMLAttributes, type TextareaHTMLAttributes } from "react";

import type { QuestionImage, SequenceItem } from "@/domain/quiz/types";

import { SequenceHandle } from "./sequence-card";
import { SequenceImageControls, SequenceInlineImage } from "./sequence-media";

const NAVY = "#174f91";
const BORDER = "#d1d5db";
const ACTIVE_BORDER = "#c6b66a";
const ACTIVE_BG = "#fffdf0";
const HOVER_BORDER = "#b8bec8";

export function DraggableEditableSequenceItem({
  item,
  index,
  compact,
  active,
  totalItems,
  onLabelChange,
  onImageChange,
  onRemove,
}: {
  item: SequenceItem;
  index: number;
  compact: boolean;
  active: boolean;
  totalItems: number;
  onLabelChange: (label: string) => void;
  onImageChange: (image: QuestionImage | undefined) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: item.id });

  return (
    <Box
      ref={setNodeRef}
      sx={{ alignItems: "stretch", display: "flex", gap: compact ? 1 : { xs: 1.5, sm: 2 } }}
      style={{ transform: CSS.Translate.toString(transform) }}
    >
      <Box
        component="span"
        sx={{
          alignItems: "center",
          color: NAVY,
          display: "flex",
          flex: "none",
          fontSize: compact ? undefined : "var(--quiz-readable-size-lg)",
          fontWeight: "fontWeightBold",
          justifyContent: "center",
          typography: compact ? "h6" : undefined,
          width: compact ? 28 : { xs: 48, sm: 64 },
        }}
      >
        {index + 1}.
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, opacity: isDragging ? 0.15 : 1 }}>
        <Box
          sx={{
            alignItems: "flex-start",
            bgcolor: active ? ACTIVE_BG : "common.white",
            border: "1px solid",
            borderColor: active ? ACTIVE_BORDER : BORDER,
            borderRadius: "10px",
            boxShadow: active ? "0 16px 30px rgba(15,23,42,0.12)" : "0 8px 18px rgba(15,23,42,0.06)",
            color: NAVY,
            display: "flex",
            fontSize: "var(--quiz-readable-size-lg)",
            fontWeight: "fontWeightMedium",
            gap: 1,
            lineHeight: 1.35,
            minHeight: "calc(var(--quiz-control-height) + 12px)",
            position: "relative",
            px: compact ? 2 : 3.5,
            py: compact ? 1.25 : 2,
            textAlign: "left",
            transition: "border-color 0.15s, box-shadow 0.15s, background-color 0.15s",
            width: "100%",
            "&:hover": active ? undefined : { borderColor: HOVER_BORDER, boxShadow: "0 12px 24px rgba(15,23,42,0.09)" },
          }}
        >
          <SequenceInlineImage
            image={item.image}
            label={item.label}
            onResize={(width) => item.image ? onImageChange({ ...item.image, width }) : undefined}
          />
          <AutoResizeSequenceTextarea
            className="quiz-runtime-edit-input"
            style={{ flex: 1, minWidth: 0, overflow: "hidden", resize: "none" }}
            value={item.label}
            onChange={(event) => onLabelChange(event.target.value)}
            aria-label={`Step ${index + 1}`}
          />
          <SequenceImageControls
            image={item.image}
            label={`Ảnh bước ${index + 1}`}
            onChange={onImageChange}
          />

          {totalItems > 2 ? (
            <button
              type="button"
              className="quiz-runtime-edit-remove matching-puzzle__remove-button"
              onClick={onRemove}
              aria-label={`Xóa bước ${index + 1}`}
            >
              <CloseIcon sx={{ height: 14, width: 14 }} />
            </button>
          ) : null}
          <ButtonBase
            aria-label={`Kéo bước ${index + 1} để sắp xếp`}
            sx={{
              borderRadius: 1,
              color: "text.disabled",
              display: "grid",
              flex: "none",
              height: compact ? 32 : 40,
              mt: 0.5,
              placeItems: "center",
              touchAction: "none",
              transition: "background-color 0.15s, color 0.15s",
              width: compact ? 28 : 32,
              "&:hover": { bgcolor: "action.hover", color: "text.secondary" },
            }}
            {...(attributes as ButtonHTMLAttributes<HTMLButtonElement>)}
            {...(listeners as ButtonHTMLAttributes<HTMLButtonElement>)}
          >
            <SequenceHandle />
          </ButtonBase>
        </Box>
      </Box>
    </Box>
  );
}

function AutoResizeSequenceTextarea({
  value,
  onChange,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  value: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    resizeTextarea(textareaRef.current);
  }, [value]);

  return (
    <textarea
      {...props}
      ref={textareaRef}
      value={value}
      rows={1}
      onChange={onChange}
      onInput={(event) => resizeTextarea(event.currentTarget)}
      style={{
        ...(props.style ?? {}),
        overflowWrap: "anywhere",
        whiteSpace: "pre-wrap",
      }}
    />
  );
}

function resizeTextarea(textarea: HTMLTextAreaElement | null) {
  if (!textarea) return;
  textarea.style.height = "0px";
  textarea.style.height = `${textarea.scrollHeight}px`;
}
