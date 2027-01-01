import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import UploadRoundedIcon from "@mui/icons-material/UploadRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { formatDateVi } from "@/domain/formatters/format-date";
import { useHomeActivity, useHomeActivityRealtime } from "@/features/lms/home-activity/home-activity-api";
import { activityKpis } from "@/features/lms/home-activity/home-activity-model";
import { ActivityKpiStrip, activityStripItems } from "@/features/lms/home-activity/home-activity-panels";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { wholePercent, type AdminHomeSummary, type AdminHomeTask } from "./admin-home-model";
import { AdminHomeActivity } from "./admin-home-activity";
import { AdminHomeSchools, panelSx } from "./admin-home-schools";
import { useAdminHomeData } from "./use-admin-home-data";
import { NoelKpiStrip } from "@/components/seasonal/noel-kpi-strip";
import { NewYearStaffSlot } from "@/features/seasonal/components/new-year-staff-slot";
import { NoelScene } from "@/components/seasonal/noel-scene";
import { useNoelPhase } from "@/themes/use-noel-phase";

const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const TONE_DOT = { error: t.statusTint.error.dot, warning: t.statusTint.warning.dot, info: t.statusTint.info.dot } as const;

/** Admin "Trang chủ" (design canvas): KPI strip, partner schools, and the queue of real gaps to fix. */
export function AdminHomeWorkspace({ tenantId }: { tenantId: string }) {
  const navigate = useNavigate();
  const { canButton, canOpen, canWidget } = useMyAccess();
  const showActivity = canWidget("admin.home.activity");
  const { summary, loading, detailsLoading, failed, refetch } = useAdminHomeData(tenantId);
  const go = (path: string) => void navigate({ href: adminPath(path) });
  // A gap is listed for whoever can fix it.
  const canDoTask = (task: AdminHomeTask) => canOpen(adminPath(task.path)) && canButton(...task.button);
  const today = new Date();
  const noelNow = useNoelPhase();
  // One read for the whole page; null = the backend has no activity data, the page then looks as before.
  const live = useHomeActivityRealtime(showActivity);
  const activity = useHomeActivity(null, live, showActivity);
  const activityItems = useMemo(() => {
    if (!activity.data) return null;
    const placed = kpiItems(summary)[3];
    const kpis = activityKpis(activity.data);
    const extra = { label: placed.label, value: String(placed.value), hint: placed.hint };
    return {
      strip: activityStripItems(kpis, extra),
      // The Noel cards have their own ink: plain text hints, no coloured trend line.
      noel: [...kpis.map((kpi) => ({ label: kpi.label, value: kpi.value, hint: kpi.trend ? `${kpi.trend.text} ${kpi.trendLabel}` : "" })), extra],
    };
  }, [activity.data, summary]);
  const sparks = useMemo(
    () => (activity.data ? new Map(activity.data.schools.map((school) => [school.schoolId, school.submissions])) : undefined),
    [activity.data],
  );
  const kpiLoading = loading || activity.isLoading;

  return (
    <Box sx={{ display: "grid", gap: 2.5, maxWidth: 1280, mx: "auto", width: "100%" }}>
      <ErgPageHeader
        description={`${WEEKDAYS[today.getDay()]}, ${formatDateVi(today)}`}
        primaryAction={canButton("admin.students", "manage") ? <ErgButton leadingIcon={<UploadRoundedIcon />} onClick={() => go("/schools/students?import=1")}>Nhập học sinh</ErgButton> : undefined}
        secondaryActions={[
          ...(canButton("admin.schools", "create") ? [{ label: "Thêm trường", onClick: () => go("/schools/list") }] : []),
          ...(canButton("admin.employees", "manage") ? [{ label: "Tạo tài khoản nhân sự", onClick: () => go("/employees") }] : []),
        ]}
        title="Trang chủ"
      />
      {failed ? (
        <Alert action={<Button color="inherit" onClick={refetch} size="small" variant="text">Thử lại</Button>} severity="error">
          Không tải được danh sách trường.
        </Alert>
      ) : null}
      {noelNow ? <NoelScene phase={noelNow} /> : <NewYearStaffSlot portal="lcms" />}
      {noelNow ? <NoelKpiStrip items={activityItems?.noel ?? kpiItems(summary)} loading={kpiLoading} />
        : activityItems ? <ActivityKpiStrip items={activityItems.strip} loading={loading} />
          : <KpiStrip loading={kpiLoading} summary={summary} />}
      {activityItems && !loading ? (
        <Typography color="text.secondary" sx={{ mt: -1.5 }} variant="caption">
          {[`${summary.schoolCount} trường liên kết`, `${summary.studentCount.toLocaleString("vi-VN")} người học trong ${summary.classCount} lớp`, summary.staffCount === null ? "" : `${summary.staffCount} nhân sự`].filter(Boolean).join(" · ")}
        </Typography>
      ) : null}
      {activity.isLoading || activity.data ? (
        <AdminHomeActivity all={activity.data} live={live} loading={activity.isLoading} schools={summary.schools} />
      ) : null}
      <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", lg: "minmax(0,2fr) minmax(300px,1fr)" } }}>
        <AdminHomeSchools
          loading={loading}
          onOpen={(id) => void navigate({ href: `${adminPath("/schools/detail")}?schoolId=${encodeURIComponent(id)}` })}
          onOpenAll={() => go("/schools/list")}
          rows={summary.schools}
          sparks={sparks}
        />
        {/* Phones put the queue first (design N4); desktop keeps it in the side column. */}
        <TaskQueue loading={loading || detailsLoading} onOpen={go} tasks={summary.tasks.filter((task) => canDoTask(task))} />
      </Box>
    </Box>
  );
}

