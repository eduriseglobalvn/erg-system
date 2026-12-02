import { qp } from "@/components/quiz/player-fluid-size";

export type GridSurface = "web" | "phone";
export type QuestionGridLayout = {
  columns: 5 | 6 | 7 | 8;
  /** Cell height: px on the phone; on the web the player's fluid size, 36px outside the playing frame. */
  cell: number | string;
  gap: number;
  fontSize: "body" | "caption";
  scroll: boolean;
  showGoTo: boolean;
};

// Grid sizing from the P3 plan: <=20 questions stay roomy, then the grid compacts and finally scrolls.
// Phone 21+: 8x38px cells need gap 4 (332px) to fit the 343px sheet at 375px width; wider gaps shrink the cells.
export function questionGridLayout(total: number, surface: GridSurface): QuestionGridLayout {
  const phone = surface === "phone";
  const webCell = qp("gridCell", 36);
  if (total <= 20) return { columns: phone ? 5 : 6, cell: phone ? 48 : webCell, gap: 8, fontSize: "body", scroll: false, showGoTo: false };
  const scroll = phone || total > 100;
  return phone
    ? { columns: 8, cell: 38, gap: 4, fontSize: "body", scroll, showGoTo: true }
    : { columns: 7, cell: webCell, gap: 6, fontSize: "caption", scroll, showGoTo: true };
}
