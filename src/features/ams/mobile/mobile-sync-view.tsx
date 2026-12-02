import Typography from "@mui/material/Typography";
import { useQueryClient } from "@tanstack/react-query";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { amsKeys } from "@/features/ams/api/ams-query";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard } from "@/features/ams/mobile/mobile-ui";
import { useOnlineStatus } from "@/hooks/use-online-status";

// The outbox and per-school cache lists need the backend; until then only the network state is real.
const PENDING_NOTE = <ErgStatusChip dot={false} label="Có khi nối backend" tone="neutral" />;

export function MobileSyncView() {
  const online = useOnlineStatus();
  const queryClient = useQueryClient();
  return (
    <>
      <MobileTopBar backTo="/ams/m/menu" title="Đồng bộ & dữ liệu trong máy" />
      <MobileCard>
        <Typography variant="subtitle2">{online ? "Đang có mạng" : "Đang mất mạng"}</Typography>
        <Typography color="text.secondary" variant="body2">
          {online ? "Dữ liệu được làm mới tự động." : "Vẫn làm việc bình thường. Thao tác sẽ tự gửi khi có mạng."}
        </Typography>
      </MobileCard>
      <MobileCard title="Đang chờ gửi" trailing={PENDING_NOTE}>
        <Typography color="text.secondary" variant="body2">Danh sách thao tác chờ gửi sẽ hiện ở đây.</Typography>
      </MobileCard>
      <MobileCard title="Cần bạn xem lại" trailing={PENDING_NOTE}>
        <Typography color="text.secondary" variant="body2">Thao tác bị máy chủ từ chối (xung đột vị trí) sẽ hiện ở đây.</Typography>
      </MobileCard>
      <MobileCard title="Dữ liệu lưu trong máy" trailing={PENDING_NOTE}>
        <Typography color="text.secondary" variant="body2">Số thiết bị đã lưu theo từng trường và ảnh chờ gửi.</Typography>
      </MobileCard>
      <ErgButton disabled={!online} fullWidth onClick={() => void queryClient.invalidateQueries({ queryKey: amsKeys.all })} sx={{ minHeight: 48 }} variant="contained">
        Thử đồng bộ lại
      </ErgButton>
    </>
  );
}
