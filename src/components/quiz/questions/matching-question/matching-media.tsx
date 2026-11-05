import AddPhotoAlternateIcon from "@mui/icons-material/AddPhotoAlternate";
import Box from "@mui/material/Box";
import CloseIcon from "@mui/icons-material/Close";
import {
  useEffect,
  useRef,
  type ChangeEvent,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type TextareaHTMLAttributes,
} from "react";

import { readImageAsDataUrl, resizeMatchingTextarea } from "@/components/quiz/questions/matching-question/matching-helpers";
import type { MatchingPair, QuestionImage } from "@/domain/quiz/types";

const visuallyHiddenSx = {
  border: 0,
  clip: "rect(0 0 0 0)",
  height: "1px",
  margin: "-1px",
  overflow: "hidden",
  padding: 0,
  position: "absolute",
  whiteSpace: "nowrap",
  width: "1px",
} as const;

export function MatchingImageControls({
  image,
  label,
  onChange,
}: {
  image?: QuestionImage;
  label: string;
  onChange: (image: QuestionImage | undefined) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const imageUrl = await readImageAsDataUrl(file);
    onChange({ url: imageUrl, alt: file.name });
  }

  return (
    <span className="matching-puzzle__media-controls">
      <Box
        component="input"
        ref={inputRef}
        sx={visuallyHiddenSx}
        type="file"
        accept="image/*"
        aria-label={label}
        onChange={handleFileChange}
      />
      <button
        type="button"
        className="matching-puzzle__media-button"
        aria-label={image?.url ? `${label} - đổi ảnh` : `${label} - chèn ảnh`}
        onClick={() => inputRef.current?.click()}
      >
        <AddPhotoAlternateIcon fontSize="small" />
      </button>
      {image?.url ? (
        <button
          type="button"
          className="matching-puzzle__media-button matching-puzzle__media-button--danger"
          aria-label={`${label} - xóa ảnh`}
          onClick={() => onChange(undefined)}
        >
          <CloseIcon fontSize="small" />
        </button>
      ) : null}
    </span>
  );
}

function ImageResizeHandle({
  width,
  min,
  max,
  onResize,
}: {
  width: number;
  min: number;
  max: number;
  onResize: (width: number) => void;
}) {
  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    const startX = event.clientX;
    const startWidth = width;
    const pointerId = event.pointerId;
    event.currentTarget.setPointerCapture(pointerId);

    function handlePointerMove(moveEvent: PointerEvent) {
      const nextWidth = Math.max(min, Math.min(max, Math.round(startWidth + moveEvent.clientX - startX)));
      onResize(nextWidth);
    }

    function handlePointerUp() {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp, { once: true });
  }

  return (
    <button
      type="button"
      className="question-image-resize-handle"
      aria-label="Resize image"
      onPointerDown={handlePointerDown}
    />
  );
}

export function AutoResizeMatchingTextarea({
  value,
  onChange,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  value: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    resizeMatchingTextarea(textareaRef.current);
  }, [value]);

  return (
    <textarea
      {...props}
      ref={textareaRef}
      value={value}
      rows={1}
      onChange={onChange}
      onInput={(event) => resizeMatchingTextarea(event.currentTarget)}
      style={{
        ...(props.style ?? {}),
        overflowWrap: "anywhere",
        whiteSpace: "pre-wrap",
      }}
    />
  );
}

export function MatchingInlineMedia({
  image,
  icon,
  label,
  size = "sm",
  onImageResize,
  onImageRemove,
}: {
  image?: MatchingPair["promptImage"];
  icon?: string;
  label: string;
  size?: "sm" | "lg";
  onImageResize?: (width: number) => void;
  onImageRemove?: () => void;
}) {
  if (image?.url) {
    return (
      <Box
        component="span"
        className={["matching-inline-media", onImageResize && "matching-inline-media--resizable", size === "lg" && "matching-inline-media--lg"].filter(Boolean).join(" ")}
        sx={{
          bgcolor: "common.white",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 1,
          display: "grid",
          flex: "none",
          height: size === "lg" ? 40 : 32,
          overflow: "hidden",
          placeItems: "center",
          width: size === "lg" ? 40 : 32,
        }}
        style={image.width ? ({ "--matching-editor-image-size": `${image.width}px` } as CSSProperties) : undefined}
      >
        <Box component="img" src={image.url} alt={image.alt ?? label} sx={{ height: "100%", objectFit: "contain", width: "100%" }} />
        {onImageRemove ? (
          <button
            type="button"
            className="matching-inline-media__remove"
            aria-label={`Xóa ảnh ${label}`}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onImageRemove();
            }}
          >
            <CloseIcon fontSize="inherit" />
          </button>
        ) : null}
        {onImageResize ? (
          <ImageResizeHandle
            width={image.width ?? 76}
            onResize={onImageResize}
            min={44}
            max={150}
          />
        ) : null}
      </Box>
    );
  }

  if (!icon) return null;

  return (
    <Box
      component="span"
      className={["matching-inline-media", size === "lg" && "matching-inline-media--lg"].filter(Boolean).join(" ")}
      sx={{
        backgroundColor: "color-mix(in srgb, var(--quiz-accent-start) 9%, transparent)",
        border: "1px solid",
        borderColor: "color-mix(in srgb, var(--quiz-accent-start) 28%, transparent)",
        borderRadius: 1,
        color: "var(--quiz-accent-start)",
        display: "grid",
        flex: "none",
        fontWeight: "fontWeightMedium",
        height: size === "lg" ? 40 : 32,
        placeItems: "center",
        typography: size === "lg" ? "h3" : "body1",
        width: size === "lg" ? 40 : 32,
      }}
      aria-hidden="true"
    >
      {icon}
    </Box>
  );
}
