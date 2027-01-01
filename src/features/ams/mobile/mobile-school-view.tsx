import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { useAmsRooms, useAmsSchool, useAmsSchools } from "@/features/ams/api/ams-query";
import type { AmsRoom, AmsSeat } from "@/features/ams/api/ams-types";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileRow, useGo } from "@/features/ams/mobile/mobile-ui";

const SEAT_COLOR: Record<AmsSeat["state"], string> = { ok: "success.main", warn: "warning.main", error: "error.main", empty: "divider" };

function Stat({ label, value, danger = false }: { label: string; value: number; danger?: boolean }) {
  return (
    <Box sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 1.75, minWidth: 0, p: 1.25 }}>
      <Typography color="text.secondary" noWrap variant="caption">{label}</Typography>
      <Typography color={danger && value > 0 ? "error" : "text.primary"} variant="h6">{value}</Typography>
    </Box>
  );
}

function RoomCard({ room }: { room: AmsRoom }) {
  const go = useGo();
  const { canManageLots, canRunAudit } = useAmsAccess();
  const bad = room.seats.filter((s) => s.state === "error" || s.state === "warn").length;
  return (
    <MobileCard title={room.name} trailing={bad ? <ErgStatusChip label={`${bad} cần xem`} tone="warning" /> : null}>
      <Typography color="text.secondary" variant="caption">{room.seatCount} máy học sinh</Typography>
      <Box aria-label={`Sơ đồ ${room.seatCount} máy, ${bad} máy cần xem`} role="img" sx={{ display: "grid", gap: 0.5, gridTemplateColumns: "repeat(10, minmax(0, 1fr))", my: 1.25 }}>
        {room.seats.map((s) => <Box key={s.seatNo} sx={{ aspectRatio: "1", bgcolor: SEAT_COLOR[s.state], borderRadius: 0.5 }} />)}
      </Box>
      <Box sx={{ display: "flex", gap: 1 }}>
        {canRunAudit ? <ErgButton onClick={() => go("/ams/m/audit")} sx={{ flex: 1, minHeight: 44 }} variant="outlined">Kiểm kê</ErgButton> : null}
        {canManageLots ? <ErgButton onClick={() => go(`/ams/m/onboard/${room.id}`)} sx={{ flex: 1, minHeight: 44 }} variant="outlined">Nhập máy</ErgButton> : null}
      </Box>
    </MobileCard>
  );
}

export function MobileSchoolView({ schoolId }: { schoolId: string }) {
  const go = useGo();
  const school = useAmsSchool(schoolId);
  const rooms = useAmsRooms(schoolId);
  const schools = useAmsSchools();
  const [picking, setPicking] = useState(false);

  return (
    <AmsQueryState query={school}>
      {(s) => (
        <>
          <MobileTopBar
            subtitle={s.address}
            title={s.name}
            trailing={<ErgButton onClick={() => setPicking((p) => !p)} sx={{ flexShrink: 0, minHeight: 44 }} variant="outlined">Đổi trường</ErgButton>}
          />
          {picking ? (
            <MobileCard title="Chọn trường">
              {(schools.data ?? []).map((x) => <MobileRow key={x.id} onClick={() => go(`/ams/m/school/${x.id}`)} title={x.name} />)}
            </MobileCard>
          ) : null}
          <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(3, minmax(0, 1fr))", mb: 1.5 }}>
            <Stat label="Thiết bị" value={s.assetCount} />
            <Stat danger label="Sự cố mở" value={s.openIncidents} />
            <Stat label="Phòng máy" value={s.roomCount} />
          </Box>
          {(rooms.data ?? []).map((r) => <RoomCard key={r.id} room={r} />)}
        </>
      )}
    </AmsQueryState>
  );
}
