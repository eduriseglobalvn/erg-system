import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import RemoveIcon from "@mui/icons-material/Remove";
import TouchAppIcon from "@mui/icons-material/TouchApp";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from "react";

import { useI18n } from "@/platform/i18n";
import { usePacedStateBatch } from "@/hooks/use-paced-state-batch";
import type { QuestionComponentProps } from "@/components/quiz/questions/types";

import { clamp, getTouchDistance } from "./hotspot-helpers";
import { HotspotMarker, HotspotReviewArea } from "./hotspot-marks";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const DEFAULT_MOBILE_ZOOM = 1;

type HotspotMobileAnswerProps = Pick<QuestionComponentProps, "question" | "value" | "onChange" | "submitted" | "reviewMode"> & {
  onPickPoint: (clientX: number, clientY: number, target: HTMLDivElement | null) => void;
};

export function HotspotMobileAnswer({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  onPickPoint,
}: HotspotMobileAnswerProps) {
  const { t } = useI18n();
  const paceStateUpdate = usePacedStateBatch();
  const editorImageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ x: number; y: number } | null>(null);
  const pinchStateRef = useRef<{ distance: number; zoom: number } | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_MOBILE_ZOOM);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!editorOpen) {
      return;
    }

    paceStateUpdate(() => {
      setZoom(DEFAULT_MOBILE_ZOOM);
      setOffset({ x: 0, y: 0 });
    });

  }, [editorOpen, paceStateUpdate]);

  if (!question.hotspotImage) {
    return null;
  }

  function resetEditorState(clearPoint: boolean) {
    setZoom(DEFAULT_MOBILE_ZOOM);
    setOffset({ x: 0, y: 0 });
    if (clearPoint) {
      onChange({ hotspotPoint: undefined });
    }
  }

  function changeZoom(nextZoom: number) {
    setZoom(clamp(nextZoom, MIN_ZOOM, MAX_ZOOM));
  }

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2) {
      pinchStateRef.current = {
        distance: getTouchDistance(event.touches[0], event.touches[1]),
        zoom,
      };
      dragStateRef.current = null;
      return;
    }

    if (event.touches.length === 1 && zoom > 1) {
      dragStateRef.current = {
        x: event.touches[0].clientX - offset.x,
        y: event.touches[0].clientY - offset.y,
      };
    }
  }

  function handleTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2 && pinchStateRef.current) {
      event.preventDefault();
      const distance = getTouchDistance(event.touches[0], event.touches[1]);
      const nextZoom = pinchStateRef.current.zoom * (distance / pinchStateRef.current.distance);
      changeZoom(nextZoom);
      return;
    }

    if (event.touches.length === 1 && dragStateRef.current && zoom > 1) {
      event.preventDefault();
      setOffset({
        x: event.touches[0].clientX - dragStateRef.current.x,
        y: event.touches[0].clientY - dragStateRef.current.y,
      });
    }
  }

  function handleTouchEnd() {
    if (pinchStateRef.current) {
      pinchStateRef.current = null;
    }
    if (dragStateRef.current) {
      dragStateRef.current = null;
    }
  }

  return (
    <>
      <Box sx={{ display: "grid", gap: 1.5 }}>
        <Box
          component="button"
          type="button"
          onClick={() => {
            if (submitted) return;
            setEditorOpen(true);
          }}
          sx={{
            bgcolor: "common.white",
            border: "1px solid var(--quiz-canvas-border)",
            borderRadius: 1,
            boxShadow: 1,
            cursor: "pointer",
            overflow: "hidden",
            p: 0,
            position: "relative",
            textAlign: "left",
          }}
        >
          <Box
            component="img"
            src={question.hotspotImage.url}
            alt={question.title}
            sx={{ display: "block", height: "auto", maxHeight: 260, objectFit: "contain", width: "100%" }}
          />
          {value.hotspotPoint ? (
            <HotspotMarker x={value.hotspotPoint.x} y={value.hotspotPoint.y} />
          ) : null}
          {!submitted ? (
            <Box sx={{ bgcolor: "rgba(0,0,0,0.35)", display: "grid", inset: 0, placeItems: "center", position: "absolute" }}>
              <Box sx={{ bgcolor: "rgba(0,0,0,0.75)", borderRadius: 1, boxShadow: 1, color: "common.white", display: "grid", gap: 1, px: 2.5, py: 2, placeItems: "center", textAlign: "center" }}>
                <TouchAppIcon sx={{ height: 36, width: 36 }} />
                <Typography variant="subtitle2" component="span">Tap to answer this question</Typography>
              </Box>
            </Box>
          ) : null}
        </Box>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>{t("player.clickImagePrompt")}</Typography>
      </Box>

      {editorOpen ? (
        <Box sx={{ bgcolor: "#2f2f2f", inset: 0, position: "fixed", zIndex: 320 }}>
          <Box sx={{ alignItems: "center", color: "var(--erg-blue-light)", display: "flex", justifyContent: "space-between", px: 2, py: 1.5, typography: "subtitle2" }}>
            <Box
              component="button"
              type="button"
              onClick={() => resetEditorState(true)}
              sx={mobileTextButtonSx}
            >
              Reset
            </Box>
            <Box
              component="button"
              type="button"
              onClick={() => setEditorOpen(false)}
              sx={mobileTextButtonSx}
            >
              Done
            </Box>
          </Box>

          <Box sx={{ display: "flex", flexDirection: "column", height: "calc(100svh - 56px)" }}>
            <Box sx={{ flex: 1, overflow: "hidden", px: 0.5, pb: 2 }}>
              <Box sx={{ alignItems: "center", display: "flex", height: "100%", justifyContent: "center", overflow: "hidden" }}>
                <Box
                  ref={editorImageRef}
                  sx={{ maxHeight: "100%", overflow: "hidden", position: "relative", touchAction: "none", width: "100%" }}
                  style={{
                    transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                    transformOrigin: "center center",
                  }}
                  onClick={(event) => {
                    onPickPoint(event.clientX, event.clientY, editorImageRef.current);
                  }}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  <Box
                    component="img"
                    src={question.hotspotImage.url}
                    alt={question.title}
                    sx={{ display: "block", height: "auto", objectFit: "contain", width: "100%" }}
                  />
                  {reviewMode
                    ? question.hotspotAreas?.map((area) => (
                        <HotspotReviewArea key={area.id} area={area} />
                      ))
                    : null}
                  {value.hotspotPoint ? (
                    <HotspotMarker x={value.hotspotPoint.x} y={value.hotspotPoint.y} />
                  ) : null}
                </Box>
              </Box>
            </Box>

            <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "center", px: 2, pb: "calc(env(safe-area-inset-bottom, 0px) + 1rem)" }}>
              <Box component="button" type="button" aria-label="Zoom out" onClick={() => changeZoom(zoom - 0.3)} sx={zoomButtonSx}>
                <RemoveIcon fontSize="small" />
              </Box>
              <Typography variant="subtitle2" sx={{ color: "common.white", minWidth: 64, textAlign: "center" }}>{Math.round(zoom * 100)}%</Typography>
              <Box component="button" type="button" aria-label="Zoom in" onClick={() => changeZoom(zoom + 0.3)} sx={zoomButtonSx}>
                <AddIcon fontSize="small" />
              </Box>
            </Box>
          </Box>
        </Box>
      ) : null}
    </>
  );
}

const mobileTextButtonSx = { background: "none", border: 0, color: "inherit", cursor: "pointer", font: "inherit", p: 0 } as const;

const zoomButtonSx = {
  alignItems: "center",
  bgcolor: "rgba(255,255,255,0.12)",
  border: 0,
  borderRadius: "50%",
  color: "common.white",
  cursor: "pointer",
  display: "grid",
  height: 40,
  placeItems: "center",
  width: 40,
} as const;
