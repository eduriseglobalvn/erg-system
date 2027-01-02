import { useContext, useState } from "react";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LeaderboardRoundedIcon from "@mui/icons-material/LeaderboardRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgLiveIndicator, useLiveRefresh } from "@/components/erg-mui/erg-live-indicator";
import { ErgStatCards } from "@/components/erg-mui/erg-card-parts";
import { formatViNumber } from "@/domain/student-tier/tiers";
import { PodiumArena } from "@/features/elearning/class-leaderboard/components/podium-arena";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import type { GraphQlPortal } from "@/lib/graphql-client";
import {
  classLeaderboardKeys,
  loadClassLeaderboard,
  loadLeaderboardClasses,
  setClassLeaderboardEnabled,
} from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { ClassLeaderboardTable } from "@/features/elearning/class-leaderboard/components/class-leaderboard-table";
import { ClassPetRoster } from "@/features/elearning/class-leaderboard/components/class-pet-roster";
import { ClassRankSide, ClassRankSummary } from "@/features/elearning/class-leaderboard/components/class-rank-summary";
import { ClassXpDetail } from "@/features/elearning/class-leaderboard/components/class-xp-detail";
import { RankRunningEvents } from "@/features/elearning/class-leaderboard/components/rank-running-events";
import { RankSeasonSettings } from "@/features/elearning/class-leaderboard/components/rank-season-settings";
import { leaderboardSeasonLabel } from "@/features/elearning/class-leaderboard/leaderboard-period";
import { useRankSettings } from "@/features/elearning/class-leaderboard/use-rank-settings";
import { studentPreviewHref } from "@/features/elearning/student-dashboard/utils/student-preview-class";
import { useIsStudentPreview } from "@/platform/auth/hooks/use-student-preview";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const t = ergEnterpriseTokens;
const TITLES: Record<View, string> = { xp: "Thi đua", rank: "Bậc xếp hạng", detail: "Chi tiết XP", pet: "PET của lớp", settings: "Mùa & sự kiện" };
const groupSx = { alignItems: { sm: "center" }, display: "flex", flexDirection: { xs: "column", sm: "row" }, flexWrap: { sm: "wrap" }, gap: 2, minWidth: 0 } as const;
// Tabs that do not fit (the phone) swipe sideways, without a scrollbar (!important beats the inline overflow MUI sets).
const tabsFitSx = {
  flexShrink: { sm: 0 },
  maxWidth: "100%",
  "& .MuiTabs-scroller": { overflowX: "auto !important", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } },
} as const;
/** "detail" is for teachers, "settings" for admins. */
type View = "xp" | "rank" | "detail" | "pet" | "settings";
const RULE = "Bảng xếp theo bậc rank, cùng bậc thì ai nhiều XP trong cấp hơn đứng trên. Từ 23/12/2026: mỗi Module tối đa 1.500 XP chia cho các chủ đề theo số câu, XP = % đúng × XP chủ đề; lần nộp đầu của bài được giao có thưởng làm nhanh/đúng hạn; làm lại chỉ cộng phần chênh lệch, bài được giao đạt từ 90% được cộng full thêm một lần; Tự ôn tính lại theo tuần và từ 28/12/2026 được cộng full thêm một lần khi đạt 100% đầu tiên trong tuần. Từ 27/12/2026: sai quá nửa số câu hoặc nộp bừa (dưới 3 giây mỗi câu và dưới 5 điểm) được 0 XP; bỏ bài bị trừ theo bậc, từ 100 XP ở Gỗ đến 200 XP ở Kim cương và Cao thủ. Nộp trễ trong 15 phút sau hạn bị trừ 40 XP, trễ hơn bị trừ như bỏ bài nhưng vẫn được cộng XP làm đúng. Học sinh chưa có XP đứng cuối, không có hạng.";

/**
 * "Thi đua" (XP board) for Teacher (classes of the selected school) and Admin (every class of the tenant): view and switch on/off for students.
 * Inside the teacher shell only classes of the selected school are offered; without a shell (admin) every class is.
 */
