import { useState, type ReactNode } from "react";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FingerprintIcon from "@mui/icons-material/Fingerprint";
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { formatDateVi, formatTimeVi, isIsoDate, todayInput } from "@/domain/formatters/format-date";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens, ergTrackBg } from "@/themes/erg-enterprise-tokens";
import { useAdminToday, usePunchReview, useTimekeepingSchools } from "../api/timekeeping-admin-query";
import { useApprovalDecision, useApprovals } from "../api/timekeeping-approval-query";
import type { ActionItem } from "../api/timekeeping-types";
import { ALL_SCHOOLS_LABEL } from "./school-filter";
import { PunchCard } from "../components/punch/punch-card";
import { dayMonth } from "../components/my-timesheet/timesheet-summary";
import { requestErrorText } from "../components/requests/request-model";
import { ApprovalCard, MissingCard, OutOfZoneCard, Punches } from "./admin-mobile-cards";
import { mayRemind, reminderSummary } from "./punch-reminders";
import { PunchReviewDialog } from "./punch-review-dialog";
import { RemindedTodayCard } from "./reminded-today-card";
import { SchoolPunchTodayCard } from "./school-punch-today-card";
import { RejectReasonDialog } from "./reject-reason-dialog";
import { TodayPeopleCard } from "./today-people-card";
import { useAdminSearch } from "./use-admin-search";
import { usePunchRemind, useReminderNow } from "./use-punch-remind";

const APPROVALS = "/employees/teacher-absence";
type Tab = "pending" | "missing" | "outside";
type Rejecting = { kind: "request" | "punch"; id: string; title: string };

const onError = (error: unknown) => toast.error(requestErrorText(error));

function Count({ label, value, tone }: { label: string; value?: number; tone?: "warning" | "error" }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0, px: 0.5, py: 1.5, textAlign: "center" }}>
      <Typography component="div" sx={{ color: tone && value ? `${tone}.main` : "text.primary", fontVariantNumeric: "tabular-nums" }} variant="h4">{value ?? "—"}</Typography>
      <Typography color="text.secondary" variant="caption">{label}</Typography>
    </Box>
  );
}

const { radius, shadow, statusTint } = ergEnterpriseTokens;

// Canvas `.seg`: the three queues as an equal-width segmented control (still MUI tabs underneath).
const segmentedTabs = {
  bgcolor: ergTrackBg,
  borderRadius: `${radius.control}px`,
  minHeight: 0,
  p: "3px",
  "& .MuiTabs-indicator": { display: "none" },
  "& .MuiTab-root": { borderRadius: `${radius.sm}px`, color: "text.secondary", minHeight: 44, minWidth: 0, px: 0.5, py: 0.5, typography: "caption", whiteSpace: "normal", lineHeight: 1.2 },
  "& .MuiTab-root.Mui-selected": { bgcolor: "background.paper", boxShadow: shadow.xs, color: "text.primary" },
} as const;

