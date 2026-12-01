import qrcode from "qrcode-generator";
import { useMemo } from "react";

const QUIET = 2; // modules of white border; keeps the code readable when stickers sit edge to edge

/** Build the SVG path of a scannable QR (error level M). Exported for the test. */
export function qrPath(value: string): { path: string; size: number } {
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  let path = "";
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) if (qr.isDark(r, c)) path += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
  }
  return { path, size: n + QUIET * 2 };
}

/** Real QR as crisp SVG (prints sharp at any size). */
export function AmsQrCode({ value, size }: { value: string; size: number }) {
  const { path, size: view } = useMemo(() => qrPath(value), [value]);
  return (
    <svg aria-label={`QR ${value}`} height={size} role="img" shapeRendering="crispEdges" viewBox={`0 0 ${view} ${view}`} width={size} style={{ flexShrink: 0 }}>
      <rect fill="white" height={view} width={view} />
      <path d={path} fill="black" />
    </svg>
  );
}
