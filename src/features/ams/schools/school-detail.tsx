import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";

import { ErgButton, ErgMetricStrip, ErgStatusChip } from "@/components/erg-mui";
import { useAmsContracts, useAmsIncidents, useAmsMovements, useAmsRooms, useAmsSchool } from "@/features/ams/api/ams-query";
import type { AmsRoom, AmsSchool } from "@/features/ams/api/ams-types";
import { RoomDialog } from "@/features/ams/schools/room-dialog";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { CONTRACT_KIND, CONTRACT_STATUS, ONBOARD_STATE, TruncatedName, dateOrDash } from "@/features/ams/schools/schools-common";
import { formatVnd, incidentStatusLabel, movementKindLabel, movementStatusLabel } from "@/features/ams/utils/ams-format";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

function Rooms({ schoolId }: { schoolId: string }) {
  const navigate = useNavigate();
  const query = useAmsRooms(schoolId);
  const { canManageSites, canDeleteSites } = useAmsAccess();
  /** undefined: closed; null: new room. */
  const [editing, setEditing] = useState<AmsRoom | null | undefined>(undefined);
  return (
    <AmsCard
      action={canManageSites ? <ErgButton onClick={() => setEditing(null)} size="small" variant="outlined">Thêm phòng</ErgButton> : undefined}
      subtitle="Phòng do cổng tài sản quản lý, gắn vào trường của LMS"
      title="Phòng máy"
    >
      {editing !== undefined ? (
        <RoomDialog canDelete={canDeleteSites} key={editing?.id ?? "new"} onClose={() => setEditing(undefined)} room={editing} schoolId={schoolId} />
      ) : null}
      <AmsQueryState empty={{ title: "Chưa có phòng máy", description: canManageSites ? "Bấm Thêm phòng để tạo phòng máy đầu tiên." : undefined }} query={query}>
        {(rooms) => (
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
            {rooms.map((room) => {
              const counts = { ok: 0, warn: 0, error: 0 };
              room.seats.forEach((s) => { if (s.state !== "empty") counts[s.state] += 1; });
              return (
                <Box key={room.id} sx={{ minWidth: 0 }}>
                <ButtonBase
                  onClick={() => void navigate({ to: "/ams/schools/$schoolId/rooms/$roomId", params: { schoolId, roomId: room.id } })}
                  sx={{ alignItems: "flex-start", border: "1px solid", borderColor: "divider", borderRadius: `${radius.card}px`, display: "block", minWidth: 0, p: 2, textAlign: "left", width: "100%" }}
                >
                  <TruncatedName name={room.name} />
                  <Typography color="text.secondary" variant="body2">{room.seatCount} vị trí · {room.rows} × {room.cols}</Typography>
                  <Typography color="text.secondary" variant="caption">Tốt {counts.ok} · Đang sửa {counts.warn} · Hỏng {counts.error}</Typography>
                </ButtonBase>
                {canManageSites ? <ErgButton onClick={() => setEditing(room)} size="small" variant="text">Sửa phòng</ErgButton> : null}
                </Box>
              );
            })}
          </Box>
        )}
      </AmsQueryState>
    </AmsCard>
  );
}

