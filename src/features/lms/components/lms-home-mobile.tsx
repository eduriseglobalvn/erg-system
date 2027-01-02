import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FingerprintRoundedIcon from "@mui/icons-material/FingerprintRounded";

import { NewYearStaffSlot } from "@/features/seasonal/components/new-year-staff-slot";
import { NoelScene } from "@/components/seasonal/noel-scene";
import { useNoelPhase } from "@/themes/use-noel-phase";
import type { AssignmentRun } from "@/domain/school/classroom-types";
import { HomeOpenRunsCard, HomeTodoCard } from "@/features/lms/components/lms-home-cards";
import { sortTodayLessons, TodayLessonsPanel, useTodayLessons } from "@/features/lms/components/lms-home-today-lessons";
import { useTimekeepingToday } from "@/features/timekeeping/api/timekeeping-query";
import type { TodayView } from "@/features/timekeeping/api/timekeeping-types";
import { hhmm, weekdayDateVi } from "@/features/timekeeping/components/punch/punch-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const { color, radius } = t;
const cardSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${radius.card}px`, minWidth: 0 } as const;

/** Design N1: teacher "Hôm nay" on the phone. */
export function LmsHomeMobile({
  average, canPunch, classLabel, noSchool, runs, supportCount, teacherName, unreadCount,
  onAssign, onNavigate, onOpenHomework, onOpenNotifications, onOpenProgress, onOpenSchedule, onOpenTimekeeping,
}: {
  average: number | null; canPunch: boolean; classLabel?: string; noSchool: boolean; runs: AssignmentRun[]; supportCount: number | null; teacherName: string; unreadCount: number;
  onAssign: () => void; onNavigate: (href: string) => void; onOpenHomework: () => void; onOpenNotifications?: () => void;
  onOpenProgress: () => void; onOpenSchedule: () => void; onOpenTimekeeping: () => void;
}) {
  const lessons = useTodayLessons();
  const punch = useTimekeepingToday(canPunch);
  const now = new Date();
  const noelNow = useNoelPhase();
  const sorted = sortTodayLessons([...lessons.events]);
  const lessonCount = lessons.isLoading || lessons.isError ? "" : ` · ${sorted.length ? `${sorted.length} buổi dạy hôm nay` : "Không có buổi dạy"}`;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pb: 2, pt: 1, px: 2 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.5, justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h1" variant="h2">{greetingFor(now.getHours())}, {teacherName}</Typography>
          <Typography color="text.secondary" sx={t.type.small}>{weekdayDateVi(now)}{lessonCount}</Typography>
        </Box>
        <Button onClick={onAssign} startIcon={<AddRoundedIcon />} sx={{ flexShrink: 0, minHeight: 40 }} variant="outlined">Giao bài</Button>
      </Box>

      {noelNow ? <NoelScene phase={noelNow} /> : <NewYearStaffSlot portal="lms" />}

      {canPunch && punch.data ? <PunchCard today={punch.data} onOpen={onOpenTimekeeping} /> : null}

      <TodayLessonsPanel noSchool={noSchool} onOpenSchedule={onOpenSchedule} />
      <HomeTodoCard onOpenHomework={onOpenHomework} onOpenNotifications={onOpenNotifications} onOpenSupport={onOpenProgress} runs={runs} supportCount={supportCount} unreadCount={unreadCount} />
      <HomeOpenRunsCard average={average} classLabel={classLabel} onAssign={onAssign} onOpenHomework={onOpenHomework} onOpenRun={onNavigate} runs={runs} />
    </Box>
  );
}

export function greetingFor(hour: number) {
  if (hour < 11) return "Chào buổi sáng";
  if (hour < 14) return "Chào buổi trưa";
  if (hour < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

/** Shown only while there is something to do today: not punched in yet, or in but not out. */
function PunchCard({ today, onOpen }: { today: TodayView; onOpen: () => void }) {
  if (!today.shift || !today.nextDirection || today.blockCode) return null;
  const shift = `${today.shift.name ?? "Ca"} ${hhmm(today.shift.start)} – ${hhmm(today.shift.end)}`;
  const punchedIn = Boolean(today.in);
  const out = today.nextDirection === "OUT";
  return (
    <Box sx={{ ...cardSx, alignItems: "center", bgcolor: color.primarySofter, borderColor: color.primarySoft, display: "flex", gap: 1.5, p: 2 }}>
      <Box sx={{ alignItems: "center", bgcolor: "primary.main", borderRadius: `${radius.control}px`, color: "primary.contrastText", display: "flex", flexShrink: 0, height: 40, justifyContent: "center", width: 40 }}>
        <FingerprintRoundedIcon />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2">{punchedIn ? `Đã chấm vào ${hhmm(today.in?.serverTime)}` : "Chưa chấm công vào"}</Typography>
        <Typography sx={{ color: color.primaryHover }} variant="caption" component="div">{shift}</Typography>
      </Box>
      <Button onClick={onOpen} size="small" sx={{ flexShrink: 0, minHeight: 36 }} variant={out ? "outlined" : "contained"}>
        {out ? "Chấm ra" : "Chấm vào"}
      </Button>
    </Box>
  );
}