/** A05: admin phone view of A01 (counts, latest punches, then the three queues that need a decision). `?schoolId=&date=`; below `md` only. */
export function AdminTimekeepingMobile() {
  const { search, update } = useAdminSearch("/employees/timekeeping");
  const navigate = useNavigate();
  const schools = useTimekeepingSchools();
  const schoolId = search.schoolId ?? "";
  const todayDate = todayInput();
  const date = search.date && isIsoDate(search.date) && search.date <= todayDate ? search.date : todayDate;
  const isToday = date === todayDate;
  const today = useAdminToday(schoolId, date);
  const canApprove = useMyAccess().canButton("admin.requests", "approve");
  const approvals = useApprovals({ box: "MINE", siteId: schoolId || undefined }, canApprove);
  const decision = useApprovalDecision();
  const punchReview = usePunchReview();
  const { canRemind, remind, isPending: isReminding } = usePunchRemind();
  const now = useReminderNow();
  const [tab, setTab] = useState<Tab>(canApprove ? "pending" : "missing");
  const [rejecting, setRejecting] = useState<Rejecting | null>(null);
  const [reviewing, setReviewing] = useState<ActionItem | null>(null);
  const [schoolMenu, setSchoolMenu] = useState<HTMLElement | null>(null);
  const go = (href: string) => void navigate({ href: adminPath(href) });
  const busy = decision.isPending || punchReview.isPending;

  // The hooks keep the previous day's or school's answer while the next one loads: never show (or act on) it here.
  const data = today.isPlaceholderData ? undefined : today.data;
  const items = data?.actionItems ?? [];
  const outside = items.filter((i) => i.kind === "PUNCH_REVIEW");
  const missing = items.filter((i) => i.kind === "NOT_PUNCHED_PERIOD_SOON");
  const school = schools.data?.find((s) => s.id === schoolId)?.name ?? ALL_SCHOOLS_LABEL;
  const updated = today.dataUpdatedAt ? formatTimeVi(new Date(today.dataUpdatedAt)) : "";

  const approve = (id: string, code: string) => decision.mutate({ id, decision: "approve", comment: "" }, { onSuccess: () => toast.success(`Đã duyệt đơn ${code}`), onError });
  const accept = (id: string) => punchReview.mutate({ id, decision: "ACCEPT", comment: "" }, { onSuccess: () => toast.success("Đã chấp nhận lượt chấm"), onError });
  const reject = (reason: string) => {
    if (!rejecting) return;
    const done = { onSuccess: () => { toast.success("Đã từ chối"); setRejecting(null); }, onError };
    if (rejecting.kind === "request") decision.mutate({ id: rejecting.id, decision: "reject", comment: reason }, done);
    else punchReview.mutate({ id: rejecting.id, decision: "REJECT", comment: reason }, done);
  };

  const schoolQuery = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : "";
  const fullList = data?.people ? "ở danh sách bên trên" : "ở bảng chấm công";

  let body: ReactNode;
  if (tab === "pending") {
    body = approvals.isError ? <ErgErrorState description="Không tải được danh sách đơn." title="Có lỗi xảy ra" /> : approvals.isPending || approvals.isPlaceholderData ? <ErgSkeleton height={160} /> : (approvals.data?.items ?? []).length === 0 ? (
      <ErgEmptyState description="Không có đơn nào chờ bạn duyệt." title="Chưa có đơn" />
    ) : (
      (approvals.data?.items ?? []).map((item) => {
        const id = item.request?.id as string;
        return <ApprovalCard busy={busy} item={item} key={id} onApprove={() => approve(id, item.request?.code ?? "")} onDetail={() => go(`${APPROVALS}?id=${encodeURIComponent(id)}`)} onReject={() => setRejecting({ kind: "request", id, title: `Từ chối đơn ${item.request?.code ?? ""}`.trim() })} />;
      })
    );
  } else if (tab === "missing") {
    // Reminding only means something today.
    body = !isToday ? <ErgEmptyState description={`Chỉ nhắc được trong ngày hôm nay. Xem đủ người chưa chấm ${fullList}.`} title="Ngày đã qua" /> : missing.length === 0 ? <ErgEmptyState description="Không có ai sắp vào tiết mà chưa chấm." title="Không có ai cần nhắc" /> : missing.map((item) => (
      <MissingCard busy={isReminding(item.userId)} item={item} key={item.targetId} reminded={reminderSummary(data?.reminders, item.userId ?? "", now)} onDetail={() => go(`/employees/timesheet${schoolQuery}`)} onRemind={canRemind && mayRemind(data?.people, item.userId ?? "") ? () => remind(item.userId as string, item.userName) : undefined} />
    ));
  } else {
    body = outside.length === 0 ? <ErgEmptyState description="Không có lượt chấm nào cần duyệt." title="Không có lượt cần duyệt" /> : outside.map((item) => (
      <OutOfZoneCard
        busy={busy}
        canReview={canRemind}
        item={item}
        key={item.targetId}
        onAccept={() => accept(item.targetId as string)}
        onDetail={() => setReviewing(item)}
        onReject={() => setRejecting({ kind: "punch", id: item.targetId as string, title: `Từ chối lượt chấm của ${item.userName ?? ""}`.trim() })}
        punch={data?.recentPunches?.find((p) => p.id === item.targetId)}
      />
    ));
  }

  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0, px: 2, py: 2 }}>
      <Box sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${radius.chip}px`, display: "flex", gap: 1.25, minHeight: 48, pl: 0.75, pr: 0.5 }}>
        <Box aria-hidden sx={{ alignItems: "center", bgcolor: statusTint.success.bg, borderRadius: "50%", color: statusTint.success.dot, display: "flex", flexShrink: 0, height: 36, justifyContent: "center", width: 36 }}>
          <FingerprintIcon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h1" noWrap variant="subtitle2">Chấm công · {school}</Typography>
          <Typography color="text.secondary" component="div" noWrap variant="caption">{isToday ? `Hôm nay, ${dayMonth(date)}${updated ? ` · ${updated}` : ""}` : `Ngày ${formatDateVi(date)}`}</Typography>
        </Box>
        <ErgIconButton aria-haspopup="menu" label="Chọn cơ sở" onClick={(event) => setSchoolMenu(event.currentTarget)}><ExpandMoreIcon /></ErgIconButton>
      </Box>
      {isToday ? null : <ErgButton onClick={() => update({ date: undefined })} size="small" variant="outlined">Về hôm nay</ErgButton>}
      <Menu anchorEl={schoolMenu} onClose={() => setSchoolMenu(null)} open={Boolean(schoolMenu)}>
        {[{ id: "", name: ALL_SCHOOLS_LABEL }, ...(schools.data ?? [])].map((option) => (
          <MenuItem key={option.id || "all"} onClick={() => { update({ schoolId: option.id }); setSchoolMenu(null); }} selected={option.id === schoolId}>{option.name}</MenuItem>
        ))}
      </Menu>
      {today.isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void today.refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được dữ liệu chấm công." title="Có lỗi xảy ra" />
      ) : !data ? (
        <ErgSkeleton height={240} />
      ) : (
        <>
          <PunchCard sx={{ display: "flex", p: 0, "& > * + *": { borderLeft: 1, borderColor: "divider" } }}>
            <Count label="Có mặt" value={data.present} />
            <Count label="Muộn" tone="warning" value={data.late} />
            <Count label="Chưa chấm" tone="error" value={data.notPunched} />
            <Count label="Nghỉ" value={data.leave} />
          </PunchCard>
          <TodayPeopleCard key={`people:${schoolId}:${date}`} data={data} isToday={isToday} schools={schools.data ?? []} />
          <SchoolPunchTodayCard date={date} isToday={isToday} key={`school:${schoolId}:${date}`} schoolId={schoolId} />
          <Tabs aria-label="Việc cần xử lý" onChange={(_, next: Tab) => setTab(next)} sx={segmentedTabs} value={tab} variant="fullWidth">
            {canApprove ? <Tab label={approvals.isPending || approvals.isPlaceholderData || approvals.isError ? "Chờ duyệt" : `Chờ duyệt (${approvals.data?.total ?? 0})`} value="pending" /> : null}
            <Tab label={`Cần nhắc (${isToday ? missing.length : 0})`} value="missing" />
            <Tab label={`Lượt cần duyệt (${outside.length})`} value="outside" />
          </Tabs>
          <Box sx={{ display: "grid", gap: 1.5 }}>{body}</Box>
          {tab === "pending" && approvals.data && !approvals.isPlaceholderData && (approvals.data.total ?? 0) > (approvals.data.items ?? []).length ? (
            <ErgButton onClick={() => go(`${APPROVALS}${schoolQuery}`)} sx={{ minHeight: 44 }} variant="text">Xem tất cả {approvals.data.total} đơn</ErgButton>
          ) : null}
          {tab === "missing" && isToday && missing.length < (data.notPunched ?? 0) ? (
            <Typography color="text.secondary" variant="caption">Chỉ hiện người có tiết trong 30 phút tới. {data.people?.some((p) => p.canRemind) ? "Người còn lại nhắc được ở danh sách bên trên." : `Xem đủ người chưa chấm ${fullList}.`}</Typography>
          ) : null}
          {tab === "missing" && isToday ? <RemindedTodayCard key={`reminded:${schoolId}`} reminders={data.reminders} /> : null}
          <Punches key={`punches:${schoolId}:${date}`} punches={data.recentPunches ?? []} schools={schoolId ? undefined : schools.data ?? []} />
        </>
      )}
      {rejecting ? <RejectReasonDialog onClose={() => setRejecting(null)} onSubmit={reject} pending={decision.isPending || punchReview.isPending} title={rejecting.title} /> : null}
      {reviewing ? <PunchReviewDialog item={reviewing} onClose={() => setReviewing(null)} punch={data?.recentPunches?.find((p) => p.id === reviewing.targetId)} /> : null}
    </Box>
  );
}
