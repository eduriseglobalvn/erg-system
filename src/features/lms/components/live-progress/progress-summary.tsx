import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { formatTimeVi } from "@/domain/formatters/format-date";
import { ErgRing } from "@/components/erg-mui/erg-card-parts";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type ConnectionState = "live" | "reconnecting" | "lost";

/** "1 giây" .. "5 phút": how long ago the figures on screen were updated. */
function ago(ms: number) {
  const seconds = Math.max(1, Math.round(ms / 1000));
  return seconds < 60 ? `${seconds} giây` : `${Math.round(seconds / 60)} phút`;
}

/**
 * Trực tiếp with the age of the figures; Đang kết nối lại while the page reloads them every 15 s; Mất kết nối only
 * when that reload failed too, with the time of the figures on screen and Thử lại.
 */
export function ConnectionPill({ onRetry, state, updatedAt }: { onRetry?: () => void; state: ConnectionState; updatedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(timer);
  }, []);
  const tint = t.statusTint[state === "live" ? "success" : state === "reconnecting" ? "warning" : "error"];
  const text = state === "live"
    ? `Trực tiếp${updatedAt ? ` · vừa cập nhật ${ago(now - updatedAt)} trước` : ""}`
    : state === "reconnecting"
      ? "Đang kết nối lại · tự tải lại mỗi 15 giây"
      : `Mất kết nối${updatedAt ? ` · số liệu lúc ${formatTimeVi(updatedAt)}` : ""}`;
  return (
    <Box sx={{ alignItems: "center", display: "inline-flex", flexShrink: 0, gap: 1 }}>
      <Box role="status" sx={{ alignItems: "center", bgcolor: tint.bg, borderRadius: `${t.radius.chip}px`, color: tint.color, display: "inline-flex", gap: 0.75, height: 28, px: 1.25, ...t.type.smallStrong }}>
        <Box
          aria-hidden
          component="span"
          sx={{
            animation: state === "live" ? "erg-live-pulse 1.6s ease-in-out infinite" : "none",
            bgcolor: tint.dot,
            borderRadius: "50%",
            height: 8,
            width: 8,
            "@keyframes erg-live-pulse": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.35 } },
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        />
        {text}
      </Box>
      {state === "lost" && onRetry ? <Button onClick={onRetry} size="small" variant="outlined">Thử lại</Button> : null}
    </Box>
  );
}

type Counts = { total: number; completed: number; inProgress: number; notStarted: number };

/** The handed-in ring with its three counts, Cần để ý, Điểm trung bình and Câu sai nhiều nhất (canvas "Bản 2"). */
export function ProgressSummaryCard({ attention, average, counts, topWrong }: { attention: number; average: string; counts: Counts; topWrong: string }) {
  const { total, completed, inProgress, notStarted } = counts;
  const parts = [
    { label: "Đã nộp", value: completed, color: "primary.main" },
    { label: "Đang làm", value: inProgress, color: "success.main" },
    { label: "Chưa mở", value: notStarted, color: t.color.borderStrong },
  ];
  return (
    <Box
      component="section"
      aria-label="Tổng quan bài"
      sx={{
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: `${t.radius.card}px`,
        alignItems: "center",
        display: "grid",
        gridTemplateColumns: { md: "minmax(0, 1fr) 130px 150px 200px", xs: "repeat(2, minmax(0, 1fr))" },
        "& > div": { borderColor: t.color.divider, borderLeft: { md: 1 }, borderLeftColor: { md: t.color.divider }, minWidth: 0, px: 2, py: 1.5 },
        "& > div:first-of-type": { borderLeft: 0, gridColumn: { md: "auto", xs: "1 / -1" } },
      }}
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 2.5 }}>
        <ErgRing label={`${completed} trên ${total} em đã nộp`} percent={total ? (completed / total) * 100 : 0} size={92} stroke={9}>
          <Typography component="span" sx={{ display: "block", fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }} variant="h5">{completed}</Typography>
          <Typography color="text.secondary" component="span" variant="caption">/ {total} nộp</Typography>
        </ErgRing>
        <Box sx={{ display: "grid", flex: 1, gap: 0.75, maxWidth: 260 }}>
          {parts.map((part) => (
            <Box key={part.label} sx={{ alignItems: "center", display: "flex", gap: 1, typography: "body2" }}>
              <Box aria-hidden sx={{ bgcolor: part.color, borderRadius: "50%", height: 8, width: 8 }} />
              {part.label} <Box component="b" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold", ml: "auto" }}>{part.value}</Box>
            </Box>
          ))}
        </Box>
      </Box>
      <Stat label="Cần để ý" tone={attention ? "error.main" : undefined} value={`${attention} em`} />
      <Stat label="Điểm trung bình" value={average} />
      <Stat label="Câu sai nhiều nhất" value={topWrong} />
    </Box>
  );
}

function Stat({ label, tone, value }: { label: string; tone?: string; value: string }) {
  return (
    <div>
      <Typography sx={{ color: "text.secondary", display: "block" }} variant="caption">{label}</Typography>
      <Typography noWrap sx={{ color: tone ?? "text.primary", fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold" }} variant="h6">{value}</Typography>
    </div>
  );
}
