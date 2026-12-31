import type { ChromeSx } from "@/components/seasonal/new-year/types";
import type { NoelTime } from "@/domain/seasonal/noel-season";
import { maiArt as C } from "@/themes/erg-seasonal-new-year-mai";

/* ---------- the phone menu "Tất cả chức năng": red head, light cards (owner picked demo B, 31/12/2026) ---------- */
export function maiMenu(time: NoelTime): ChromeSx {
  const eve = time === "evening";
  const k = eve
    ? { sheet: "#2E1C1B", title: "#FFD98F", card: "#F6E6D6", edge: "#C9A88C", field: "#F6E6D6", track: "#E6D0B9", off: "#4A342A", on: C.redDeep, out: "#F6E6D6", outInk: "#9B1C12" }
    : { sheet: "#FBF1E4", title: C.redDeep, card: "#FFFFFF", edge: "#DFC7AC", field: "#FFFFFF", track: "#F3E5D2", off: "#573F33", on: C.red, out: "#FFFFFF", outInk: "#B42318" };
  const label = "#2B1A14";
  const headSoft = "#FFE3D0";
  const head = { background: `linear-gradient(135deg, #9B2F27, ${C.redDeep})` };
  const part = (name: string) => `& [data-erg-sheet='${name}']`;
  return {
    backgroundColor: k.sheet,
    borderColor: k.edge,
    [part("head")]: head,
    [`${part("body")}, & .MuiDialogContent-root`]: { backgroundColor: k.sheet, borderColor: k.edge },
    // The dialog's own head: its title and the rule under it.
    "& .MuiDialogTitle-root": { color: "#FFFFFF" },
    "& hr": { borderColor: k.edge },
    [part("handle")]: { backgroundColor: headSoft, opacity: 0.8 },
    // Who is signed in: on the head; inside the body (admin) it takes the red with it.
    [`${part("body")} [data-erg-sheet='identity'], & .MuiDialogContent-root [data-erg-sheet='identity']`]: { ...head, borderRadius: "14px", padding: "12px" },
    [`${part("identity")} h2`]: { color: "#FFFFFF" },
    [`${part("identity")} .MuiTypography-caption`]: { color: headSoft },
    [part("badge")]: { backgroundColor: headSoft, color: C.redDeep },
    [`${part("title")}, ${part("empty")}`]: { color: k.title },
    [part("card")]: { backgroundColor: k.card, borderColor: k.edge, "& > *": { borderColor: k.edge }, "& .MuiTypography-root": { color: label }, "& > .MuiSvgIcon-root, & > button > .MuiSvgIcon-root": { color: C.redDeep } },
    "& .MuiOutlinedInput-root": {
      backgroundColor: k.field,
      "& input, & .MuiSvgIcon-root": { color: label },
      "& input::placeholder": { color: "#6E5647", opacity: 1 },
      "& fieldset": { borderColor: k.edge },
      "&.Mui-focused fieldset": { borderColor: k.title },
    },
    "& [role='group']": {
      backgroundColor: k.track,
      "& button": { backgroundColor: "transparent", color: k.off },
      "& button[aria-pressed='true']": { backgroundColor: k.on, color: "#FFFFFF" },
    },
    "& button[aria-label='Đóng']": { backgroundColor: "#FFF1DC", borderColor: k.edge, color: C.redDeep },
    [part("signout")]: { backgroundColor: k.out, borderColor: k.edge, color: k.outInk },
    // Feedback: keyboard focus draws a ring, pointer and finger darken what they are on.
    "& button:focus-visible": { outline: `2px solid ${C.red}`, outlineOffset: "-2px" },
    "& button[aria-label='Đóng']:focus-visible": { outline: "2px solid #FFD98F", outlineOffset: "2px" },
    // A pressed segment is red itself: its ring is the light one.
    "& [role='group'] button[aria-pressed='true']:focus-visible": { outline: "2px solid #FFD98F" },
    "& button:active": { filter: "brightness(.9)" },
    "@media (hover: hover)": {
      [`${part("card")} > button:hover, ${part("card")} > a:hover`]: { backgroundColor: "rgba(126,33,29,.1)" },
      "& [role='group'] button[aria-pressed='false']:hover": { backgroundColor: "rgba(126,33,29,.12)" },
      [`& button[aria-label='Đóng']:hover`]: { backgroundColor: "#FFDCC2" },
      [`${part("signout")}:hover`]: { backgroundColor: "#FFDCD5", borderColor: k.outInk },
    },
  };
}
