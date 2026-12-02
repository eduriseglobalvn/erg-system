import type { AmsAsset, AmsPrintJob } from "@/features/ams/api/ams-types";
import type { LabelCell } from "@/features/ams/labels/print-sheet";

const bySeat = (a: AmsAsset, b: AmsAsset) =>
  (a.schoolName ?? "").localeCompare(b.schoolName ?? "", "vi") ||
  (a.roomName ?? "").localeCompare(b.roomName ?? "", "vi") ||
  (a.seatNo ?? 0) - (b.seatNo ?? 0) ||
  a.code.localeCompare(b.code);

/** Orders assets for sticking and inserts a separator whenever school/room changes (seat order only). */
export function buildLabelCells(assets: AmsAsset[], order: AmsPrintJob["order"], separators: boolean): { cells: LabelCell[]; separatorCount: number } {
  const sorted = [...assets].sort(
    order === "seat" ? bySeat : order === "serial" ? (a, b) => (a.serial ?? "").localeCompare(b.serial ?? "") : (a, b) => a.code.localeCompare(b.code),
  );
  const cells: LabelCell[] = [];
  let group = "";
  let separatorCount = 0;
  for (const a of sorted) {
    const next = `${a.schoolName ?? "Kho"} · ${a.roomName ?? "Chưa xếp phòng"}`;
    if (separators && order === "seat" && next !== group) {
      cells.push({ kind: "separator", text: next.toUpperCase() });
      separatorCount += 1;
    }
    group = next;
    cells.push({ kind: "label", code: a.code, qrToken: a.qrToken, hint: a.seatNo != null ? `Máy ${String(a.seatNo).padStart(2, "0")}` : a.model });
  }
  return { cells, separatorCount };
}
