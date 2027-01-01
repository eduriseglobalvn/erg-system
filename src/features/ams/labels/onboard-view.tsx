import { useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ErgButton, ErgSelect, ErgTextField, ergChipTabsSx } from "@/components/erg-mui";
import { todayInput } from "@/domain/formatters/format-date";
import { useAmsCategories, useAmsOnboardAssetsMutation, useAmsRooms, useAmsSchools } from "@/features/ams/api/ams-query";
import { AmsCard, AmsKeyValue, AmsPageFrame } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { detectDuplicateSerials, openingDepreciation, parsePastedAssetRows } from "@/features/ams/labels/onboard-helpers";
import { OnboardTable, checkRow } from "@/features/ams/labels/onboard-table";
import type { RowCheck } from "@/features/ams/labels/onboard-table";
import { formatVnd } from "@/features/ams/utils/ams-format";

const STEPS = ["Trường, phòng", "Danh sách máy", "Giá và ngày đã giao", "In tem", "Dán và đối chiếu tại trường"];
type Filter = "all" | "no_serial" | "no_cost";

export function OnboardView() {
  const { canEditCost } = useAmsAccess();
  const schools = useAmsSchools();
  const categories = useAmsCategories();
  const [schoolId, setSchoolId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [handoverDate, setHandoverDate] = useState(todayInput);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const rooms = useAmsRooms(schoolId);
  const submit = useAmsOnboardAssetsMutation();

  const category = categories.data?.find((c) => c.id === categoryId) ?? categories.data?.[0];
  const rows = useMemo(() => parsePastedAssetRows(text), [text]);
  const duplicates = useMemo(() => detectDuplicateSerials(rows), [rows]);
  const checks: RowCheck[] = rows.map((r, i) => checkRow(r, i, duplicates, canEditCost));
  const shown = rows.map((_, i) => i).filter((i) => filter === "all" || checks[i] === filter);
  const totals = rows.reduce(
    (t, r) => {
      if (r.cost == null) return t;
      const d = openingDepreciation({ cost: r.cost, months: category?.depreciationMonths ?? 36, handoverDate, asOf: todayInput() });
      return { cost: t.cost + r.cost, accumulated: t.accumulated + d.accumulated, bookValue: t.bookValue + d.bookValue };
    },
    { cost: 0, accumulated: 0, bookValue: 0 },
  );
  const activeStep = !schoolId ? 0 : rows.length === 0 ? 1 : 2;
  const canSubmit = Boolean(schoolId && category && rows.length > 0 && !submit.isPending);
  const write = () =>
    submit.mutate({
      schoolId,
      roomId: roomId || null,
      handoverDate,
      rows: rows.map((r) => ({ model: r.model, serial: r.serial, cost: canEditCost ? r.cost : null, categoryId: category!.id, seatNo: r.seatNo })),
    });

  return (
    <AmsPageFrame
      actions={<ErgButton disabled={!canSubmit} loading={submit.isPending} onClick={write}>{`Ghi ${rows.length} máy vào sổ`}</ErgButton>}
      crumb="Tài sản / Máy đã cấp phát từ trước"
      description="Cho những máy đã nằm ở trường từ trước khi có hệ thống. Không tạo đợt bàn giao mới, không bắt trường ký lại"
      title="Đưa máy đang dùng vào sổ"
    >
      <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 2 }}>
        {STEPS.map((label) => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}
      </Stepper>
      {submit.isSuccess ? <Alert severity="success" sx={{ mb: 2 }}>{`Đã ghi ${rows.length} máy vào sổ. Máy có trong sổ ngay, nhưng chưa có tem.`}</Alert> : null}
      {submit.isError ? <Alert severity="error" sx={{ mb: 2 }}>Không ghi được vào sổ. Thử lại sau.</Alert> : null}
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" } }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <AmsCard subtitle="Trường lấy từ LMS, không tạo mới tại đây" title="Máy này đang ở đâu, từ khi nào">
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(4, minmax(0, 1fr))" } }}>
              <ErgSelect label="Trường" onChange={(e) => { setSchoolId(e.target.value); setRoomId(""); }} options={(schools.data ?? []).map((s) => ({ value: s.id, label: s.name }))} value={schoolId} />
              <ErgSelect disabled={!schoolId} label="Phòng" onChange={(e) => setRoomId(e.target.value)} options={(rooms.data ?? []).map((r) => ({ value: r.id, label: r.name }))} value={roomId} />
              <ErgSelect label="Loại máy" onChange={(e) => setCategoryId(e.target.value)} options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))} value={category?.id ?? ""} />
              <ErgTextField label="Ngày đã bàn giao thực tế" onChange={(e) => setHandoverDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} type="date" value={handoverDate} />
            </Box>
          </AmsCard>
          <AmsCard subtitle="Dán từ file Excel đang theo dõi: Model, Serial, Giá, Vị trí (mỗi cột cách nhau bằng tab)" title="Danh sách máy">
            <ErgTextField label="Dán từ Excel" minRows={5} multiline onChange={(e) => setText(e.target.value)} value={text} />
            {rows.length > 0 ? (
              <Box sx={{ mt: 2 }}>
                <Tabs onChange={(_, v: Filter) => setFilter(v)} scrollButtons={false} sx={[ergChipTabsSx, { mb: 1 }]} value={filter} variant="scrollable">
                  <Tab label={`Tất cả ${rows.length}`} value="all" />
                  <Tab label={`Thiếu serial ${checks.filter((c) => c === "no_serial").length}`} value="no_serial" />
                  {canEditCost ? <Tab label={`Thiếu giá ${checks.filter((c) => c === "no_cost").length}`} value="no_cost" /> : null}
                </Tabs>
                <OnboardTable checks={checks} duplicates={duplicates} indices={shown} rows={rows} showCost={canEditCost} />
              </Box>
            ) : null}
          </AmsCard>
        </Box>
        {canEditCost ? (
          <AmsCard subtitle="Số này cần khớp với sổ kế toán" title="Số dư đầu kỳ của đợt nhập này">
            <AmsKeyValue label="Số máy" value={rows.length} />
            <AmsKeyValue label="Nguyên giá" value={formatVnd(totals.cost)} />
            <AmsKeyValue label="Đã khấu hao tới hôm nay" value={formatVnd(totals.accumulated)} />
            <AmsKeyValue label="Giá trị còn lại" value={formatVnd(totals.bookValue)} />
          </AmsCard>
        ) : null}
      </Box>
    </AmsPageFrame>
  );
}
