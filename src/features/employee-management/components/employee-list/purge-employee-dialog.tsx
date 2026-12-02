import Typography from "@mui/material/Typography";
import { useState } from "react";
import { toast } from "sonner";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { useEmployeeCommands } from "@/features/employee-management/hooks/use-employee-management";

export type PurgeTarget = { id: string; fullName?: string | null; email?: string | null };

/** Typing the person's e-mail or full name must match before the permanent delete unlocks. */
export function purgeConfirmationMatches(target: PurgeTarget, typed: string) {
  const value = typed.trim().toLowerCase();
  if (!value) return false;
  return [target.email, target.fullName].some((expected) => expected?.trim().toLowerCase() === value);
}

export function PurgeEmployeeDialog({
  onClose,
  onDeleted,
  target,
  tenantId,
}: {
  onClose: () => void;
  onDeleted?: () => void;
  target?: PurgeTarget;
  tenantId: string;
}) {
  const purge = useEmployeeCommands(tenantId).purge;
  const [typed, setTyped] = useState("");
  const name = target?.fullName?.trim() || target?.email || "nhân sự này";

  const close = () => {
    setTyped("");
    onClose();
  };

  const confirm = async () => {
    if (!target) return;
    try {
      await purge.mutateAsync({ userId: target.id });
    } catch {
      return; // global handler already toasted; keep the dialog open
    }
    toast.success(`Đã xoá vĩnh viễn tài khoản ${name}`);
    setTyped("");
    onDeleted?.();
    onClose();
  };

  return (
    <ErgConfirmDialog
      confirmDisabled={!target || !purgeConfirmationMatches(target, typed)}
      confirmLabel="Xoá vĩnh viễn"
      description={`Xoá vĩnh viễn tài khoản ${name}. Thao tác này không thể hoàn tác.`}
      destructive
      impact="Giữ lại: lịch sử điểm danh, bài đã giao, nhật ký. Xoá: đăng nhập, thông tin cá nhân, vai trò, phân công lớp."
      loading={purge.isPending}
      onCancel={close}
      onConfirm={() => void confirm()}
      open={Boolean(target)}
      title="Xoá vĩnh viễn tài khoản"
    >
      <Typography sx={{ color: "text.secondary", mb: 1, mt: 2 }} variant="body2">
        Nhập e-mail hoặc họ tên của {name} để xác nhận.
      </Typography>
      <ErgTextField
        autoComplete="off"
        compact
        onChange={(event) => setTyped(event.target.value)}
        placeholder={target?.email ?? ""}
        slotProps={{ htmlInput: { "aria-label": "Nhập e-mail hoặc họ tên để xác nhận" } }}
        value={typed}
      />
    </ErgConfirmDialog>
  );
}
