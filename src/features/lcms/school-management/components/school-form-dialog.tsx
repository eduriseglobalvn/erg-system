import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState } from "react";
import { AcademicYearFields } from "@/features/lcms/school-management/components/academic-year-fields";
import { emptySchoolDraft, serverLocationErrors } from "@/features/lcms/school-management/types/school-draft";
import type { SchoolDraft } from "@/features/lcms/school-management/types/school-management-types";
import { LocationFields } from "@/features/timekeeping/site/location-fields";
import { type LocationErrors, validateLocation } from "@/features/timekeeping/site/location-model";
import { schoolTypeMeta, schoolTypeOrder } from "@/features/lcms/school-management/types/school-type-config";

export function SchoolFormDialog({ onClose, onSave }: { onClose: () => void; onSave: (draft: SchoolDraft) => void | Promise<void> }) {
  const [draft, setDraft] = useState<SchoolDraft>(emptySchoolDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [serverErrors, setServerErrors] = useState<LocationErrors>({});
  const [tries, setTries] = useState(0);
  const content = useRef<HTMLDivElement>(null);
  const nameError = tries && !draft.name.trim() ? "Nhập tên trường" : undefined;
  // After a try, the first field that is wrong is brought into view.
  useEffect(() => { if (tries) content.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [tries]);
  function field<K extends keyof SchoolDraft>(key: K, value: SchoolDraft[K]) { setDraft((current) => ({ ...current, [key]: value })); }
  function patch(change: Partial<SchoolDraft>) { setServerErrors({}); setDraft((current) => ({ ...current, ...change })); }

  async function submit() {
    setTries((count) => count + 1);
    if (!draft.name.trim() || Object.keys(validateLocation(draft)).length) return;
    try {
      setSaving(true);
      setError("");
      await onSave(draft);
      onClose();
    } catch (reason) {
      setServerErrors(serverLocationErrors(reason));
      setError(reason instanceof Error ? reason.message : "Không thể lưu trường.");
    } finally {
      setSaving(false);
    }
  }

  return <Dialog fullWidth maxWidth="md" onClose={onClose} open><DialogTitle>Tạo trường mới<Typography color="text.secondary" variant="body2">Chỉ cần thông tin khởi tạo. Hồ sơ chi tiết sẽ được hoàn thiện ở các bước thiết lập sau.</Typography></DialogTitle><DialogContent ref={content} sx={{ display: "grid", gap: 2.5, pt: "12px !important" }}>
    <FormControl><Typography component="legend" sx={{ fontSize: 13, fontWeight: 600, mb: 1 }}>Loại hình trường</Typography><RadioGroup onChange={(event) => field("schoolType", event.target.value as SchoolDraft["schoolType"])} value={draft.schoolType}><Paper variant="outlined" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, overflow: "hidden" }}>{schoolTypeOrder.map((type) => { const meta = schoolTypeMeta[type]; return <FormControlLabel key={type} control={<Radio size="small" />} label={<><Typography sx={{ fontWeight: 600 }} variant="body2">{meta.label}</Typography><Typography color="text.secondary" variant="caption">{meta.description}</Typography></>} sx={{ alignItems: "flex-start", borderBottom: "1px solid", borderColor: "divider", m: 0, minHeight: 72, px: 1.5, py: 1, "&:nth-of-type(odd)": { borderRight: { sm: "1px solid" } } }} value={type} />; })}</Paper></RadioGroup></FormControl>
    <Paper variant="outlined" sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, p: 2 }}><TextField error={Boolean(nameError)} helperText={nameError} label="Tên trường / trung tâm" required sx={{ gridColumn: { sm: "1 / -1" } }} value={draft.name} onChange={(event) => field("name", event.target.value)} /><AcademicYearFields onChange={(value) => field("academicYear", value)} value={draft.academicYear} /><TextField label="Trạng thái" select sx={{ gridColumn: { sm: "1 / -1" } }} value={draft.status} onChange={(event) => field("status", event.target.value as SchoolDraft["status"])}><MenuItem value="active">Đang vận hành</MenuItem><MenuItem value="paused">Tạm dừng</MenuItem></TextField></Paper>
    <Box sx={{ display: "grid", gap: 2 }}><Typography sx={{ fontWeight: 600 }}>Vị trí</Typography><LocationFields name={draft.name} onChange={patch} serverErrors={serverErrors} showErrors={tries > 0} value={draft} /></Box>
    {error ? <Typography color="error" variant="body2">{error}</Typography> : null}
  </DialogContent><DialogActions sx={{ px: 3, py: 2 }}><Button variant="text" disabled={saving} onClick={onClose}>Hủy</Button><Button disabled={saving} onClick={() => void submit()} variant="contained">{saving ? "Đang lưu..." : "Tạo & thiết lập trường"}</Button></DialogActions></Dialog>;
}
