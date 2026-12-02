import { memo } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

/**
 * Per-question result from `progress:<assignmentId>`: one character per question in quiz order
 * (`c` đúng, `w` sai, `p` đã làm nhưng chờ chấm, `-` chưa làm).
 */
const MARKS = {
  c: { label: "Đúng", glyph: "✓", bg: "success.main", fg: "success.contrastText" },
  w: { label: "Sai", glyph: "✕", bg: "error.main", fg: "error.contrastText" },
  p: { label: "Chờ chấm", glyph: "", bg: "info.main", fg: "info.contrastText" },
  "-": { label: "Chưa làm", glyph: "", bg: "transparent", fg: "text.secondary" },
} as const;

type MarkCode = keyof typeof MARKS;
const markOf = (code: string | undefined) => MARKS[(code ?? "-") as MarkCode] ?? MARKS["-"];

export const markLabel = (code: string | undefined, index: number) => `Câu ${index + 1}: ${markOf(code).label}`;

/** "Số bạn sai" for each question across the given rows (rows without marks count nowhere). */
export function wrongCountsByQuestion(marksList: ReadonlyArray<string | undefined>): number[] {
  const length = Math.max(0, ...marksList.map((marks) => marks?.length ?? 0));
  const counts = new Array<number>(length).fill(0);
  for (const marks of marksList) {
    for (let index = 0; index < (marks?.length ?? 0); index++) if (marks?.[index] === "w") counts[index]++;
  }
  return counts;
}

/** Glyphs only from 14px up; below that the outline (chưa làm) vs fill still tells cells apart. */
const GLYPH_MIN = 14;

function MarkCell({ code, current, index, size }: { code: string; current: boolean; index: number; size: number }) {
  const mark = markOf(code);
  const label = markLabel(code, index) + (current ? " (đang xem)" : "");
  return (
    <Box
      aria-label={label}
      component="span"
      role="img"
      // Native title, not MUI Tooltip: a 45 × 57 grid would mount thousands of tooltip instances.
      title={label}
      sx={{
        alignItems: "center",
        bgcolor: mark.bg,
        border: 1,
        borderColor: code === "-" || !(code in MARKS) ? "divider" : "transparent",
        borderRadius: 0.5,
        color: mark.fg,
        display: "inline-flex",
        flexShrink: 0,
        height: size,
        justifyContent: "center",
        lineHeight: 1,
        outline: current ? 2 : 0,
        outlineColor: "text.primary",
        outlineOffset: 1,
        outlineStyle: current ? "solid" : "none",
        typography: "caption",
        width: size,
      }}
    >
      {size >= GLYPH_MIN ? mark.glyph : null}
    </Box>
  );
}

/** One small square per question; `current` (0-based) is outlined. Wraps to the width it gets. */
export const QuestionMarksStrip = memo(function QuestionMarksStrip({
  current,
  marks,
  size = 14,
}: {
  current?: number;
  marks: string;
  size?: number;
}) {
  return (
    <Box aria-label="Kết quả từng câu" role="group" sx={{ display: "flex", flexWrap: "wrap", gap: "2px", py: "2px", pl: "2px" }}>
      {Array.from(marks, (code, index) => (
        <MarkCell code={code} current={current === index} index={index} key={index} size={size} />
      ))}
    </Box>
  );
});

type MatrixRow = { id: string; name: string; marks?: string; current?: number };

const CELL = 20;
const stickyLeft = { position: "sticky", left: 0, zIndex: 1, bgcolor: "background.paper" } as const;
const cellSx = { p: "2px", textAlign: "center", borderBottom: 1, borderColor: "divider" } as const;

/** "Theo câu hỏi": students × questions, sticky names and numbers, and "Số bạn sai" under each question. */
export function QuestionMarksMatrix({ rows }: { rows: MatrixRow[] }) {
  const withMarks = rows.filter((row) => row.marks);
  const wrong = wrongCountsByQuestion(withMarks.map((row) => row.marks));
  if (!wrong.length) {
    return (
      <Typography variant="body2" sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>
        Chưa có kết quả từng câu. Kết quả hiện khi học sinh bắt đầu làm bài.
      </Typography>
    );
  }
  const most = Math.max(...wrong);
  return (
    <Box component="table" sx={{ borderCollapse: "separate", borderSpacing: 0, typography: "caption", "& th": { fontWeight: "fontWeightMedium" } }}>
      <Box component="thead">
        <Box component="tr">
          <Box component="th" scope="col" sx={{ ...cellSx, ...stickyLeft, top: 0, zIndex: 2, px: 1.5, textAlign: "left" }}>Học sinh</Box>
          {wrong.map((_, index) => (
            <Box component="th" key={index} scope="col" sx={{ ...cellSx, position: "sticky", top: 0, bgcolor: "background.paper", minWidth: CELL + 4, color: "text.secondary" }}>
              {index + 1}
            </Box>
          ))}
        </Box>
      </Box>
      <Box component="tbody">
        {withMarks.map((row) => (
          <Box component="tr" key={row.id}>
            <Box component="th" scope="row" sx={{ ...cellSx, ...stickyLeft, px: 1.5, textAlign: "left", whiteSpace: "nowrap", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis" }}>
              {row.name}
            </Box>
            {wrong.map((_, index) => (
              <Box component="td" key={index} sx={cellSx}>
                <MarkCell code={row.marks?.[index] ?? "-"} current={row.current === index} index={index} size={CELL} />
              </Box>
            ))}
          </Box>
        ))}
      </Box>
      <Box component="tfoot">
        <Box component="tr">
          <Box component="th" scope="row" sx={{ ...cellSx, ...stickyLeft, px: 1.5, textAlign: "left", whiteSpace: "nowrap" }}>Số bạn sai</Box>
          {wrong.map((count, index) => (
            <Box
              aria-label={`Câu ${index + 1}: ${count} bạn sai`}
              component="td"
              key={index}
              sx={{ ...cellSx, color: count ? "error.main" : "text.secondary", fontWeight: count && count === most ? "fontWeightBold" : undefined }}
            >
              {count}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
