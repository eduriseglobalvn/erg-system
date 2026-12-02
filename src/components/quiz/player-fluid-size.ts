/**
 * Fluid sizes of the desktop web player (768px+), and only there: the global theme stays fixed (body2 is 14px).
 * Each size follows the smaller of the width and the height, so a 1280×600 laptop keeps the question on one
 * screen and 1920×1080 / 2560×1440 grow instead of leaving a small card in a big frame. vw/vh only (no dvh,
 * no container units): Safari 15.
 *
 * Renderers read them as `var(--qp-*, <their own size>)`, so the same question outside the playing frame
 * (phone shell, review, authoring preview) keeps its fixed look.
 */
const fluid = (min: number, vw: number, vh: number, max: number) => `clamp(${min}px, min(${vw}vw, ${vh}vh), ${max}px)`;

export const playerFluid = {
  /** Question title (h2). */
  title: "clamp(18px, min(calc(10px + 0.7vw), 3.4vh), 30px)",
  /** Option, piece and answer text. */
  text: "clamp(15px, min(calc(8px + 0.55vw), 2.7vh), 22px)",
  optionHeight: fluid(44, 3.4, 7, 76),
  optionPadY: fluid(8, 0.7, 1.4, 18),
  optionPadX: fluid(12, 1, 2, 28),
  /** Letter/number key in front of an option. */
  optionKey: fluid(26, 1.6, 3, 40),
  gap: fluid(8, 0.8, 1.5, 24),
  cardPad: fluid(12, 1.2, 2.2, 40),
  mainPadY: fluid(8, 0.8, 1.5, 24),
  headerPadY: fluid(4, 0.5, 1, 14),
  /** "Danh sách câu hỏi": 300px keeps the three filter chips on one line; below 1100px it is a rail instead. */
  sideWidth: "clamp(300px, 22vw, 440px)",
  /** Height of a question-number cell in "Danh sách câu hỏi". */
  gridCell: fluid(28, 2.2, 4.4, 48),
  /** Question image: as tall as the screen allows next to the answers. */
  imageHeight: "clamp(160px, 40vh, 720px)",
  /** Longest line of prose (title, sentences with blanks). */
  measure: "72ch",
} as const;

type FluidName = keyof typeof playerFluid;
const varName = (name: FluidName) => `--qp-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** The custom properties the playing frame sets once; everything below it reads them through `qp`. */
export const playerFluidVars = Object.fromEntries(
  (Object.keys(playerFluid) as FluidName[]).map((name) => [varName(name), playerFluid[name]]),
) as Record<string, string>;

/** `var(--qp-<name>, fallback)`: the fluid size inside the playing frame, `fallback` everywhere else. */
export const qp = (name: FluidName, fallback: string | number) =>
  `var(${varName(name)}, ${typeof fallback === "number" ? `${fallback}px` : fallback})`;