function kpiItems(summary: AdminHomeSummary) {
  const placedPercent = wholePercent(summary.placedStudents, summary.studentCount);
  return [
    { label: "Trường liên kết", value: summary.schoolCount, hint: `${summary.activeSchoolCount} đang vận hành` },
    { label: "Người học", value: summary.studentCount, hint: `Trong ${summary.classCount} lớp` },
    {
      label: "Nhân sự",
      value: summary.staffCount ?? "—",
      hint: summary.staffNeverSignedIn ? `${summary.staffNeverSignedIn} chưa đăng nhập` : "Tài khoản trong hệ thống",
    },
    { label: "Đã xếp môn", value: `${placedPercent}%`, hint: `${summary.placedStudents}/${summary.studentCount} học sinh` },
  ];
}

function KpiStrip({ loading, summary }: { loading: boolean; summary: AdminHomeSummary }) {
  const items = kpiItems(summary);
  return (
    <Box component="section" aria-label="Số liệu chính" sx={{ ...panelSx, display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, overflow: "hidden" }}>
      {items.map((item, index) => (
        <Box
          key={item.label}
          sx={{
            borderLeft: { xs: index % 2 ? `1px solid ${t.color.divider}` : "none", md: index ? `1px solid ${t.color.divider}` : "none" },
            borderTop: { xs: index > 1 ? `1px solid ${t.color.divider}` : "none", md: "none" },
            minWidth: 0,
            px: 2.5,
            py: 2,
          }}
        >
          <Typography color="text.secondary" variant="caption">{item.label}</Typography>
          {loading ? <Skeleton height={34} width="50%" /> : (
            <Typography sx={{ fontVariantNumeric: "tabular-nums", mt: 0.25, typography: "h1" }}>{item.value}</Typography>
          )}
          <Typography color="text.secondary" noWrap sx={{ mt: 0.25 }} variant="caption" component="p">{loading ? " " : item.hint}</Typography>
        </Box>
      ))}
    </Box>
  );
}

function TaskQueue({ loading, tasks, onOpen }: { loading: boolean; tasks: AdminHomeTask[]; onOpen: (path: string) => void }) {
  return (
    <Box component="section" aria-labelledby="admin-home-tasks" sx={{ ...panelSx, order: { xs: -1, lg: 0 }, overflow: "hidden" }}>
      <Box sx={{ alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, display: "flex", gap: 1, px: 2.5, py: 1.75 }}>
        <Typography component="h2" id="admin-home-tasks" variant="h5">Cần xử lý</Typography>
        {!loading && tasks.length ? (
          <Box component="span" sx={{ bgcolor: "error.main", borderRadius: `${t.radius.chip}px`, color: "error.contrastText", lineHeight: "20px", minWidth: 20, px: 0.75, textAlign: "center", typography: "caption", fontWeight: "fontWeightBold" }}>{tasks.length}</Box>
        ) : null}
      </Box>
      {loading ? (
        Array.from({ length: 3 }).map((_, index) => <Skeleton height={48} key={index} sx={{ mx: 2.5, my: 1.25 }} variant="rounded" />)
      ) : tasks.length === 0 ? (
        <Typography color="text.secondary" sx={{ px: 2.5, py: 4 }}>Không có việc tồn đọng. Dữ liệu các trường đã đầy đủ.</Typography>
      ) : (
        tasks.map((task, index) => (
          <ButtonBase
            key={task.id}
            onClick={() => onOpen(task.path)}
            sx={{ alignItems: "flex-start", borderTop: index ? `1px solid ${t.color.divider}` : "none", display: "flex", gap: 1.5, px: 2.5, py: 1.5, textAlign: "left", width: "100%", "&:hover": { bgcolor: t.color.surfaceMuted } }}
          >
            <Box aria-hidden sx={{ bgcolor: TONE_DOT[task.tone], borderRadius: "50%", flexShrink: 0, height: 8, mt: 0.75, width: 8 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle2">{task.title}</Typography>
              <Typography color="text.secondary" component="p" variant="caption">{task.detail}</Typography>
            </Box>
            <ChevronRightRoundedIcon sx={{ color: "text.disabled", flexShrink: 0 }} />
          </ButtonBase>
        ))
      )}
    </Box>
  );
}