export function ClassLeaderboardPage({ portal }: { portal: GraphQlPortal }) {
  const queryClient = useQueryClient();
  const shell = useContext(LmsTeacherShellContext);
  const schoolId = shell?.selectedSchoolId ?? "";
  // Starts on the class picked in the top bar; a new school or class there restarts the pick.
  const shellClassId = shell?.selectedClass?.id ?? "";
  const scopeKey = `${schoolId}|${shellClassId}`;
  const [picked, setPicked] = useState({ scopeKey, classId: "" });
  const pickedClassId = picked.scopeKey === scopeKey ? picked.classId : "";
  // The tab lives in `?view=` so a reload or a shared link opens the same one.
  const location = useLocation();
  const navigate = useNavigate();
  const asked = new URLSearchParams(location.searchStr).get("view");
  const view: View = asked === "rank" || asked === "pet" || (asked === "settings" && portal === "lcms") || (asked === "detail" && portal === "lms") ? asked : "xp";
  const setView = (next: View) => {
    const search = new URLSearchParams(location.searchStr);
    if (next === "xp") search.delete("view");
    else search.set("view", next);
    const query = search.toString();
    void navigate({ href: `${location.pathname}${query ? `?${query}` : ""}`, replace: true });
  };
  // Mùa & sự kiện and the admin's PET list cover every class: no class filter beside them.
  const allClassesView = view === "settings" || (view === "pet" && portal === "lcms");
  const [grade, setGrade] = useState("");
  // Teachers only: the student-portal preview reads the class through the teacher (lms) queries.
  const canPreview = useIsStudentPreview() && portal === "lms";

  const allClasses = useQuery({
    queryKey: classLeaderboardKeys.classes(portal, schoolId),
    queryFn: ({ signal }) => loadLeaderboardClasses(portal, signal),
  });
  const inSchool = schoolId && shell ? new Set(shell.classes.filter((item) => item.schoolId === schoolId).map((item) => item.id)) : null;
  const scoped = inSchool ? allClasses.data?.filter((item) => inSchool.has(item.id)) : allClasses.data;
  const grades = [...new Set((scoped ?? []).map((item) => item.grade).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const classes = grade && grades.includes(grade) ? scoped?.filter((item) => item.grade === grade) : scoped;
  const preferredClassId = pickedClassId || shellClassId;
  const classId = classes?.some((item) => item.id === preferredClassId) ? preferredClassId : classes?.[0]?.id || "";
  const board = useQuery({
    enabled: Boolean(classId),
    queryKey: classLeaderboardKeys.board(portal, classId, "COURSE", schoolId),
    queryFn: ({ signal }) => loadClassLeaderboard(portal, classId, "COURSE", signal),
  });
  const enabled = classes?.find((item) => item.id === classId)?.leaderboardEnabled ?? true;
  // The top bar already picks the class of a teacher; the pickers stay for admin and for "every class".
  const showClassPick = !allClassesView && !shellClassId;
  const showSwitch = view !== "settings" && view !== "pet";
  const showPreview = canPreview && Boolean(classId);

  const toggle = useMutation({
    mutationFn: (next: boolean) => setClassLeaderboardEnabled(portal, classId, next),
    onSuccess: async (_result, next) => {
      toast.success(next ? "Học sinh đã thấy bảng xếp hạng của lớp." : "Đã ẩn bảng xếp hạng với học sinh.");
      await queryClient.invalidateQueries({ queryKey: ["class-leaderboard", portal] });
    },
  });

  const updatedAt = useLiveRefresh([["class-leaderboard", portal]]);
  const entries = board.data?.entries ?? [];
  // The running events sit above the board, so the board waits for them instead of being pushed down when they arrive.
  const events = useRankSettings(portal);
  const loading = allClasses.isPending || (Boolean(classId) && board.isPending) || events.isLoading;
  const totalXp = entries.reduce((sum, entry) => sum + entry.xp, 0);
  const notHandedIn = entries.filter((entry) => !entry.submittedInPeriod).length;
  const onStreak = entries.filter((entry) => entry.streakDays > 0).length;
  // A podium for one or two ranked students is mostly empty steps: they stay in the table instead.
  const hasPodium = entries.filter((entry) => entry.rank != null && entry.rank <= 3).length >= 3;
  const className = classes?.find((item) => item.id === classId)?.name;

  return (
    <TeacherPageFrame
      actions={(
        <>
          <ErgLiveIndicator at={updatedAt} />
          {showPreview ? <Button variant="outlined" href={studentPreviewHref(classId)} sx={{ flexShrink: 0, whiteSpace: "nowrap" }}>Xem như học sinh</Button> : null}
        </>
      )}
      title={className && !allClassesView ? `${TITLES[view]} · ${className}` : TITLES[view]}
      description={(
        <Box component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.5 }}>
          {view === "pet" ? "Mỗi em nuôi con gì, trứng ấm tới đâu." : "Xếp theo bậc rank của học sinh, không dùng điểm số."}
          <Tooltip title={RULE}>
            <IconButton aria-label="Cách tính XP" size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
          </Tooltip>
        </Box>
      )}
    >
      {allClasses.isPending ? <ErgSkeleton sx={{ borderRadius: `${t.radius.card}px`, height: { md: 44, xs: 92 } }} /> : null}
      {classes?.length ? (
        <Box>
          {/* Two groups that wrap when the bar has no room for one row; the phone stacks everything. */}
          <Box sx={groupSx}>
            <Box sx={groupSx}>
              {showClassPick && grades.length > 1 ? (
                <ErgSelect
                  label="Khối"
                  onChange={(event) => setGrade(String(event.target.value))}
                  options={[{ label: "Tất cả khối", value: "" }, ...grades.map((value) => ({ label: `Khối ${value}`, value }))]}
                  size="small"
                  sx={{ flexShrink: 0, maxWidth: 160, width: { xs: "100%", sm: 140 } }}
                  value={grades.includes(grade) ? grade : ""}
                />
              ) : null}
              {!showClassPick ? null : (
                <ErgSelect
                  label="Lớp"
                  onChange={(event) => setPicked({ scopeKey, classId: String(event.target.value) })}
                  // Without a shell (admin) every school is listed at once: the school name tells two "4/1" apart.
                  options={classes.map((item) => ({ label: [item.name || item.id, shell ? null : item.schoolName].filter(Boolean).join(" · "), value: item.id }))}
                  size="small"
                  // Admin labels carry the school name, so they get a wider field; 300 still leaves two rows at 1280.
                  sx={{ flexShrink: 0, maxWidth: 320, width: { xs: "100%", sm: shell ? 200 : 300 } }}
                  value={classId}
                />
              )}
              <Tabs aria-label="Bảng" value={view} onChange={(_, value: View) => setView(value)} sx={[ergSegmentedTabsSx, tabsFitSx]}>
                <Tab value="xp" label="XP thi đua" />
                <Tab value="rank" label="Bậc xếp hạng" />
                {portal === "lms" ? <Tab value="detail" label="Chi tiết XP" /> : null}
                <Tab value="pet" label="PET" />
                {portal === "lcms" ? <Tab value="settings" label="Mùa & sự kiện" /> : null}
              </Tabs>
            </Box>
            {showSwitch ? (
              <Box sx={[groupSx, { ml: { sm: "auto" } }]}>
                {view === "xp" ? <Typography noWrap variant="body2" sx={{ color: "text.secondary" }}>{`Rank ${leaderboardSeasonLabel().toLowerCase()}`}</Typography> : null}
                {showSwitch ? (
                  <Box sx={{ alignItems: "center", display: "flex" }}>
                    <FormControlLabel
                      control={(
                        <Switch
                          checked={toggle.isPending ? Boolean(toggle.variables) : enabled}
                          disabled={toggle.isPending}
                          onChange={(event) => toggle.mutate(event.target.checked)}
                        />
                      )}
                      label="Hiện xếp hạng cho học sinh"
                      sx={{ mr: 0.5, whiteSpace: "nowrap" }}
                    />
                    {/* Outside the label, so opening it does not flip the switch. */}
                    <Tooltip describeChild enterTouchDelay={0} leaveTouchDelay={4000} title="Chỉ áp dụng cho lớp đang chọn">
                      <IconButton aria-label="Phạm vi của công tắc xếp hạng" size="small"><InfoOutlinedIcon fontSize="small" /></IconButton>
                    </Tooltip>
                  </Box>
                ) : null}
              </Box>
            ) : null}
          </Box>
        </Box>
      ) : null}
      {loading && view !== "settings" ? null : <RankRunningEvents portal={portal} />}
      {view === "settings" ? (
        <RankSeasonSettings portal={portal} />
      ) : loading ? (
        // Keyed: reused for the board, this element counted as pushed down by the banner above it (CLS 0.12 on a phone).
        <Stack key="pending" spacing={1}>
          <ErgSkeleton height={128} />
          <ErgSkeleton height={360} />
        </Stack>
      ) : !classId ? (
        <ErgEmptyState icon={<LeaderboardRoundedIcon />} title="Chưa có lớp nào" description="Bạn chưa phụ trách lớp nào." />
      ) : view === "detail" ? (
        <ClassXpDetail key={classId} classId={classId} schoolId={schoolId} />
      ) : view === "pet" ? (
        <ClassPetRoster key={classId} portal={portal} classId={portal === "lcms" ? null : classId} classes={allClasses.data ?? []} schoolId={schoolId} />
      ) : view === "rank" ? (
        <ClassRankSummary portal={portal} classId={classId} schoolId={schoolId} />
      ) : entries.length ? (
        <Stack spacing={2}>
          <ErgStatCards
            items={[
              { label: "Tổng XP lớp", value: formatViNumber(totalXp) },
              { label: "XP trung bình mỗi em", value: formatViNumber(Math.round(totalXp / entries.length)) },
              { label: "Đang giữ chuỗi ngày", value: `${onStreak} / ${entries.length}` },
              { label: "Chưa nộp bài nào", value: notHandedIn, hint: "trong năm học này", tone: "danger" },
            ]}
          />
          <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", "@media (min-width: 1280px)": { gridTemplateColumns: "minmax(0, 1fr) 320px" } }}>
            <Stack spacing={2} sx={{ minWidth: 0 }}>
          {hasPodium ? <PodiumArena entries={entries} subtitle={`Xếp theo rank · ${leaderboardSeasonLabel().toLowerCase()}`} title={className ? `Top 3 lớp ${className}` : "Top 3 của lớp"} /> : null}
          <ClassLeaderboardTable all entries={entries} skipPodium={hasPodium} total={entries.length} />
            </Stack>
            <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}><ClassRankSide portal={portal} classId={classId} schoolId={schoolId} /></Box>
          </Box>
          {entries.some((entry) => entry.tierKey) ? null : (
            <Typography variant="caption" sx={{ color: "text.secondary" }}>Chưa có học sinh nào được xếp bậc — bậc được cập nhật ngay sau mỗi lần nộp bài.</Typography>
          )}
        </Stack>
      ) : (
        <ErgEmptyState icon={<LeaderboardRoundedIcon />} title="Lớp chưa có học sinh" description="Khi lớp có học sinh, bảng xếp hạng sẽ hiện ở đây." />
      )}
    </TeacherPageFrame>
  );
}

export function TeacherClassLeaderboardRoute() {
  return <ClassLeaderboardPage portal="lms" />;
}

export function AdminClassLeaderboardRoute() {
  return <ClassLeaderboardPage portal="lcms" />;
}
