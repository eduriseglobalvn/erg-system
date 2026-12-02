import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Radio from "@mui/material/Radio";
import Typography from "@mui/material/Typography";

import type { JudgementColumn, JudgementRow, Question } from "@/domain/quiz/types";
import {
  JUDGEMENT_MAX_COLUMNS,
  JUDGEMENT_MIN_COLUMNS,
  nextJudgementId,
  relabelJudgementColumns,
} from "./judgement-columns";

const cellSx = { px: 1.5, py: 0.5, borderBottom: 1, borderColor: "divider", textAlign: "center" } as const;
// With 3+ columns the table scrolls sideways: the statement column stays pinned so it never scrolls out of view.
const statementCellSx = { ...cellSx, textAlign: "left", position: "sticky", left: 0, zIndex: 1, bgcolor: "background.paper", minWidth: 200 } as const;

export function JudgementAuthoring({ question, onChange }: { question: Question; onChange: (next: Question) => void }) {
  const columns = question.judgementColumns ?? [];
  const rows = question.judgementRows ?? [];
  const setColumns = (next: JudgementColumn[]) => {
    const ids = new Set(next.map((column) => column.id));
    // A removed column can no longer be a row's answer.
    onChange({
      ...question,
      judgementColumns: next,
      judgementRows: rows.map((row) => (row.correctColumnId && !ids.has(row.correctColumnId) ? { ...row, correctColumnId: undefined } : row)),
    });
  };
  const setRows = (next: JudgementRow[]) => onChange({ ...question, judgementRows: next });
  const patchRow = (id: string, patch: Partial<JudgementRow>) => setRows(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const addRow = () => setRows([...rows, { id: nextJudgementId("row", rows.map((row) => row.id)), label: "" }]);
  const isYesNo = columns[0]?.label === "Có" && columns[1]?.label === "Không";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Typography variant="body2">Số cột</Typography>
          <IconButton aria-label="Bớt một cột" disabled={columns.length <= JUDGEMENT_MIN_COLUMNS} onClick={() => setColumns(columns.slice(0, -1))} size="small"><RemoveIcon fontSize="small" /></IconButton>
          <Typography aria-live="polite" variant="body2">{columns.length}</Typography>
          <IconButton
            aria-label="Thêm một cột"
            disabled={columns.length >= JUDGEMENT_MAX_COLUMNS}
            onClick={() => setColumns([...columns, { id: nextJudgementId("col", columns.map((column) => column.id)), label: "" }])}
            size="small"
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Box>
        <Button
          onClick={() => setColumns(relabelJudgementColumns(columns, isYesNo ? ["Đúng", "Sai"] : ["Có", "Không"]))}
          size="small"
          variant="outlined"
        >
          {isYesNo ? "Đổi sang Đúng / Sai" : "Đổi sang Có / Không"}
        </Button>
      </Box>
      <Box sx={{ overflowX: "auto", maxWidth: "100%" }}>
        <Box component="table" sx={{ borderCollapse: "collapse", width: "100%", minWidth: "max-content" }}>
          <thead>
            <tr>
              <Box component="th" sx={statementCellSx}>Nhận định</Box>
              {columns.map((column, index) => (
                <Box component="th" key={column.id} sx={cellSx}>
                  <InputBase
                    inputProps={{ "aria-label": `Nhãn cột ${index + 1}`, style: { textAlign: "center" } }}
                    onChange={(e) => setColumns(columns.map((c) => (c.id === column.id ? { ...c, label: e.target.value } : c)))}
                    placeholder={`Cột ${index + 1}`}
                    sx={{ width: "11ch" }}
                    value={column.label}
                  />
                </Box>
              ))}
              <Box component="th" sx={cellSx} />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <Box component="tr" key={row.id} role="radiogroup" aria-label={`Cột đúng của nhận định ${index + 1}`}>
                <Box component="td" sx={statementCellSx}>
                  <InputBase
                    fullWidth
                    inputProps={{ "aria-label": `Nhận định ${index + 1}` }}
                    onChange={(e) => patchRow(row.id, { label: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.nativeEvent.isComposing || e.keyCode === 229 || e.key !== "Enter" || index !== rows.length - 1 || !row.label.trim()) return;
                      e.preventDefault();
                      addRow();
                    }}
                    placeholder="Nhập nhận định"
                    value={row.label}
                  />
                </Box>
                {columns.map((column, columnIndex) => (
                  <Box component="td" key={column.id} sx={cellSx}>
                    <Radio
                      checked={row.correctColumnId === column.id}
                      slotProps={{ input: { "aria-label": `Nhận định ${index + 1} đúng là ${column.label || `cột ${columnIndex + 1}`}` } }}
                      name={`judgement-${question.id}-${row.id}`}
                      onChange={() => patchRow(row.id, { correctColumnId: column.id })}
                      size="small"
                      value={column.id}
                    />
                  </Box>
                ))}
                <Box component="td" sx={cellSx}>
                  <IconButton aria-label={`Xóa nhận định ${index + 1}`} disabled={rows.length <= 1} onClick={() => setRows(rows.filter((r) => r.id !== row.id))} size="small"><DeleteOutlineIcon fontSize="small" /></IconButton>
                </Box>
              </Box>
            ))}
          </tbody>
        </Box>
      </Box>
      <Button onClick={addRow} sx={{ alignSelf: "flex-start" }} variant="text">+ Thêm nhận định</Button>
    </Box>
  );
}
