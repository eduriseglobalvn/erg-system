export type DeviceKind = "phone" | "tablet" | "desktop";

/**
 * Phone, tablet or desktop for the teacher's live view; the raw user agent never leaves the page.
 * Touch-first screens under 600 px on their short side are phones; other touch-first screens are tablets
 * (iPadOS reports a desktop Safari user agent, so the pointer decides, not the agent string).
 */
export function deviceKind(
  env: { coarsePointer: boolean; shortSide: number } = {
    coarsePointer: typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches,
    shortSide: typeof window !== "undefined" ? Math.min(window.screen?.width ?? 0, window.screen?.height ?? 0) : 0,
  },
): DeviceKind {
  if (!env.coarsePointer) return "desktop";
  return env.shortSide > 0 && env.shortSide < 600 ? "phone" : "tablet";
}
