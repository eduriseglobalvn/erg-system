import { useBlocker } from "@tanstack/react-router";
import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";

type SaveBarProps = { dirty: boolean; invalid: boolean; pending: boolean; onCancel: () => void; onSave: () => void };

/** "Huỷ" / "Lưu thay đổi" of a settings tab, both disabled while nothing changed. */
export function SaveBar({ dirty, invalid, onCancel, onSave, pending }: SaveBarProps) {
  return (
    <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
      <ErgButton disabled={!dirty || pending} onClick={onCancel} variant="outlined">Huỷ</ErgButton>
      <ErgButton disabled={!dirty || invalid} loading={pending} onClick={onSave} variant="contained">Lưu thay đổi</ErgButton>
    </Box>
  );
}

/** Asks before unsaved values are lost. `keepsSameRoute`: the draft survives a change of search params only, so that one is let through. */
export function UnsavedGuard({ dirty, keepsSameRoute = false }: { dirty: boolean; keepsSameRoute?: boolean }) {
  const blocker = useBlocker({ shouldBlockFn: (nav) => dirty && !(keepsSameRoute && nav.current.pathname === nav.next.pathname), enableBeforeUnload: () => dirty, withResolver: true });
  return (
    <ErgConfirmDialog
      confirmLabel="Rời trang"
      description="Các thay đổi chưa lưu sẽ bị bỏ."
      destructive
      onCancel={() => blocker.reset?.()}
      onConfirm={() => blocker.proceed?.()}
      open={blocker.status === "blocked"}
      title="Rời trang khi chưa lưu?"
    />
  );
}
