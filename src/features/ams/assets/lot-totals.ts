import type { AmsLotLine } from "@/features/ams/api/ams-types";

/** Assets to create (sum of quantities) and invoice total; null while no line has a unit cost. */
export function lotTotals(lines: AmsLotLine[]): { assets: number; total: number | null } {
  const assets = lines.reduce((s, l) => s + (l.quantity > 0 ? l.quantity : 0), 0);
  const priced = lines.filter((l) => l.unitCost != null);
  const total = priced.length ? priced.reduce((s, l) => s + Math.max(0, l.quantity) * (l.unitCost ?? 0), 0) : null;
  return { assets, total };
}

export const validLines = (lines: AmsLotLine[]) => lines.filter((l) => l.model.trim() && l.quantity > 0 && l.categoryId);
