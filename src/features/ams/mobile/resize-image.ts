export const MAX_PHOTO_BYTES = 500 * 1024;
const MAX_SIDE = 1600;
const MAX_ROUNDS = 8;

export interface ResizeStep {
  quality: number;
  scale: number;
}

export const FIRST_STEP: ResizeStep = { quality: 0.8, scale: 1 };

/** Next canvas settings to try after an encode of `size` bytes, or null when it already fits. */
export function nextStep(step: ResizeStep, size: number, maxBytes: number): ResizeStep | null {
  if (size <= maxBytes) return null;
  if (step.quality > 0.5) return { quality: Math.round((step.quality - 0.15) * 100) / 100, scale: step.scale };
  return { quality: 0.7, scale: step.scale * 0.75 };
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Không đọc được ảnh"));
    };
    img.src = url;
  });
}

const encode = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

/** Re-encode a photo as JPEG until it is at most `maxBytes`; a file already small enough is returned untouched. */
export async function resizeImage(file: File | Blob, maxBytes: number = MAX_PHOTO_BYTES): Promise<Blob> {
  if (file.size <= maxBytes) return file;
  const img = await loadImage(file);
  const fit = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  let step: ResizeStep | null = FIRST_STEP;
  let best: Blob = file;
  for (let round = 0; step && round < MAX_ROUNDS; round += 1) {
    canvas.width = Math.max(1, Math.round(img.width * fit * step.scale));
    canvas.height = Math.max(1, Math.round(img.height * fit * step.scale));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await encode(canvas, step.quality);
    if (!blob) break;
    best = blob;
    step = nextStep(step, blob.size, maxBytes);
  }
  return best;
}
