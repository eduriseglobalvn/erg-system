/* One box per homework banner, the same for the three themes and their placeholder, so nothing jumps when the art arrives. */
const fixed = (height: number) => ({ aspectRatio: "auto", flexShrink: 0, height, maxHeight: "none", width: "100%" });
const shaped = (aspectRatio: string, maxHeight: number | "none") => ({ aspectRatio, flexShrink: 0, height: "auto", maxHeight, width: "100%" });

export function quizSize(part: "welcome" | "arrival" | "list", phone: boolean) {
  // 200px keeps the start button on a 700px-high laptop.
  if (part === "welcome") return phone ? shaped("7 / 3", 200) : fixed(200);
  if (part === "arrival") return phone ? shaped("17 / 10", "none") : { ...shaped("3 / 1", 300), maxWidth: 900, mx: "auto" };
  return fixed(phone ? 100 : 120);
}

/** Eight cards at most, the window ending just past the newest one handed in. */
export function cardWindow(done: number, total: number) {
  const count = Math.min(8, total);
  return { count, start: Math.max(0, Math.min(done + 2 - count, total - count)) };
}
