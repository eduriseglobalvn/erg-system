import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { teachingSheetTokens as sheet } from "@/themes/teaching-sheet-tokens";
import type { TeachingPeriodRow, TeachingRole } from "../../api/timekeeping-teaching-api";
import { teachingTitle } from "../domain/teaching-copy";
import { distinctValues, filterByColumns, sortPeriods, TOTAL_COLUMNS, type ColumnFilters } from "../domain/total-columns";
import { ColumnFilter } from "./column-filter";

const PAGE_SIZE = 100;
const TABLE_WIDTH = TOTAL_COLUMNS.reduce((sum, c) => sum + c.width, 0);
const percent = (columns: number) => `${(TOTAL_COLUMNS.slice(0, columns).reduce((sum, c) => sum + c.width, 0) / TABLE_WIDTH) * 100}%`;
const NONE: ReadonlySet<string> = new Set();

// `typography` sets its own family, so it comes first. Borders on two sides only (plus the first cell), or neighbours double up.
const edge = `1px solid ${sheet.line}`;
const cell = { borderBottom: edge, borderRight: edge, "&:first-of-type": { borderLeft: edge }, color: "text.primary", typography: "body1", fontFamily: sheet.fontFamily, px: 1, py: 0.5 } as const;
const headCell = { ...cell, bgcolor: sheet.headBg, color: sheet.headText, fontWeight: "fontWeightBold", textAlign: "center", whiteSpace: "nowrap", borderTop: edge } as const;
const titleLine = { color: sheet.title, typography: "body1", fontFamily: sheet.fontFamily, fontWeight: "fontWeightBold", textAlign: "center" } as const;

/** Paper wants every filtered row, not the page on screen. */
function usePrinting() {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  return printing;
}

type Props = { role: TeachingRole; rows: readonly TeachingPeriodRow[] };

/** «Bảng chi tiết TKB», as the training office's sample sheet (the Excel «Total» sheet is the same): titles, 13 filterable columns, every value on every row. */
export function TotalSheet({ role, rows }: Props) {
  const [filters, setFilters] = useState<ColumnFilters>({});
  // The page number belongs to one list of rows: other rows or filters start again at page 1.
  const [position, setPosition] = useState<{ of: readonly TeachingPeriodRow[]; page: number }>({ of: rows, page: 0 });
  const printing = usePrinting();
  const sorted = useMemo(() => sortPeriods(rows), [rows]);
  const filtered = useMemo(() => filterByColumns(sorted, filters), [sorted, filters]);
  const page = position.of === filtered ? position.page : 0;
  const shown = printing ? filtered : filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const isFiltered = Object.values(filters).some((off) => off.size > 0);

  return (
    <Box data-teaching-print sx={{ minWidth: 0 }}>
      <Box component="header" sx={{ pb: 2, pt: 2, px: 1 }}>
        <Box sx={{ ...titleLine, width: { xs: "100%", md: percent(6) } }}>CTY TNHH EDURISE GLOBAL<br />TRUNG TÂM TIN HỌC ERG</Box>
        <Box component="h2" sx={{ ...titleLine, m: 0, mt: 1, width: { xs: "100%", md: percent(12) } }}>{teachingTitle("total", role)}</Box>
      </Box>
      {isFiltered ? (
        <Box sx={{ px: 1, pb: 1, "@media print": { display: "none" } }}>
          <ErgButton onClick={() => setFilters({})} size="small" variant="outlined">Bỏ lọc cột</ErgButton>
        </Box>
      ) : null}
      <TableContainer sx={{ maxHeight: "60vh", "@media print": { maxHeight: "none", overflow: "visible" } }}>
        <Table aria-label="Bảng chi tiết tiết dạy" stickyHeader sx={{ borderCollapse: "separate", borderSpacing: 0, fontVariantNumeric: "tabular-nums", minWidth: 1400, "@media print": { minWidth: 0, "& th, & td": { typography: "caption", fontFamily: sheet.fontFamily, px: 0.25 }, "& th": { fontWeight: "fontWeightBold" } } }}>
          <TableHead>
            <TableRow>
              {TOTAL_COLUMNS.map((column) => (
                <TableCell key={column.key} sx={{ ...headCell, width: `${(column.width / TABLE_WIDTH) * 100}%` }}>
                  {column.label}
                  <ColumnFilter
                    label={column.label}
                    off={filters[column.key] ?? NONE}
                    onChange={(off) => setFilters((current) => ({ ...current, [column.key]: off }))}
                    values={() => distinctValues(rows, column.key)}
                  />
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map((row, i) => (
              <TableRow key={`${row.date}-${row.periodNo}-${row.className}-${row.teacherName}-${i}`} sx={{ "&:nth-of-type(even)": { bgcolor: sheet.band } }}>
                {TOTAL_COLUMNS.map((column) => (
                  <TableCell key={column.key} sx={{ ...cell, textAlign: column.align, ...(column.key === "content" ? null : { whiteSpace: "nowrap" }), "@media print": { whiteSpace: "normal" } }}>{column.value(row)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Box sx={{ color: "text.secondary", px: 1, py: 1, textAlign: "right", typography: "body2", "@media print": { display: "none" } }}>
        {filtered.length === 0 && isFiltered ? "Không có tiết nào khớp bộ lọc cột" : `${filtered.length} tiết`}
      </Box>
      {filtered.length > PAGE_SIZE ? (
        <TablePagination
          component="div"
          count={filtered.length}
          labelDisplayedRows={({ count, from, to }) => `${from}–${to} / ${count}`}
          onPageChange={(_, next) => setPosition({ of: filtered, page: next })}
          page={page}
          rowsPerPage={PAGE_SIZE}
          rowsPerPageOptions={[]}
          sx={{ "@media print": { display: "none" } }}
        />
      ) : null}
    </Box>
  );
}
