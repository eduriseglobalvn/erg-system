import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import SupportRoundedIcon from "@mui/icons-material/SupportRounded";

import { ErgCard, ergCardRowSx, ErgIconTile, ErgRing, type ErgTintTone } from "@/components/erg-mui/erg-card-parts";
import type { AssignmentRun } from "@/domain/school/classroom-types";
import { dueTime } from "@/features/lms/components/run-status";
import { assignmentKindLabel } from "@/features/lms/components/assignment-kind";
import { serverNow } from "@/lib/server-clock";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const DAY_MS = 86_400_000;
const rowButtonSx = { ...ergCardRowSx, textAlign: "left", width: "100%", "&:hover": { bgcolor: "action.hover" } } as const;
const handedIn = (run: AssignmentRun) => (run.recipientCount ? `${run.submittedCount}/${run.recipientCount}` : String(run.submittedCount));

/** What waits for the teacher today, one line each; lines with nothing to do are left out. */
export function HomeTodoCard({ onOpenHomework, onOpenNotifications, onOpenSupport, runs, supportCount, unreadCount }: {
  onOpenHomework: () => void;
  onOpenNotifications?: () => void;
  onOpenSupport: () => void;
  /** Runs still open. */
  runs: AssignmentRun[];
  supportCount: number | null;
  unreadCount: number;
}) {
  const now = serverNow();
  const review = runs.reduce((sum, run) => sum + run.needsReviewCount, 0);
  const ending = runs.filter((run) => dueTime(run) - now <= DAY_MS);
  const items = [
    review ? { icon: <RateReviewRoundedIcon />, hint: "Học sinh đang chờ điểm", label: `${review} bài cần chấm`, onClick: onOpenHomework, tone: "error" } : null,
    supportCount ? { icon: <SupportRoundedIcon />, hint: "Điểm trung bình dưới 50%", label: `${supportCount} học sinh cần hỗ trợ`, onClick: onOpenSupport, tone: "error" } : null,
    ending.length ? { icon: <AssignmentRoundedIcon />, hint: ending.map((run) => `${Math.round(run.completionRate)}%`).slice(0, 3).join(", ") + " đã hoàn thành", label: `${ending.length} bài hết hạn trong 24 giờ`, onClick: onOpenHomework, tone: "warning" } : null,
    unreadCount && onOpenNotifications ? { icon: <MailOutlineRoundedIcon />, hint: "Trong hộp thư", label: `${unreadCount} tin chưa đọc`, onClick: onOpenNotifications, tone: "info" } : null,
  ].filter((item): item is { hint: string; icon: React.JSX.Element; label: string; onClick: () => void; tone: ErgTintTone } => item !== null);
  return (
    <ErgCard flush title="Cần làm">
      {items.length === 0 ? (
        <Box sx={ergCardRowSx}>
          <ErgIconTile tone="success"><CheckCircleRoundedIcon /></ErgIconTile>
          <Typography color="text.secondary" variant="body2">Không còn việc nào đang chờ bạn.</Typography>
        </Box>
      ) : items.map((item) => (
        <ButtonBase key={item.label} onClick={item.onClick} sx={rowButtonSx}>
          <ErgIconTile tone={item.tone}>{item.icon}</ErgIconTile>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="span" sx={{ display: "block" }} variant="subtitle2">{item.label}</Typography>
            <Typography color="text.secondary" component="span" sx={{ display: "block" }} variant="caption">{item.hint}</Typography>
          </Box>
          <ChevronRightRoundedIcon sx={{ color: "text.secondary", fontSize: t.size.iconMd }} />
        </ButtonBase>
      ))}
    </ErgCard>
  );
}

const SHOWN = 4;

/** Open work of the class with the share handed in; the nearest deadline first. */
export function HomeOpenRunsCard({ average, classLabel, onAssign, onOpenHomework, onOpenRun, runs }: {
  average: number | null;
  classLabel?: string;
  onAssign: () => void;
  onOpenHomework: () => void;
  onOpenRun?: (href: string) => void;
  runs: AssignmentRun[];
}) {
  const list = [...runs].sort((left, right) => (dueTime(left) || Infinity) - (dueTime(right) || Infinity));
  return (
    <ErgCard
      action={<Button onClick={onOpenHomework} size="small" sx={{ color: "primary.main" }} variant="text">Xem tất cả</Button>}
      flush
      hint={average === null ? undefined : `Hoàn thành trung bình ${average}%`}
      title={classLabel ? `Bài đang mở · ${classLabel}` : "Bài đang mở"}
    >
      {list.length === 0 ? (
        <Box sx={{ ...ergCardRowSx, justifyContent: "space-between" }}>
          <Typography color="text.secondary" variant="body2">Chưa có bài nào đang mở.</Typography>
          <Button onClick={onAssign} size="small" variant="outlined">Giao bài</Button>
        </Box>
      ) : list.slice(0, SHOWN).map((run) => (
        <ButtonBase key={run.id} onClick={() => (onOpenRun ? onOpenRun(`${teacherPath("/homework/progress")}?assignmentId=${encodeURIComponent(run.id)}`) : onOpenHomework())} sx={rowButtonSx}>
          <ErgRing color={run.completionRate < 50 ? t.color.warning : t.color.primary} percent={run.completionRate}>
            <Typography component="span" sx={t.type.microStrong}>{Math.round(run.completionRate)}%</Typography>
          </ErgRing>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="span" noWrap sx={{ display: "block" }} variant="subtitle2">{run.title}</Typography>
            <Typography color="text.secondary" component="span" noWrap sx={{ display: "block" }} variant="caption">{[assignmentKindLabel(run.kind), run.dueLabel].filter(Boolean).join(" · ")}</Typography>
          </Box>
          <Box sx={{ textAlign: "right" }}>
            <Typography component="span" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }} variant="subtitle2">{handedIn(run)}</Typography>
            <Typography color="text.secondary" component="span" variant="caption">đã nộp</Typography>
          </Box>
        </ButtonBase>
      ))}
    </ErgCard>
  );
}
