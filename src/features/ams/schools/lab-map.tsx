import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useNavigate, useParams } from "@tanstack/react-router";

import { ErgButton, ErgStatusChip } from "@/components/erg-mui";
import { useAmsAssets, useAmsRoom } from "@/features/ams/api/ams-query";
import type { AmsRoom, AmsSeat } from "@/features/ams/api/ams-types";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { assetStatusLabel, type AmsTone } from "@/features/ams/utils/ams-format";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

const SEAT: Record<AmsSeat["state"], { label: string; main: string; light: string; tone: AmsTone }> = {
  ok: { label: "Tốt", main: "success.main", light: "success.light", tone: "success" },
  warn: { label: "Đang sửa", main: "warning.main", light: "warning.light", tone: "warning" },
  error: { label: "Hỏng", main: "error.main", light: "error.light", tone: "error" },
  empty: { label: "Trống", main: "divider", light: "background.paper", tone: "neutral" },
};

function SeatPanel({ room, seat, schoolId }: { room: AmsRoom; seat: AmsSeat | undefined; schoolId: string }) {
  const assets = useAmsAssets({ schoolId, size: 500 });
  if (!seat) {
    return (
      <AmsCard subtitle="Bấm vào một vị trí trên sơ đồ để xem thiết bị." title="Chưa chọn máy">
        <Typography color="text.secondary" variant="body2">{room.name}</Typography>
      </AmsCard>
    );
  }
  const items = (assets.data?.items ?? []).filter((a) => seat.assetIds.includes(a.id));
  return (
    <AmsCard
      action={<ErgStatusChip label={SEAT[seat.state].label} tone={SEAT[seat.state].tone} />}
      subtitle={room.name}
      title={`Máy ${String(seat.seatNo).padStart(2, "0")}`}
    >
      {items.length === 0 ? <Typography color="text.secondary" variant="body2">Vị trí này chưa có thiết bị.</Typography> : null}
      {items.map((a) => (
        <Box key={a.id} sx={{ minWidth: 0, py: 0.5 }}>
          <AmsKeyValue label={a.code} value={a.model} />
          <Typography color="text.secondary" variant="caption">{assetStatusLabel(a.status)}{a.serial ? ` · ${a.serial}` : ""}</Typography>
        </Box>
      ))}
    </AmsCard>
  );
}

export function LabMap() {
  const { schoolId = "", roomId = "" } = useParams({ strict: false });
  const navigate = useNavigate();
  const query = useAmsRoom(roomId);
  const { canRunAudit } = useAmsAccess();
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <AmsPageFrame
      actions={canRunAudit ? <ErgButton onClick={() => void navigate({ to: "/ams/audit" })} variant="contained">Kiểm kê phòng này</ErgButton> : undefined}
      crumb="Trường & phòng máy"
      title={query.data?.name ?? "Phòng máy"}
    >
      <AmsQueryState query={query}>
        {(room) => (
          <Box sx={{ alignItems: "start", display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" } }}>
            <AmsCard subtitle={`${room.seatCount} vị trí · ${room.rows} dãy × ${room.cols} máy`} title="Sơ đồ chỗ ngồi">
              <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: `repeat(${room.cols}, minmax(0, 1fr))` }}>
                {room.seats.map((seat) => {
                  const tone = SEAT[seat.state];
                  return (
                    <ButtonBase
                      aria-label={`Máy ${seat.seatNo}: ${tone.label}`}
                      aria-pressed={selected === seat.seatNo}
                      key={seat.seatNo}
                      onClick={() => setSelected(seat.seatNo)}
                      sx={{ bgcolor: tone.light, border: "2px solid", borderColor: selected === seat.seatNo ? "primary.main" : tone.main, borderRadius: `${radius.control}px`, minHeight: 44, minWidth: 0, p: 0.5 }}
                    >
                      <Typography variant="caption">{String(seat.seatNo).padStart(2, "0")}</Typography>
                    </ButtonBase>
                  );
                })}
              </Box>
            </AmsCard>
            <SeatPanel room={room} schoolId={schoolId} seat={room.seats.find((s) => s.seatNo === selected)} />
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
