import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";

import type { ErgMetricItem } from "@/components/erg-mui/erg-metric-card";
import { noelKpiSx } from "@/themes/erg-seasonal-noel-kpi";

import { NoelIcon, type NoelIconName } from "./noel-icons";

const ICONS: NoelIconName[] = ["tree", "ginger", "gift", "bell"];
const COUNT_MS = 900;

const prefersStill = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts a number up from 0 once when it first shows; text values and reduced motion show immediately. */
export function useCountUp(value: ErgMetricItem["value"]) {
  const parts = typeof value === "number" ? { n: value, suffix: "" } : typeof value === "string" ? /^(\d+)(%?)$/.exec(value) && { n: Number(/^(\d+)/.exec(value)?.[1]), suffix: value.endsWith("%") ? "%" : "" } : null;
  const target = parts ? parts.n : null;
  const still = target === null || prefersStill();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (still || target === null) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / COUNT_MS);
      setShown(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still, target]);
  const current = still ? target : shown;
  return parts && current !== null ? `${current}${parts.suffix}` : null;
}

function CellValue({ value }: { value: ErgMetricItem["value"] }) {
  const counted = useCountUp(value);
  const empty = value === null || value === undefined || value === "";
  return <Box sx={noelKpiSx.value}>{empty ? "—" : counted ?? value}</Box>;
}

/** Christmas stats row: four cards in banner colours standing in snow. Takes the same items as ErgMetricStrip. */
export function NoelKpiStrip({ items, loading = false }: { items: ErgMetricItem[]; loading?: boolean }) {
  return (
    <Box aria-label="Số liệu chính" component="section" data-testid="noel-kpi-strip" sx={noelKpiSx.root}>
      {items.slice(0, 4).map((item, index) => {
        const body = (
          <>
            <NoelIcon name={ICONS[index % 4]} size={60} strokeWidth={1.3} />
            <Box sx={noelKpiSx.label}>{item.label}</Box>
            {loading ? <Skeleton height={56} sx={{ bgcolor: "rgba(255,255,255,0.25)", mt: 1.5 }} width="45%" /> : <CellValue value={item.value} />}
            <Box sx={noelKpiSx.hint}>{loading ? " " : item.hint}</Box>
          </>
        );
        return item.onClick || item.href ? (
          <ButtonBase component={item.href ? "a" : "button"} href={item.href} key={item.label} onClick={item.onClick} sx={noelKpiSx.cell(index)}>{body}</ButtonBase>
        ) : (
          <Box key={item.label} sx={noelKpiSx.cell(index)}>{body}</Box>
        );
      })}
    </Box>
  );
}
