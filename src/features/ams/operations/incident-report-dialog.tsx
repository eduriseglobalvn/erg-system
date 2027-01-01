import { useState } from "react";
import Typography from "@mui/material/Typography";

import { ErgSelect, ErgTextField } from "@/components/erg-mui";
import { amsApi } from "@/features/ams/api/ams-api";
import { useAmsReportIncidentMutation } from "@/features/ams/api/ams-query";
import type { AmsAsset, AmsIncident } from "@/features/ams/api/ams-types";
import { AmsFormDialog } from "@/features/ams/components/ams-form";

const SEVERITIES: Array<{ value: AmsIncident["severity"]; label: string }> = [
  { value: "low", label: "Thấp: vẫn dùng được" },
  { value: "medium", label: "Trung bình: dùng hạn chế" },
  { value: "high", label: "Cao: không dùng được" },
];

/** Desktop report of an incident: the machine is found by its printed code, the same lookup the phone scan uses. */
export function IncidentReportDialog({ onClose }: { onClose: () => void }) {
  const report = useAmsReportIncidentMutation();
  const [code, setCode] = useState("");
  const [asset, setAsset] = useState<AmsAsset | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<AmsIncident["severity"]>("medium");

  const lookup = async () => {
    const wanted = code.trim();
    if (!wanted || asset?.code === wanted.toUpperCase()) return;
    try {
      setAsset(await amsApi.findByQr(wanted));
      setNotFound(false);
    } catch {
      setAsset(null);
      setNotFound(true);
    }
  };

  return (
    <AmsFormDialog
      loading={report.isPending}
      onClose={onClose}
      onSubmit={() => asset && report.mutate({ assetId: asset.id, title: title.trim(), severity }, { onSuccess: onClose })}
      open
      submitDisabled={!asset || !title.trim()}
      submitLabel="Ghi sự cố"
      title="Ghi sự cố"
    >
      <ErgTextField
        error={notFound}
        helperText={notFound ? "Không tìm thấy tài sản có mã này" : "Mã in trên tem, ví dụ ERG-PC-0312"}
        label="Mã tài sản"
        onBlur={() => void lookup()}
        onChange={(e) => { setCode(e.target.value); setAsset(null); }}
        onKeyDown={(e) => { if (e.key === "Enter") void lookup(); }}
        value={code}
      />
      {asset ? (
        <Typography color="text.secondary" variant="body2">
          {asset.model} · {asset.schoolName ?? "Kho trung tâm"}{asset.roomName ? ` · ${asset.roomName}` : ""}
        </Typography>
      ) : null}
      <ErgTextField label="Máy bị gì" minRows={2} multiline onChange={(e) => setTitle(e.target.value)} placeholder="Máy không lên nguồn" value={title} />
      <ErgSelect label="Mức độ" onChange={(e) => setSeverity(e.target.value as AmsIncident["severity"])} options={SEVERITIES} value={severity} />
    </AmsFormDialog>
  );
}