function SchoolSide({ school }: { school: AmsSchool }) {
  const { canSeeCost } = useAmsAccess();
  const contracts = useAmsContracts();
  const incidents = useAmsIncidents();
  const movements = useAmsMovements();
  const myContracts = (contracts.data ?? []).filter((c) => c.schoolId === school.id);
  const myIncidents = (incidents.data ?? []).filter((i) => (i.schoolId ? i.schoolId === school.id : i.schoolName === school.name) && i.status !== "resolved");
  const myMovements = (movements.data ?? []).filter((m) => m.schoolId === school.id);
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
      <AmsCard title="Hợp đồng">
        {myContracts.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có hợp đồng.</Typography> : null}
        {myContracts.map((c) => (
          <Box key={c.id} sx={{ pb: 1 }}>
            <AmsKeyValue label="Số hợp đồng" value={c.code} />
            <AmsKeyValue label="Hình thức" value={CONTRACT_KIND[c.kind]} />
            <AmsKeyValue label="Thời hạn" value={`${dateOrDash(c.startDate)} → ${dateOrDash(c.endDate)}`} />
            {canSeeCost && c.monthlyFee != null ? <AmsKeyValue label="Phí thu" value={`${formatVnd(c.monthlyFee)}/tháng`} /> : null}
            {canSeeCost && c.assetCost != null ? <AmsKeyValue label="Nguyên giá thiết bị" value={formatVnd(c.assetCost)} /> : null}
            <ErgStatusChip label={CONTRACT_STATUS[c.status].label} tone={CONTRACT_STATUS[c.status].tone} />
          </Box>
        ))}
      </AmsCard>
      <AmsCard title="Sự cố đang mở">
        {myIncidents.length === 0 ? <Typography color="text.secondary" variant="body2">Không có sự cố đang mở.</Typography> : null}
        {myIncidents.map((i) => (
          <Box key={i.id} sx={{ minWidth: 0, py: 0.5 }}>
            <Typography noWrap title={i.title} variant="body2">{i.assetCode} · {i.title}</Typography>
            <Typography color="text.secondary" variant="caption">{incidentStatusLabel(i.status)} · {dateOrDash(i.reportedAt)}</Typography>
          </Box>
        ))}
      </AmsCard>
      <AmsCard title="Bàn giao và biên bản">
        {myMovements.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có đợt bàn giao.</Typography> : null}
        {myMovements.map((m) => (
          <Box key={m.id} sx={{ minWidth: 0, py: 0.5 }}>
            <Typography noWrap variant="body2">{m.code} · {movementKindLabel(m.kind)} {m.assetCount} thiết bị</Typography>
            <Typography color="text.secondary" variant="caption">{dateOrDash(m.createdAt)} · {movementStatusLabel(m.status)}</Typography>
          </Box>
        ))}
      </AmsCard>
    </Box>
  );
}

export function SchoolDetail() {
  const { schoolId = "" } = useParams({ strict: false });
  const navigate = useNavigate();
  const query = useAmsSchool(schoolId);
  const { canManageMovements, canSeeTotals } = useAmsAccess();
  const school = query.data;
  return (
    <AmsPageFrame
      actions={canManageMovements ? <ErgButton onClick={() => void navigate({ to: "/ams/handover/new" })} variant="contained">Bàn giao thêm</ErgButton> : undefined}
      crumb="Trường & phòng máy"
      title={school?.name ?? "Chi tiết trường"}
    >
      <AmsQueryState query={query}>
        {(s) => (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <Box sx={{ alignItems: "center", bgcolor: "background.default", border: "1px solid", borderColor: "divider", borderRadius: `${radius.card}px`, display: "flex", flexWrap: "wrap", gap: 2, px: 2.5, py: 1.5 }}>
              <ErgStatusChip label="Lấy từ LMS, chỉ đọc" tone="info" />
              <ErgStatusChip label={ONBOARD_STATE[s.onboardState].label} tone={ONBOARD_STATE[s.onboardState].tone} />
              <Typography color="text.secondary" variant="body2">Địa chỉ</Typography>
              <Typography sx={{ minWidth: 0 }} variant="body2">{s.address}</Typography>
            </Box>
            <ErgMetricStrip
              items={[
                { label: "Thiết bị tại trường", value: s.assetCount },
                { label: "Phòng máy", value: s.roomCount },
                { label: "Hợp đồng", value: s.contractCount },
                { label: "Sự cố đang mở", value: s.openIncidents },
              ]}
            />
            {canSeeTotals ? (
              <ErgMetricStrip
                items={[
                  { label: "Đã đầu tư", value: formatVnd(s.cost), hint: "Nguyên giá thiết bị tại trường" },
                  { label: "Giá trị còn lại", value: formatVnd(s.bookValue), hint: "Sau khấu hao" },
                  { label: "Thu mỗi tháng", value: s.monthlyFee != null ? formatVnd(s.monthlyFee) : "—", hint: "Hợp đồng đang hiệu lực" },
                ]}
              />
            ) : null}
            <Box sx={{ alignItems: "start", display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" } }}>
              <Rooms schoolId={s.id} />
              <SchoolSide school={s} />
            </Box>
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
