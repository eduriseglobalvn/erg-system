import Box from "@mui/material/Box";

import { NARROW, SchoolPanel } from "@/features/lcms/school-management/components/school-ui";
import { type Bar, BarRows } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { cutNote, type MonitorRow, type MonitorView, rankRows, TOP_ROWS } from "@/features/lcms/school-management/monitoring/monitor-view";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** The schools or classes at one end of a figure, as bars against the longest of them. */
export function MonitorTopPanel({ bars, empty, grow = NARROW, legend, lowestFirst, rate, text, tip, title, valueWidth, view }: {
  /** Replaces the single bar, for a figure made of parts. */
  bars?: (row: MonitorRow) => Bar[];
  empty: string;
  grow?: string;
  legend?: React.ReactNode;
  lowestFirst?: boolean;
  rate: (row: MonitorRow) => number | null;
  text: (rate: number, row: MonitorRow) => string;
  tip: (row: MonitorRow) => string;
  title: string;
  valueWidth: number;
  view: MonitorView;
}) {
  const ranked = rankRows(view.rows, rate, lowestFirst);
  const shown = ranked.slice(0, TOP_ROWS);
  const longest = Math.max(1e-9, ...ranked.map((row) => row.value));
  const note = cutNote(shown.length, ranked.length, view.unitWord);
  return (
    <SchoolPanel action={legend} grow={grow} title={title}>
      {shown.length === 0 ? <Box sx={{ color: "text.secondary" }}>{empty}</Box> : (
        <BarRows
          nameWidth={view.school ? 64 : 138}
          rows={shown.map((row) => ({
            bars: bars?.(row) ?? [{ color: t.monitor.weak, share: (row.value / longest) * 100 }],
            id: row.id,
            name: row.name,
            onClick: row.onOpen,
            tip: tip(row),
            value: text(row.value, row),
          }))}
          valueWidth={valueWidth}
        />
      )}
      {note ? <Box sx={{ color: "text.secondary", ...t.type.note }}>{note}</Box> : null}
    </SchoolPanel>
  );
}
