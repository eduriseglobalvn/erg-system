import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgTable } from "@/components/erg-mui/erg-table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

const blue = "var(--erg-blue)";

export function HotspotMock() {
  const [point, setPoint] = useState({ x: 62, y: 42 });

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "info.main", borderRadius: 1, minHeight: 320, overflow: "hidden", position: "relative" }}>
        <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "info.main", borderRadius: 1, boxShadow: 1, height: 128, left: "12%", p: 2, position: "absolute", top: "18%", width: 176 }}>
          <Box sx={{ bgcolor: "divider", borderRadius: 9999, height: 12, width: 96 }} />
          <Box sx={{ bgcolor: "action.hover", borderRadius: 1, height: 80, mt: 2 }} />
        </Box>
        <ButtonBase
          onClick={() => setPoint({ x: 66, y: 48 })}
          sx={{
            alignItems: "flex-start",
            bgcolor: "background.paper",
            border: "1px dashed",
            borderColor: blue,
            borderRadius: 1,
            color: blue,
            height: 112,
            justifyContent: "flex-start",
            left: "58%",
            p: 2,
            position: "absolute",
            textAlign: "left",
            top: "34%",
            width: 160,
          }}
          type="button"
        >
          <Typography component="span" variant="subtitle2">Vùng đúng: thông tin phiên bản</Typography>
        </ButtonBase>
        <ButtonBase
          aria-label="Điểm đã chọn"
          onClick={() => setPoint({ x: 24, y: 55 })}
          sx={{
            bgcolor: "var(--erg-red)",
            border: 4,
            borderColor: "common.white",
            borderRadius: 1,
            boxShadow: 1,
            height: 28,
            left: `${point.x}%`,
            position: "absolute",
            top: `${point.y}%`,
            transform: "translate(-50%, -50%)",
            width: 28,
          }}
          type="button"
        />
      </Box>
      <Typography color="text.secondary" variant="subtitle2">Bấm vùng nét đứt để đặt điểm nóng đúng.</Typography>
    </Box>
  );
}

export function LikertMock() {
  const rows = ["Em hiểu bài hôm nay", "Em tự tin làm bài tập", "Em muốn luyện thêm"];
  const columns = ["1", "2", "3", "4", "5"];
  const [answers, setAnswers] = useState<Record<string, string>>({
    "Em hiểu bài hôm nay": "4",
    "Em tự tin làm bài tập": "3",
    "Em muốn luyện thêm": "5",
  });

  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, overflowX: "auto" }}>
      <ErgTable sx={{ minWidth: 640 }}>
        <TableHead>
          <TableRow>
            <TableCell>Tiêu chí</TableCell>
            {columns.map((column) => (
              <TableCell key={column} align="center">{column}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row}>
              <TableCell>{row}</TableCell>
              {columns.map((column) => (
                <TableCell key={column} align="center">
                  <ButtonBase
                    aria-label={`${row}: ${column}`}
                    onClick={() => setAnswers((current) => ({ ...current, [row]: column }))}
                    sx={{
                      bgcolor: answers[row] === column ? blue : "background.paper",
                      border: 1,
                      borderColor: answers[row] === column ? blue : "divider",
                      borderRadius: 1,
                      height: 32,
                      transition: "background-color 150ms, border-color 150ms",
                      width: 32,
                    }}
                    type="button"
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </ErgTable>
    </Box>
  );
}
