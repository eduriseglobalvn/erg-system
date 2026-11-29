import Typography from "@mui/material/Typography";

import { ErgStatusChip } from "@/components/erg-mui";
import { formatDateVi } from "@/domain/formatters/format-date";
import { useAmsAuditRounds, useAmsRooms } from "@/features/ams/api/ams-query";
import type { AmsAuditRound } from "@/features/ams/api/ams-types";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { MobileProgress } from "@/features/ams/mobile/mobile-progress";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileRow, useGo } from "@/features/ams/mobile/mobile-ui";

const STATUS = {
  planned: { label: "Chưa bắt đầu", tone: "neutral" },
  in_progress: { label: "Đang kiểm", tone: "info" },
  done: { label: "Xong", tone: "success" },
} as const;

function RoundRooms({ round }: { round: AmsAuditRound }) {
  const go = useGo();
  const rooms = useAmsRooms(round.schoolId).data ?? [];
  return (
    <>
      {rooms.map((r) => (
        <MobileRow key={r.id} meta={`${r.seatCount} máy`} onClick={() => go(`/ams/m/audit/${round.id}/${r.id}`)} title={r.name} />
      ))}
    </>
  );
}

export function MobileAuditRoomsView() {
  const query = useAmsAuditRounds();
  return (
    <>
      <MobileTopBar backTo="/ams/m/menu" subtitle="Chọn phòng để kiểm" title="Kiểm kê phòng máy" />
      <AmsQueryState empty={{ title: "Chưa có đợt kiểm kê", description: "Đợt mới được mở ở bản desktop." }} query={query}>
        {(rounds) =>
          rounds.map((r) => (
            <MobileCard key={r.id} title={`${r.code} · ${r.schoolName}`} trailing={<ErgStatusChip label={STATUS[r.status].label} tone={STATUS[r.status].tone} />}>
              <Typography color="text.secondary" variant="caption">Hạn {formatDateVi(r.dueDate)} · {r.found} / {r.expected} thiết bị</Typography>
              <MobileProgress done={r.found} label={`Tiến độ ${r.code}`} total={r.expected} />
              {r.status === "done" ? null : <RoundRooms round={r} />}
            </MobileCard>
          ))
        }
      </AmsQueryState>
    </>
  );
}
