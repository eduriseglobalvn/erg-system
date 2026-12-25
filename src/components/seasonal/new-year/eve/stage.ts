/* Where everything stands for a given screen. Pure numbers: show.ts and the painter both read them. */

// Roofline of the two river pictures (picture px, every 6px), measured once from the art; fireworks stay above it.
const ROOF_WIDE = [126,126,126,126,136,148,165,201,161,158,155,151,148,145,141,137,135,130,128,123,120,123,128,130,133,137,140,143,147,151,154,157,160,194,185,173,173,173,173,173,173,173,173,171,174,173,173,173,170,170,170,170,168,168,168,170,170,170,182,185,185,187,231,228,230,190,179,173,173,173,173,173,173,173,164,161,157,153,150,150,155,161,153,164,151,146,148,155,158,145,135,136,136,134,135,135,136,140,136,140,140,139,140,139,139,148,157,157,143,143,147,161,160,142,151,154,154,150,150,151,148,144,140,141,144,150,152,156,160,164,167,172,212,200,177,170,167,167,162,160,168,164,178,166,166,168,168,168,168,169,168,168,168,168,168,168,168,168,177,177,177,177,171,168,165,159,156,162,154,154,154,154,149,148,149,150,154,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,150,149,150,148,158,148,148,149,154,160,161,164,169,175,191,197,284,172,168,163,160,157,153,147,143,141,137,135];
const ROOF_PHONE = [173,173,173,173,167,161,156,151,150,150,155,164,162,167,151,146,148,156,157,145,136,136,134,134,136,137,137,137,137,137,139,140,138,139,139,148,157,157,143,143,147,161,159,139,152,155,153,150,150,151,148,144,140,141,144,150,153,156,159,164,166,171,213,200,176,170,167,166,162,160,168,164,178,166,167,168,168,168,168,167,168,168,168,168,168,168,168,168,177,177,177,177,172,167,167,159,156,162,154,154,154];

export type Size = { w: number; h: number; phone: boolean };
export type Stage = Size & {
  /** Picture scale and top-left corner. */
  s: number; px: number; py: number;
  /** Top of the water. */
  quay: number;
  roof: [number, number][];
  /** Typical roof height: the sky the show is laid out in. */
  sky: number;
  /** Radius of a burst of size 1. */
  R: number;
  textY: number;
  /** The countdown number: its size, the top of its block and its middle. */
  numSize: number; countTop: number; numMid: number;
};

export const isPhone = (w: number, h: number) => Math.min(w, h) < 600;

/** `phone` also picks the picture: the -ph river is 600 wide, the other 1440. */
export function stageFor({ w, h, phone }: Size): Stage {
  const roofline = phone ? ROOF_PHONE : ROOF_WIDE;
  const iw = phone ? 600 : 1440;
  const quay = Math.round(Math.max(h * 0.7, h * 0.46 + 238 * Math.max(w / iw, (h * 0.3) / 512)));
  const s = Math.max(w / iw, (h - quay) / (900 - 388));
  const px = (w - iw * s) / 2;
  const py = quay - 388 * s;
  const roof = roofline.map((y, i): [number, number] => [px + Math.min(i * 6, iw) * s, py + y * s]);
  const sky = roof.map((p) => p[1]).sort((a, b) => a - b)[roof.length >> 2]!;
  const numSize = Math.round(Math.min(w * 0.42, sky * 0.56, 300));
  const countTop = Math.max(phone ? 66 : 20, sky * 0.52 - numSize * 0.62 - 14);
  return { w, h, phone, s, px, py, quay, roof, sky, R: Math.min(w * 0.4, sky * 0.5), textY: sky * (phone ? 0.6 : 0.55), numSize, countTop, numMid: countTop + 27 + numSize * 0.53 };
}
