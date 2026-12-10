import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { HotspotMarker, HotspotReviewArea } from "@/components/quiz/questions/hotspot-question/hotspot-marks";
import type { AnswerReview } from "@/features/lms/components/live-progress/live-answer-review";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const markTone = { c: "success", w: "error", p: "info", "-": "text" } as const;

/** The student's points on the question image with the correct areas; coordinates only when there is no image. */
function HotspotReview({ hotspot }: { hotspot: NonNullable<AnswerReview["hotspot"]> }) {
  if (!hotspot.image?.url) return null;
  return (
    <Box sx={{ position: "relative", mt: 1, width: "100%", maxWidth: 280, lineHeight: 0 }}>
      <Box component="img" alt="Ảnh của câu hỏi" src={hotspot.image.url} sx={{ display: "block", width: "100%", height: "auto", borderRadius: `${t.radius.sm}px` }} />
      {hotspot.areas.map((area) => <HotspotReviewArea area={area} key={area.id} />)}
      {hotspot.points.map((point, index) => <HotspotMarker key={index} x={point.x} y={point.y} />)}
    </Box>
  );
}

/** "Em chọn" against "Đáp án đúng", part by part; shared by the chip popover and the drawer. `meta`: e.g. time on the question. */
export function AnswerReviewDetail({ review, classWrong, meta }: { review: AnswerReview; classWrong?: { wrong: number; answered: number }; meta?: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" component="p" sx={{ color: "text.secondary" }}>
        {`Câu ${review.number} · ${review.kindLabel}`}
        {classWrong ? ` · cả lớp ${classWrong.wrong}/${classWrong.answered} em sai` : ""}
        {meta ? ` · ${meta}` : ""}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: "fontWeightMedium", mb: 0.5 }}>{review.title}</Typography>
      {review.lines.length === 0 ? <Typography variant="body2" sx={{ color: "text.secondary" }}>Em chưa làm câu này.</Typography> : null}
      <Box component="dl" sx={{ m: 0, display: "grid", gap: 0.25 }}>
        {review.lines.map((line, index) => (
          <Box key={index} sx={{ typography: "body2" }}>
            {line.label ? <Box component="dt" sx={{ color: "text.secondary", typography: "caption" }}>{line.label}</Box> : null}
            <Box component="dd" sx={{ m: 0 }}>
              <Box component="span" sx={{ color: line.right ? "success.main" : "error.main" }}>{`Em chọn: ${line.chosen}`}</Box>
              {line.right ? null : <Box component="span" sx={{ display: "block" }}>{`Đáp án đúng: ${line.correct}`}</Box>}
            </Box>
          </Box>
        ))}
      </Box>
      {review.hotspot ? <HotspotReview hotspot={review.hotspot} /> : null}
    </Box>
  );
}

/**
 * One question as a small chip ("3"), coloured by the mark; hover, keyboard focus or a tap opens what the student
 * gave and the expected answer. The number is the package order, not the student's shuffled order.
 */
/** `square`: fills a grid cell as a square (the student drawer); otherwise the compact pill of the table row. */
export function ReviewChip({ review, classWrong, square }: { review: AnswerReview; classWrong?: { wrong: number; answered: number }; square?: boolean }) {
  const tone = markTone[review.mark];
  const filled = review.mark !== "-";
  return (
    <Tooltip
      arrow
      describeChild
      enterTouchDelay={0}
      leaveTouchDelay={8000}
      slotProps={{ tooltip: { sx: { bgcolor: "background.paper", color: "text.primary", border: 1, borderColor: "divider", boxShadow: t.shadow.float, maxWidth: 320, p: 1.5 } }, arrow: { sx: { color: "background.paper" } } }}
      title={<AnswerReviewDetail classWrong={classWrong} review={review} />}
    >
      <Box
        aria-label={`Câu ${review.number}`}
        component="span"
        role="button"
        tabIndex={0}
        sx={{
          alignItems: "center",
          bgcolor: filled && tone !== "text" ? `${tone}.main` : "transparent",
          border: 1,
          borderColor: filled ? "transparent" : "divider",
          borderRadius: `${t.radius.sm}px`,
          color: filled && tone !== "text" ? `${tone}.contrastText` : "text.secondary",
          cursor: "pointer",
          display: "inline-flex",
          justifyContent: "center",
          ...(square ? { aspectRatio: "1", width: "100%" } : { height: 24, minWidth: 28, px: 0.75 }),
          typography: "caption",
          fontWeight: "fontWeightMedium",
          "&:focus-visible": { outline: 2, outlineStyle: "solid", outlineColor: "primary.main", outlineOffset: 1 },
        }}
      >
        {review.number}
      </Box>
    </Tooltip>
  );
}
