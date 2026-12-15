import { useState } from "react";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui";
import { amsApi } from "@/features/ams/api/ams-api";
import { useCreateAssetFromLabel } from "@/features/ams/api/ams-query";
import { emptyDraft, KindStep, seatInvalid, PlaceStep, SerialStep, StatusStep, type LabelDraft } from "@/features/ams/mobile/label-onboard-steps";
import { labelRoute } from "@/features/ams/mobile/label-route";
import { MobileProgress } from "@/features/ams/mobile/mobile-progress";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { useGo } from "@/features/ams/mobile/mobile-ui";
import { ApiClientError } from "@/lib/api-client/errors";

const STEP_COUNT = 4;
const ERRORS: Record<string, string> = {
  AMS_SERIAL_DUPLICATE: "Serial này đã có trong hệ thống. Kiểm tra lại serial hoặc để trống.",
  AMS_SEAT_TAKEN: "Số máy này đã có máy khác. Chọn số máy khác.",
  DATA_CONFLICT: "Số máy hoặc serial vừa bị người khác dùng. Kiểm tra lại.",
};

/** M20: book a machine that was bought before AMS onto a blank label, in four short steps. */
export function MobileLabelOnboardView({ token }: { token: string }) {
  const go = useGo();
  const create = useCreateAssetFromLabel();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<LabelDraft>(emptyDraft);
  const [error, setError] = useState("");
  const patch = (p: Partial<LabelDraft>) => setDraft((d) => ({ ...d, ...p }));
  const ready = [Boolean(draft.categoryId && draft.model.trim()), true, Boolean(draft.schoolId) && !seatInvalid(draft.seatNo), true][step];

  const fail = async (e: unknown) => {
    const code = e instanceof ApiClientError ? e.code : "";
    if (code === "AMS_LABEL_LINKED") {
      const to = await amsApi.lookupLabel(token).then((r) => labelRoute(r, token), () => null);
      if (to) return go(to);
    }
    setError(ERRORS[code] ?? "Chưa lưu được máy, thử lại.");
  };
  const save = () => {
    setError("");
    const seat = draft.roomId && draft.seatNo.trim() ? Number(draft.seatNo) : null;
    const accessories = ([["monitor", draft.monitor], ["keyboard", draft.keyboard], ["mouse", draft.mouse]] as const)
      .filter(([, serial]) => serial.trim())
      .map(([kind, serial]) => ({ kind, serial: serial.trim() }));
    const input = { categoryId: draft.categoryId, model: draft.model.trim(), serial: draft.serial.trim(), schoolId: draft.schoolId, roomId: draft.roomId || null, seatNo: seat, status: draft.status, accessories };
    create.mutate({ token, input }, { onSuccess: (asset) => go(`/ams/m/a/${asset.id}`), onError: (e) => void fail(e) });
  };

  const props = { draft, patch };
  return (
    <>
      <MobileTopBar backTo="/ams/m/scan" subtitle={`Bước ${step + 1} / ${STEP_COUNT}`} title="Nhập máy từ tem" />
      <MobileProgress done={step + 1} label="Tiến độ nhập máy" total={STEP_COUNT} />
      {[<KindStep key={0} {...props} />, <SerialStep key={1} {...props} />, <PlaceStep key={2} {...props} />, <StatusStep key={3} {...props} />][step]}
      {error ? <Typography color="error" role="alert" sx={{ mb: 1.5 }} variant="body2">{error}</Typography> : null}
      {step < STEP_COUNT - 1 ? (
        <ErgButton disabled={!ready} fullWidth onClick={() => setStep(step + 1)} sx={{ minHeight: 48, mb: 1 }} variant="contained">Tiếp</ErgButton>
      ) : (
        <ErgButton fullWidth loading={create.isPending} onClick={save} sx={{ minHeight: 48, mb: 1 }} variant="contained">Lưu máy</ErgButton>
      )}
      {step > 0 ? <ErgButton fullWidth onClick={() => setStep(step - 1)} sx={{ minHeight: 48 }} variant="outlined">Quay lại</ErgButton> : null}
    </>
  );
}
