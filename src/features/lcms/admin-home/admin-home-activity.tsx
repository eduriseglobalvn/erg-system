import { useState } from "react";
import Box from "@mui/material/Box";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import { useHomeActivity } from "@/features/lms/home-activity/home-activity-api";
import type { ActivityRange, HomeActivity } from "@/features/lms/home-activity/home-activity-model";
import { ActivityHoursPanel, ActivityRangeTabs, ActivityTrendPanel } from "@/features/lms/home-activity/home-activity-panels";

const ALL = "all";

/**
 * Admin home charts: hand-ins per day (7 / 30 / 90 days, one school or all) and today by hour.
 * `all` is the page's one all-schools read; choosing a school reads that school on its own.
 */
export function AdminHomeActivity({ all, live, loading, schools }: {
  all: HomeActivity | null | undefined;
  live: boolean;
  loading: boolean;
  schools: ReadonlyArray<{ id: string; name: string }>;
}) {
  const [range, setRange] = useState<ActivityRange>(30);
  const [schoolId, setSchoolId] = useState(ALL);
  const filtered = useHomeActivity(schoolId === ALL ? null : schoolId, live, schoolId !== ALL);
  const shown = schoolId === ALL ? all : filtered.data;
  const pending = schoolId === ALL ? loading : filtered.isPending;

  return (
    <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", lg: "minmax(0,2fr) minmax(300px,1fr)" } }}>
      <ActivityTrendPanel
        actions={
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
            {schools.length > 1 ? (
              <ErgSelect
                fullWidth={false}
                onChange={(event) => setSchoolId(event.target.value)}
                options={[{ label: "Tất cả trường", value: ALL }, ...schools.map((school) => ({ label: school.name, value: school.id }))]}
                size="small"
                slotProps={{ htmlInput: { "aria-label": "Lọc theo trường" } }}
                sx={{ maxWidth: 240, minWidth: 180 }}
                value={schoolId}
              />
            ) : null}
            <ActivityRangeTabs onChange={setRange} range={range} />
          </Box>
        }
        days={shown?.days}
        loading={pending}
        range={range}
        title="Bài nộp theo ngày"
      />
      <ActivityHoursPanel hours={shown?.hours} live={live} loading={pending} />
    </Box>
  );
}
