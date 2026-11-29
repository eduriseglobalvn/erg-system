import LinearProgress from "@mui/material/LinearProgress";

/** Thin determinate bar for "done / total" counters. */
export function MobileProgress({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return <LinearProgress aria-label={label} sx={{ borderRadius: 999, height: 6, mt: 1 }} value={pct} variant="determinate" />;
}
