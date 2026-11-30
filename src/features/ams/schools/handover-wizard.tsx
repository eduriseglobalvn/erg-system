import { useState } from "react";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgSearchField, ErgSelect, ErgStatusChip } from "@/components/erg-mui";
import { useAmsAssets, useAmsContracts, useAmsCreateMovementMutation, useAmsRooms, useAmsSchools } from "@/features/ams/api/ams-query";
import { amsErrorMessage } from "@/features/ams/utils/ams-errors";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { CONTRACT_KIND } from "@/features/ams/schools/schools-common";

const STEPS = ["Trường, hợp đồng", "Chọn thiết bị", "Xếp vào phòng", "Quản lý duyệt", "Lắp tại trường (điện thoại)", "Trường ký nhận"];
const LAST_EDITABLE = 3;

function SchoolStep({ schoolId, contractId, onSchool, onContract }: { schoolId: string; contractId: string; onSchool: (id: string) => void; onContract: (id: string) => void }) {
  const schools = useAmsSchools();
  const contracts = useAmsContracts();
  const mine = (contracts.data ?? []).filter((c) => c.schoolId === schoolId);
  return (
    <AmsCard subtitle="Trường lấy từ LMS, không tạo mới tại đây" title="Giao cho">
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
        <ErgSelect
          label="Trường"
          onChange={(e) => { onSchool(e.target.value); onContract(""); }}
          options={(schools.data ?? []).map((s) => ({ value: s.id, label: s.name }))}
          value={schoolId}
        />
        <ErgSelect
          disabled={!schoolId}
          label="Hợp đồng"
          onChange={(e) => onContract(e.target.value)}
          options={mine.map((c) => ({ value: c.id, label: `${c.code} · ${CONTRACT_KIND[c.kind]}` }))}
          value={contractId}
        />
      </Box>
    </AmsCard>
  );
}

function AssetStep({ picked, onToggle }: { picked: string[]; onToggle: (id: string) => void }) {
  const [q, setQ] = useState("");
  const query = useAmsAssets({ status: "in_stock", q, size: 200 });
  return (
    <AmsCard subtitle="Chỉ chọn được máy đang ở kho" title="Thiết bị đã chọn">
      <ErgSearchField onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã hoặc model" value={q} />
      <AmsQueryState empty={{ title: "Không có thiết bị nào trong kho" }} query={query}>
        {(page) => (
          <Box sx={{ display: "flex", flexDirection: "column", maxHeight: 360, mt: 1, overflowY: "auto" }}>
            {page.items.map((a) => (
              <FormControlLabel
                control={<Checkbox checked={picked.includes(a.id)} onChange={() => onToggle(a.id)} />}
                key={a.id}
                label={<Typography noWrap title={`${a.code} · ${a.model}`} variant="body2">{a.code} · {a.model}</Typography>}
                sx={{ minWidth: 0, "& .MuiFormControlLabel-label": { minWidth: 0 } }}
              />
            ))}
          </Box>
        )}
      </AmsQueryState>
    </AmsCard>
  );
}

function RoomStep({ schoolId, roomId, onRoom }: { schoolId: string; roomId: string; onRoom: (id: string) => void }) {
  const rooms = useAmsRooms(schoolId);
  return (
    <AmsCard subtitle="Xếp theo thứ tự mã; nhân viên IT lắp lệch thì quét lại tại chỗ, hệ thống cập nhật theo thực tế" title="Xếp vào phòng">
      <ErgSelect label="Phòng" onChange={(e) => onRoom(e.target.value)} options={(rooms.data ?? []).map((r) => ({ value: r.id, label: `${r.name} · ${r.seatCount} vị trí` }))} value={roomId} />
    </AmsCard>
  );
}

export function HandoverWizard() {
  const [step, setStep] = useState(0);
  const [schoolId, setSchoolId] = useState("");
  const [contractId, setContractId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const create = useAmsCreateMovementMutation();
  const schools = useAmsSchools();
  const schoolName = schools.data?.find((s) => s.id === schoolId)?.name ?? "—";
  const canNext = step === 0 ? Boolean(schoolId && contractId) : step === 1 ? picked.length > 0 : step === 2 ? Boolean(roomId) : true;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const submit = () => create.mutate(
    { kind: "handover", schoolId, assetIds: picked, contractId: contractId || null, roomId: roomId || null },
    { onSuccess: () => { setSent(true); setStep(4); } },
  );

  return (
    <AmsPageFrame crumb="Trường học / Bàn giao cho trường" description="Bàn giao thiết bị từ kho cho trường, 6 bước" title="Bàn giao cho trường">
      <Stepper activeStep={step} alternativeLabel sx={{ mb: 3 }}>
        {STEPS.map((label) => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}
      </Stepper>
      {step === 0 ? <SchoolStep contractId={contractId} onContract={setContractId} onSchool={setSchoolId} schoolId={schoolId} /> : null}
      {step === 1 ? <AssetStep onToggle={toggle} picked={picked} /> : null}
      {step === 2 ? <RoomStep onRoom={setRoomId} roomId={roomId} schoolId={schoolId} /> : null}
      {step === 3 ? (
        <AmsCard subtitle="Kiểm lại trước khi gửi quản lý duyệt" title="Tóm tắt đợt bàn giao">
          <AmsKeyValue label="Trường" value={schoolName} />
          <AmsKeyValue label="Số thiết bị" value={picked.length} />
          <AmsKeyValue label="Xuất từ" value="Kho trung tâm" />
        </AmsCard>
      ) : null}
      {step >= 4 ? (
        <AmsCard subtitle="Hai bước này làm trên điện thoại, màn hình này chỉ theo dõi trạng thái" title={STEPS[step]}>
          <ErgStatusChip label={sent ? "Đã gửi duyệt, chờ thực hiện" : "Chưa gửi"} tone="info" />
        </AmsCard>
      ) : null}
      {step <= LAST_EDITABLE ? (
        <Box sx={{ display: "flex", gap: 1.5, justifyContent: "flex-end", mt: 3 }}>
          {step > 0 ? <ErgButton onClick={() => setStep(step - 1)} variant="outlined">Quay lại</ErgButton> : null}
          {step < LAST_EDITABLE ? (
            <ErgButton disabled={!canNext} onClick={() => setStep(step + 1)} variant="contained">Tiếp tục</ErgButton>
          ) : (
            <ErgButton disabled={create.isPending || picked.length === 0} loading={create.isPending} onClick={submit} variant="contained">Gửi quản lý duyệt</ErgButton>
          )}
        </Box>
      ) : null}
      {create.isError ? <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">{amsErrorMessage(create.error, "Không gửi được, thử lại.")}</Typography> : null}
    </AmsPageFrame>
  );
}
