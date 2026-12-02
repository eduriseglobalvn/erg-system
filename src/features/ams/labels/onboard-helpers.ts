export interface OnboardRow {
  model: string;
  serial: string | null;
  cost: number | null;
  seatNo: number | null;
}

const toNumber = (cell: string | undefined): number | null => {
  const digits = (cell ?? "").replace(/\D/g, "");
  return digits ? Number(digits) : null;
};

/** Columns: model, serial, cost, seat. Tab separated (Excel paste); blank lines and a header line are skipped. */
export function parsePastedAssetRows(text: string): OnboardRow[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines[0] && /serial/i.test(lines[0])) lines.shift();
  return lines.map((line) => {
    const [model = "", serial = "", cost, seat] = line.split("\t").map((cell) => cell.trim());
    return { model, serial: serial || null, cost: toNumber(cost), seatNo: toNumber(seat) };
  });
}

/** Row index -> index of the first row that already used the same serial (case-insensitive). */
export function detectDuplicateSerials(rows: OnboardRow[]): Map<number, number> {
  const first = new Map<string, number>();
  const duplicates = new Map<number, number>();
  rows.forEach((row, index) => {
    if (!row.serial) return;
    const key = row.serial.toLowerCase();
    const seen = first.get(key);
    if (seen === undefined) first.set(key, index);
    else duplicates.set(index, seen);
  });
  return duplicates;
}

const monthIndex = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;

/** Straight-line, counted from the month after handover through the as-of month. Dates are yyyy-MM-dd. */
export function openingDepreciation({ cost, months, handoverDate, asOf }: { cost: number; months: number; handoverDate: string; asOf: string }) {
  const elapsed = Math.min(Math.max(monthIndex(asOf) - monthIndex(handoverDate), 0), months);
  const accumulated = months > 0 ? Math.round((cost * elapsed) / months) : 0;
  return { accumulated, bookValue: cost - accumulated };
}
