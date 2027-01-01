import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPanel } from "@/features/lcms/school-management/components/school-ui";
import { schoolTypeMeta, schoolTypeOrder } from "@/features/lcms/school-management/types/school-type-config";
import { draftSignature, isDraftIncomplete, toSchoolDraft as toDraft } from "@/features/lcms/school-management/types/school-draft";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import type { PartnerSchool, SchoolDraft } from "@/features/lcms/school-management/types/school-management-types";
import { useSchoolFormErrors } from "@/features/lcms/school-management/hooks/use-school-form-errors";
import { LocationFields } from "@/features/timekeeping/site/location-fields";
import { ChangedElsewhereAlert } from "@/features/timekeeping/site/changed-elsewhere-alert";

/** Called before the flow leaves this step; it runs `go` itself once the changes are saved or undone. */
export type SchoolStepLeaveGuard = (go: () => void) => void;

const LOAD_FAILED = "Chưa tải được thông tin trường.";

export function SchoolInformationStep({ onLeaveGuard }: { onLeaveGuard?: (guard: SchoolStepLeaveGuard | null) => void }) {
  const { error, refetch, saveSchool, selectedSchool } = useSchoolManagementContext();
  if (!selectedSchool) return null;
  // The list row has no address or location: a form filled from it would lose what is typed when the detail lands.
  if (selectedSchool.location === undefined) {
    return error
      ? <Alert action={<Button onClick={refetch} variant="text">Thử lại</Button>} severity="error">{LOAD_FAILED}</Alert>
      : <Box aria-label="Đang tải thông tin trường" role="status"><Skeleton height={320} variant="rounded" /></Box>;
  }
  // Moving the point elsewhere leaves the school's version as it was.
  const read = selectedSchool.location?.revision ?? "";
  return <SchoolInformationForm key={`${selectedSchool.id}-${selectedSchool.version ?? 0}-${read}`} loadFailed={Boolean(error)} onLeaveGuard={onLeaveGuard} reload={refetch} saveSchool={saveSchool} school={selectedSchool} />;
}

