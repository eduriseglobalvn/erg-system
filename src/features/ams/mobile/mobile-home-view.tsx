import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import QrCodeScannerRoundedIcon from "@mui/icons-material/QrCodeScannerRounded";
import ReportProblemRoundedIcon from "@mui/icons-material/ReportProblemRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { useAmsSchools, useAmsTasks } from "@/features/ams/api/ams-query";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileRow, MobileTile, tileGridSx, useGo } from "@/features/ams/mobile/mobile-ui";
import { taskStatusLabel, taskStatusTone } from "@/features/ams/mobile/task-labels";
import { useMobileUser } from "@/features/ams/mobile/use-mobile-user";
import { useOnlineStatus } from "@/hooks/use-online-status";

export function MobileHomeView() {
  const go = useGo();
  const user = useMobileUser();
  const { canReportIncident, canRunAudit } = useAmsAccess();
  const online = useOnlineStatus();
  const tasks = useAmsTasks();
  const schools = useAmsSchools();
  const open = (tasks.data ?? []).filter((t) => t.status !== "done");
  const firstName = user.name.split(" ").at(-1);

  return (
    <>
      <MobileTopBar
        leading={<Avatar sx={{ bgcolor: "primary.main", height: 40, width: 40 }}>{user.initials}</Avatar>}
        subtitle={user.email}
        title={`Chào ${firstName}`}
      />
      {online ? null : (
        <MobileCard>
          <Typography variant="body2">Đang mất mạng. Thao tác sẽ tự gửi khi có mạng.</Typography>
          <ErgButton onClick={() => go("/ams/m/sync")} sx={{ minHeight: 44 }} variant="text">Xem đồng bộ</ErgButton>
        </MobileCard>
      )}
      <MobileCard>
        <MobileRow
          icon={<AccessTimeRoundedIcon color="primary" />}
          meta="Chấm vào, chấm ra, đơn từ"
          title="Chấm công"
          trailing={<ErgButton onClick={() => go("/ams/timekeeping")} sx={{ minHeight: 44 }} variant="outlined">Mở</ErgButton>}
        />
      </MobileCard>
      <MobileCard>
        <Box sx={tileGridSx}>
          <MobileTile icon={<QrCodeScannerRoundedIcon />} label="Quét QR" onClick={() => go("/ams/m/scan")} />
          {canReportIncident ? <MobileTile icon={<ReportProblemRoundedIcon />} label="Ghi sự cố" onClick={() => go("/ams/m/scan")} /> : null}
          {canRunAudit ? <MobileTile icon={<FactCheckRoundedIcon />} label="Kiểm kê" onClick={() => go("/ams/m/audit")} /> : null}
          <MobileTile icon={<SearchRoundedIcon />} label="Tìm máy" onClick={() => go("/ams/m/search")} />
        </Box>
      </MobileCard>
      <MobileCard
        title="Việc hôm nay"
        trailing={<ErgButton onClick={() => go("/ams/m/tasks")} sx={{ minHeight: 44 }} variant="text">Tất cả {open.length}</ErgButton>}
      >
        {open.length === 0 ? (
          <Typography color="text.secondary" variant="body2">Chưa có việc nào cần làm.</Typography>
        ) : (
          open.slice(0, 3).map((t) => (
            <MobileRow
              key={t.id}
              meta={t.schoolName}
              onClick={() => go(`/ams/m/tasks/${t.id}`)}
              title={t.title}
              trailing={<ErgStatusChip label={taskStatusLabel(t.status)} tone={taskStatusTone(t.status)} />}
            />
          ))
        )}
      </MobileCard>
      <MobileCard title="Trường của tôi">
        {(schools.data ?? []).slice(0, 3).map((s) => (
          <MobileRow
            key={s.id}
            meta={`${s.assetCount} thiết bị · ${s.roomCount} phòng máy · ${s.openIncidents} sự cố mở`}
            onClick={() => go(`/ams/m/school/${s.id}`)}
            title={s.name}
          />
        ))}
      </MobileCard>
    </>
  );
}
