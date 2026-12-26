/* The student's homework numbers, handed to today's theme banner. Lazy chunk. */
import { createElement, useLayoutEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";

import { usePart } from "@/components/seasonal/new-year/pack";
import { useSeasonMoment } from "@/components/seasonal/new-year/shared/use-season-moment";
import { givenName } from "@/domain/formatters/format-initials";
import type { NewYearPhase } from "@/domain/seasonal/new-year-season";
import type { SeasonHomeworkProps } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { newYearCaption, newYearJourney } from "@/features/elearning/student-dashboard/utils/new-year-journey";
import { swapSeen } from "@/features/elearning/student-dashboard/utils/swap-seen";

const KEY = "erg.ny-done.";

export type StudentNewYearBannerProps = SeasonHomeworkProps & { phase: NewYearPhase };

export default function StudentNewYearBanner({ accountId, completed, more, open, mobile = false, name, state, phase }: StudentNewYearBannerProps) {
  const Part = usePart("student-banner");
  const moment = useSeasonMoment(phase, mobile);
  const ready = state === "ready";
  const journey = newYearJourney(ready ? completed : [], ready ? open : [], ready && more);
  const { done, next } = journey;

  // What changed since the last visit, read once per count (the ref survives strict mode's second run).
  const last = useRef<{ key: string; from: number | null }>(undefined);
  const [seen, setSeen] = useState<{ key: string; from: number | null }>();
  const key = `${accountId}:${done}`;
  useLayoutEffect(() => {
    if (!ready) return;
    if (last.current?.key !== key) last.current = { key, from: swapSeen(KEY + accountId, done) };
    setSeen(last.current);
  }, [accountId, done, key, ready]);

  if (Part === null) return null;
  if (!Part || (ready && !seen)) return <Box aria-hidden sx={{ flexShrink: 0, height: 280 }} />;
  const caption = newYearCaption(journey, state, moment.year);
  // Part comes from the pack's cache, so it is the same component on every render.
  return createElement(Part, {
    ...moment,
    ...caption,
    done,
    items: journey.items.map(({ assignment, n }) => ({ id: assignment.id, n })),
    more: ready && more,
    name: givenName(name),
    next: next ? { title: next.title, dueLabel: next.dueLabel, overdue: next.status === "overdue" } : null,
    prevDone: ready && seen?.key === key ? (seen.from ?? done) : done,
    state,
    total: journey.total,
  });
}
