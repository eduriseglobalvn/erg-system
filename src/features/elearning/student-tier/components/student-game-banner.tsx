import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import { loadMyRank, studentRankKeys, type MyRank } from "@/features/elearning/student-tier/api/student-tier-api";
import { NoticeStrip } from "@/features/notifications/components/notice-strip";

export type GameNotice = { id: string; severity: "info" | "success" | "warning"; title: string; text: string };

const EVENT_POLL_MS = 5 * 60_000;
const KEPT = 60;

/** What the admin set for the rank game that a student should see without opening the Rank page: a pause, running and coming XP events, the next reset. */
export function gameNotices(me: Pick<MyRank, "paused" | "nextReset" | "events">, now: number): GameNotice[] {
  const notices: GameNotice[] = [];
  if (me.paused) notices.push({ id: "paused", severity: "warning", title: "Xếp hạng đang tạm đóng", text: "Bảng xếp hạng tạm ẩn, không cộng cũng không trừ XP. Mở lại sẽ không truy thu." });
  for (const event of me.events ?? []) {
    if (Date.parse(event.endsAt) <= now) continue;
    const running = Date.parse(event.startsAt) <= now;
    const boost = event.multiplier > 1 ? `XP ×${event.multiplier.toLocaleString("vi-VN")} · ` : "";
    notices.push({
      // A coming event is shown again once it starts.
      id: `event:${event.id}:${running ? "on" : "soon"}`,
      severity: running ? "success" : "info",
      title: `${running ? "Đang diễn ra" : "Sắp diễn ra"}: ${event.title}`,
      text: `${boost}${formatDateTimeVi(event.startsAt)} → ${formatDateTimeVi(event.endsAt)}${event.note ? ` · ${event.note}` : ""}`,
    });
  }
  if (me.nextReset) notices.push({ id: `reset:${me.nextReset.startsOn}`, severity: "info", title: `Reset rank ngày ${formatDateVi(me.nextReset.startsOn)}`, text: me.nextReset.announcement || me.nextReset.name || "Rank sẽ được xếp lại từ đầu mùa mới." });
  return notices;
}

function readClosed(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Banners for the rank game's events; each stays until the student closes it, on this device. Mount inside NoticeStack. */
export function StudentGameBanner({ accountId, onViewRank }: { accountId: string; onViewRank: () => void }) {
  const key = `erg.student-game-banner.closed.${accountId}`;
  const [closed, setClosed] = useState(() => readClosed(key));
  // Same cache entry as the sidebar's rank; polled so an event the admin adds reaches a student who is already online.
  const mine = useQuery({ queryKey: studentRankKeys.mine(accountId), queryFn: ({ signal }) => loadMyRank(signal), refetchInterval: EVENT_POLL_MS, refetchOnWindowFocus: true, retry: false });
  if (!mine.data) return null;
  const close = (id: string) => {
    const next = [...closed, id].slice(-KEPT);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Storage blocked: still closed until the page reloads.
    }
    setClosed(next);
  };
  // "Now" is when the data was fetched: at most one poll old, and stable between renders.
  return gameNotices(mine.data, mine.dataUpdatedAt)
    .filter((notice) => !closed.includes(notice.id))
    .map((notice) => (
      <NoticeStrip
        key={notice.id}
        severity={notice.severity}
        title={notice.title}
        actions={
          <>
            <Button variant="outlined" color="inherit" size="small" onClick={() => { close(notice.id); onViewRank(); }}>Xem rank</Button>
            <Button variant="text" color="inherit" size="small" onClick={() => close(notice.id)}>Đã hiểu</Button>
          </>
        }
      >
        <Typography variant="body2" sx={{ mt: 0.5, overflowWrap: "anywhere" }}>{notice.text}</Typography>
      </NoticeStrip>
    ));
}
