import { useEffect, useState, type RefObject } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgConfirmDialog } from "@/components/erg-mui";

const HEIGHT = 150;

/** Drawing box for a handwritten signature. The parent reads the image from `canvasRef` (canvas.toDataURL). */
export function SignaturePad({ canvasRef, onInkChange }: { canvasRef: RefObject<HTMLCanvasElement | null>; onInkChange: (hasInk: boolean) => void }) {
  const [inked, setInked] = useState(false);
  const [asking, setAsking] = useState(false);
  const [drawing, setDrawing] = useState(false);

  // Backing store matches the CSS size once on mount so strokes are not blurry; rotating the phone mid-signature clears nothing extra.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.round(HEIGHT * ratio);
    const ctx = canvas.getContext?.("2d");
    if (ctx) {
      ctx.scale(ratio, ratio);
      ctx.lineCap = "round";
      ctx.lineWidth = 2.5;
    }
  }, [canvasRef]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const ctx = e.currentTarget.getContext?.("2d");
    const { x, y } = point(e);
    ctx?.beginPath();
    ctx?.moveTo(x, y);
    setDrawing(true);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const ctx = e.currentTarget.getContext?.("2d");
    const { x, y } = point(e);
    if (ctx) {
      ctx.strokeStyle = getComputedStyle(e.currentTarget).color;
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    if (!inked) {
      setInked(true);
      onInkChange(true);
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    canvas?.getContext?.("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setInked(false);
    onInkChange(false);
    setAsking(false);
  };

  return (
    <Box>
      <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between" }}>
        <Typography component="h2" variant="subtitle1">Ký vào ô dưới</Typography>
        <ErgButton disabled={!inked} onClick={() => setAsking(true)} sx={{ minHeight: 44 }} variant="text">Xoá ký lại</ErgButton>
      </Box>
      <Box
        aria-label="Ô ký tên"
        component="canvas"
        onPointerCancel={() => setDrawing(false)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => setDrawing(false)}
        ref={canvasRef}
        role="img"
        sx={{ bgcolor: "action.hover", border: "1px dashed", borderColor: "text.disabled", borderRadius: 1.25, color: "text.primary", display: "block", height: HEIGHT, mt: 1, touchAction: "none", width: "100%" }}
      />
      <ErgConfirmDialog confirmLabel="Xoá chữ ký" description="Chữ ký đã vẽ sẽ bị xoá, người nhận ký lại từ đầu." destructive onCancel={() => setAsking(false)} onConfirm={clear} open={asking} title="Xoá chữ ký?" />
    </Box>
  );
}
