import { useEffect, useRef, useState } from "react";

import { feedEvents, type FeedEvent } from "@/features/lms/components/live-progress/class-overview-model";
import type { StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";

const KEEP = 5;

/** "Vừa xảy ra": the last few changes seen on this assignment since the page opened it. */
export function useLiveFeed(assignmentId: string, rows: StudentProgressRow[]): FeedEvent[] {
  const previous = useRef<{ id: string; rows: Map<string, StudentProgressRow> }>({ id: "", rows: new Map() });
  const [feed, setFeed] = useState<{ id: string; events: FeedEvent[] }>({ id: assignmentId, events: [] });

  useEffect(() => {
    const before = previous.current.id === assignmentId ? previous.current.rows : new Map<string, StudentProgressRow>();
    previous.current = { id: assignmentId, rows: new Map(rows.map((row) => [row.id, row])) };
    const events = feedEvents(before, rows, Date.now());
    if (!events.length) return;
    setFeed((current) => ({ id: assignmentId, events: [...events, ...(current.id === assignmentId ? current.events : [])].slice(0, KEEP) }));
  }, [assignmentId, rows]);

  return feed.id === assignmentId ? feed.events : [];
}
