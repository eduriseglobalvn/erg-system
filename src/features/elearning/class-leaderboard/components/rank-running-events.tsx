import { useQuery } from "@tanstack/react-query";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { todayInput } from "@/domain/formatters/format-date";
import { classLeaderboardKeys, loadRankSettings } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { EventBanner, gameNotices, useMinuteClock } from "@/features/elearning/student-tier/components/student-game-banner";
import type { GraphQlPortal } from "@/lib/graphql-client";

/** For teachers, read-only: the rank pause, XP events and next reset the admin set, exactly as their students see them in the banner. */
export function RankRunningEvents({ portal }: { portal: GraphQlPortal }) {
  const settings = useQuery({ queryKey: classLeaderboardKeys.settings(portal), queryFn: ({ signal }) => loadRankSettings(portal, signal), retry: false });
  const now = useMinuteClock();
  if (!settings.data) return null;
  const today = todayInput();
  const nextReset = settings.data.resets.filter((reset) => reset.startsOn >= today).sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0] ?? null;
  const notices = gameNotices({ paused: settings.data.rankPaused, nextReset, events: settings.data.events }, now);
  if (!notices.length) return null;
  return (
    <Stack spacing={1} sx={{ mb: 2 }}>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>Học sinh đang thấy các banner này trên mọi trang:</Typography>
      {notices.map((notice) => <EventBanner key={notice.id} notice={notice} now={now} />)}
    </Stack>
  );
}