function SchoolInformationForm({ loadFailed, onLeaveGuard, reload, saveSchool, school }: { loadFailed: boolean; onLeaveGuard?: (guard: SchoolStepLeaveGuard | null) => void; reload: () => void; saveSchool: (draft: SchoolDraft, schoolId?: string, options?: { conflictShownHere?: boolean }) => Promise<string>; school: PartnerSchool }) {
  const { canUpdate } = useSchoolActions();
  const [draft, setDraft] = useState<SchoolDraft>(() => toDraft(school));
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const [saving, setSaving] = useState(false);
  const hasOperationalData = school.classes.length > 0 || (school.studentCount ?? 0) > 0;
  const nameMissing = draft.name.trim() === "";
  const incomplete = isDraftIncomplete(draft);
  const { attempt, edited, fields, nameError, refused, serverErrors, stale, tried } = useSchoolFormErrors();
  const typeChanged = draft.schoolType !== school.schoolType;
  const dirty = draftSignature(draft) !== draftSignature(toDraft(school));

  useEffect(() => {
    if (!onLeaveGuard) return;
    onLeaveGuard(dirty ? (go) => setPendingLeave(() => go) : null);
    return () => onLeaveGuard(null);
  }, [dirty, onLeaveGuard]);

  function patch(change: Partial<SchoolDraft>) {
    edited("name" in change);
    setDraft((current) => ({ ...current, ...change }));
  }

  const field = <K extends keyof SchoolDraft>(key: K, value: SchoolDraft[K]) => patch({ [key]: value });

  async function confirmSave() {
    if (incomplete || !pendingLeave) return;
    attempt();
    setSaving(true);
    try {
      await saveSchool(draft, school.id, { conflictShownHere: true });
      pendingLeave();
    } catch (reason) {
      refused(reason);
    } finally {
      setSaving(false);
      setPendingLeave(null);
    }
  }

  function discard() {
    setDraft(toDraft(school));
    pendingLeave?.();
    setPendingLeave(null);
  }

  /** Saves from the header button; the form then remounts on the school's new version. */
  async function saveNow() {
    attempt();
    if (incomplete) return;
    setSaving(true);
    try {
      await saveSchool(draft, school.id, { conflictShownHere: true });
    } catch (reason) {
      refused(reason);
    } finally {
      setSaving(false);
    }
  }

  return <>
    <SchoolPanel
      // The save buttons appear with the first change, so an untouched form shows nothing to press.
      action={dirty ? <Box sx={{ display: "flex", gap: 1 }}>
        <Button disabled={saving} onClick={() => setDraft(toDraft(school))} variant="text">Hoàn tác</Button>
        <ErgButton loading={saving} onClick={() => void saveNow()} variant="outlined">Lưu thay đổi</ErgButton>
      </Box> : undefined}
      title="Thông tin trường"
    >
      <Box ref={fields} sx={{ display: "contents" }}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" } }}>
        <TextField disabled={!canUpdate} error={nameMissing || Boolean(nameError)} helperText={nameMissing ? "Nhập tên trường" : nameError} label="Tên trường / trung tâm" required value={draft.name} onChange={(event) => field("name", event.target.value)} />
        <TextField disabled={!canUpdate} label="Loại hình" helperText={typeChanged ? "Lưu xong, dải khối đổi theo loại hình mới" : undefined} select value={draft.schoolType} onChange={(event) => field("schoolType", event.target.value as SchoolDraft["schoolType"])}>{schoolTypeOrder.map((type) => <MenuItem key={type} value={type}>{schoolTypeMeta[type].label}</MenuItem>)}</TextField>
        <TextField disabled={!canUpdate} label="Trạng thái" select value={draft.status} onChange={(event) => field("status", event.target.value as SchoolDraft["status"])}>{draft.status === "onboarding" ? <MenuItem disabled value="onboarding">Đang triển khai</MenuItem> : null}<MenuItem value="active">Đang vận hành</MenuItem><MenuItem value="paused">Tạm dừng</MenuItem><MenuItem disabled value="archived">Đã lưu trữ</MenuItem></TextField>
        <TextField disabled={!canUpdate} label="Quận / Huyện" value={draft.district} onChange={(event) => field("district", event.target.value)} />
        <TextField disabled={!canUpdate} label="Hiệu trưởng / đầu mối" value={draft.principal} onChange={(event) => field("principal", event.target.value)} />
        <TextField disabled={!canUpdate} label="Điện thoại" value={draft.contactPhone} onChange={(event) => field("contactPhone", event.target.value)} />
        <TextField disabled={!canUpdate} label="Email liên hệ" type="email" value={draft.contactEmail} onChange={(event) => field("contactEmail", event.target.value)} />
      </Box>
      {stale ? <ChangedElsewhereAlert onReload={reload} /> : null}
      {stale && loadFailed ? <Alert severity="error">{LOAD_FAILED}</Alert> : null}
      <Box sx={{ display: "grid", gap: 2, maxWidth: 720 }}>
        <Typography variant="subtitle2">Vị trí</Typography>
        {school.location || !canUpdate ? null : <Alert severity="info">Trường này chưa có vị trí. Nhập địa chỉ, vĩ độ và kinh độ thì mới lưu được thay đổi.</Alert>}
        <LocationFields disabled={!canUpdate} name={draft.name} onChange={patch} serverErrors={serverErrors} showErrors={tried} value={draft} />
      </Box>
      </Box>
      <Typography color="text.secondary" variant="caption">Mã trường: {school.id}</Typography>
    </SchoolPanel>
    <Dialog maxWidth="sm" onClose={() => { if (!saving) setPendingLeave(null); }} open={pendingLeave !== null}>
      <DialogTitle sx={{ alignItems: "center", display: "flex", gap: 1 }}>{typeChanged && hasOperationalData ? <WarningAmberRoundedIcon color="warning" /> : null}Lưu thay đổi thông tin trường?</DialogTitle>
      <DialogContent sx={{ display: "grid", gap: 1.5 }}>
        <Typography color="text.secondary" variant="body2">Bạn đã sửa thông tin ở bước này. Xác nhận để lưu, hoặc hủy bỏ để trả lại thông tin cũ.</Typography>
        {typeChanged && hasOperationalData ? <Alert severity="warning">Đổi loại hình sẽ tạo lại dải khối chuẩn. Lớp và người học vẫn được giữ, nhưng các liên kết khối không còn phù hợp sẽ chuyển về trạng thái chưa gán để bạn rà soát.</Alert> : null}
        {nameMissing ? <Alert severity="error">Tên trường không được trống. Hủy bỏ hoặc đóng hộp này để nhập tên.</Alert> : null}
        {!nameMissing && incomplete ? <Alert severity="error">Vị trí còn thiếu hoặc chưa đúng. Đóng hộp này để nhập, hoặc hủy bỏ thay đổi.</Alert> : null}
      </DialogContent>
      <DialogActions><Button disabled={saving} onClick={discard} variant="text">Hủy bỏ</Button><Button disabled={incomplete || saving} onClick={() => void confirmSave()} variant="contained">Xác nhận lưu</Button></DialogActions>
    </Dialog>
  </>;
}
