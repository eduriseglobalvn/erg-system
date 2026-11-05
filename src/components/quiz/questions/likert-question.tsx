import Box from "@mui/material/Box";
import CheckIcon from "@mui/icons-material/Check";
import type { ChangeEvent } from "react";

import { QuestionBodyWithImage } from "@/components/quiz/questions/shared";
import type { QuestionComponentProps } from "@/components/quiz/questions/types";
import type { LikertRow, LikertScalePoint } from "@/domain/quiz/types";

export function LikertQuestion({
  question,
  value,
  onChange,
  submitted = false,
  reviewMode = false,
  editable = false,
  onQuestionChange,
}: QuestionComponentProps) {
  const rows = question.likertRows ?? [];
  const scale = question.likertScale ?? [];
  const responses = value.likertResponses ?? {};

  function emitRowsAndScale(nextRows: LikertRow[] = rows, nextScale: LikertScalePoint[] = scale) {
    onQuestionChange?.({ ...question, likertRows: nextRows, likertScale: nextScale });
  }

  function updateRow(rowId: string, patch: Partial<LikertRow>) {
    emitRowsAndScale(rows.map((row) => (row.id === rowId ? { ...row, ...patch } : row)));
  }

  function addRow() {
    emitRowsAndScale([
      ...rows,
      {
        id: createRuntimeId("likert-row"),
        label: `Criteria ${rows.length + 1}`,
      },
    ]);
  }

  function removeRow(rowId: string) {
    emitRowsAndScale(rows.filter((row) => row.id !== rowId));
  }

  function updateScalePoint(pointId: string, patch: Partial<LikertScalePoint>) {
    emitRowsAndScale(
      rows,
      scale.map((point) => (point.id === pointId ? { ...point, ...patch } : point)),
    );
  }

  function addScalePoint() {
    emitRowsAndScale(rows, [
      ...scale,
      {
        id: createRuntimeId("likert-scale"),
        label: `Level ${scale.length + 1}`,
        value: scale.length + 1,
      },
    ]);
  }

  function removeScalePoint(pointId: string) {
    emitRowsAndScale(rows, scale.filter((point) => point.id !== pointId));
  }

  const wrapperSx = {
    bgcolor: "common.white",
    borderRadius: 2,
    boxShadow: "0 16px 36px rgba(0,0,136,0.06), 0 0 0 1px rgba(0,0,136,0.08)",
    overflowX: "auto",
  } as const;
  const tableSx = { borderCollapse: "collapse", minWidth: 1040, textAlign: "left", width: "100%" } as const;
  const headRowSx = { bgcolor: "rgba(247,248,255,0.92)" } as const;
  const criteriaHeadSx = {
    color: "text.secondary",
    fontWeight: "fontWeightBold",
    letterSpacing: "0.02em",
    p: 2.5,
    textTransform: "uppercase",
    typography: "body2",
    width: "34%",
  } as const;
  const scaleHeadSx = { color: "text.secondary", fontWeight: "fontWeightBold", p: 2, textAlign: "center", typography: "body2" } as const;
  const bodyRowSx = { borderTop: "1px solid rgba(0,0,136,0.08)" } as const;
  const labelCellSx = { color: "#172033", fontSize: "var(--quiz-readable-size)", fontWeight: "fontWeightMedium", p: 2.5 } as const;
  const cellSx = { p: 1.5, textAlign: "center" } as const;
  const cellInnerSx = {
    alignItems: "center",
    border: "1px solid transparent",
    borderRadius: 1.5,
    display: "flex",
    justifyContent: "center",
    mx: "auto",
    minHeight: "var(--quiz-control-height)",
    minWidth: 112,
    width: "100%",
  } as const;
  const checkBoxSx = { alignItems: "center", borderRadius: 1, display: "grid", height: 28, placeItems: "center", width: 28 } as const;

  if (editable && onQuestionChange) {
    return (
      <QuestionBodyWithImage question={question}>
        <Box className="quiz-answer-region-wide" sx={wrapperSx}>
          <Box component="table" sx={tableSx}>
            <Box component="thead" sx={headRowSx}>
              <tr>
                <Box component="th" sx={criteriaHeadSx}>
                  Criteria
                </Box>
                {scale.map((point) => (
                  <Box component="th" key={point.id} sx={scaleHeadSx}>
                    <Box
                      component="input"
                      type="number"
                      className="quiz-runtime-edit-input"
                      value={point.value}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => updateScalePoint(point.id, { value: Number(event.target.value) })}
                      aria-label={`Scale value ${point.value}`}
                      sx={{ color: "#000088", display: "block", fontWeight: "fontWeightBold", maxWidth: 80, mx: "auto", textAlign: "center", typography: "h3" }}
                    />
                    <Box
                      component="input"
                      className="quiz-runtime-edit-input"
                      value={point.label}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => updateScalePoint(point.id, { label: event.target.value })}
                      aria-label={point.label}
                      sx={{ color: "text.secondary", fontWeight: "fontWeightBold", mt: 0.5, textAlign: "center", typography: "body2" }}
                    />
                    {scale.length > 2 ? (
                      <Box component="button" type="button" className="quiz-runtime-edit-remove" onClick={() => removeScalePoint(point.id)} sx={{ mt: 1 }}>
                        Remove
                      </Box>
                    ) : null}
                  </Box>
                ))}
                <Box component="th" sx={{ p: 2, textAlign: "center" }}>
                  <Box component="button" type="button" className="quiz-runtime-edit-add" onClick={addScalePoint} sx={{ minHeight: 36, px: 1.5, typography: "caption" }}>
                    Add scale
                  </Box>
                </Box>
              </tr>
            </Box>
            <tbody>
              {rows.map((row) => (
                <Box component="tr" key={row.id} sx={bodyRowSx}>
                  <Box component="td" sx={labelCellSx}>
                    <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
                      <Box
                        component="input"
                        className="quiz-runtime-edit-input"
                        value={row.label}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => updateRow(row.id, { label: event.target.value })}
                        aria-label={row.label}
                        sx={{ color: "#172033", fontSize: "var(--quiz-readable-size)", fontWeight: "fontWeightMedium" }}
                      />
                      {rows.length > 1 ? (
                        <Box component="button" type="button" className="quiz-runtime-edit-remove" onClick={() => removeRow(row.id)}>
                          Remove
                        </Box>
                      ) : null}
                    </Box>
                  </Box>
                  {scale.map((point) => (
                    <Box component="td" key={point.id} sx={cellSx}>
                      <Box sx={{ ...cellInnerSx, bgcolor: "common.white" }}>
                        <Box component="span" sx={{ ...checkBoxSx, bgcolor: "action.hover", color: "transparent" }}>
                          <CheckIcon />
                        </Box>
                      </Box>
                    </Box>
                  ))}
                  <Box component="td" sx={{ p: 1.5 }} />
                </Box>
              ))}
            </tbody>
          </Box>
        </Box>
        <Box component="button" type="button" className="quiz-runtime-edit-add" onClick={addRow}>
          Add criteria
        </Box>
      </QuestionBodyWithImage>
    );
  }

  return (
    <QuestionBodyWithImage question={question}>
      <Box className="quiz-answer-region-wide" sx={wrapperSx}>
        <Box component="table" sx={tableSx}>
          <Box component="thead" sx={headRowSx}>
            <tr>
              <Box component="th" sx={criteriaHeadSx}>
                Tiêu chí
              </Box>
              {scale.map((point) => (
                <Box component="th" key={point.id} sx={scaleHeadSx}>
                  <Box component="span" sx={{ color: "#000088", display: "block", fontWeight: "fontWeightBold", typography: "h3" }}>{point.value}</Box>
                  <span>{point.label}</span>
                </Box>
              ))}
            </tr>
          </Box>
          <tbody>
            {rows.map((row) => (
              <Box component="tr" key={row.id} sx={bodyRowSx}>
                <Box component="td" sx={labelCellSx}>{row.label}</Box>
                {scale.map((point) => {
                  const active = responses[row.id] === point.id;

                  return (
                    <Box component="td" key={point.id} sx={cellSx}>
                      <Box
                        component="button"
                        type="button"
                        disabled={submitted}
                        aria-label={`${row.label}: ${point.label}`}
                        onClick={() =>
                          onChange({
                            likertResponses: {
                              ...responses,
                              [row.id]: point.id,
                            },
                          })
                        }
                        sx={{
                          ...cellInnerSx,
                          bgcolor: active ? "transparent" : "common.white",
                          boxShadow: active ? "none" : undefined,
                          cursor: "pointer",
                          outline: "none",
                          transition: "background-color 150ms ease, border-color 150ms ease",
                          "&:hover": active ? undefined : { bgcolor: "rgba(0,0,136,0.035)", borderColor: "rgba(0,0,136,0.18)" },
                          "&:disabled": { cursor: "default" },
                        }}
                      >
                        <Box
                          component="span"
                          sx={{
                            ...checkBoxSx,
                            bgcolor: active ? "#000088" : "action.hover",
                            boxShadow: active ? "0 8px 18px rgba(0,0,136,0.16)" : undefined,
                            color: active ? "common.white" : "transparent",
                            transition: "background-color 150ms ease",
                          }}
                        >
                          <CheckIcon />
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            ))}
          </tbody>
        </Box>
      </Box>
      {reviewMode ? (
        <Box component="p" sx={{ color: "text.secondary", fontWeight: "fontWeightMedium", m: 0, typography: "body2" }}>
          Câu khảo sát đã được ghi nhận, không có đúng sai tuyệt đối.
        </Box>
      ) : null}
    </QuestionBodyWithImage>
  );
}

function createRuntimeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 1000)}`;
}
