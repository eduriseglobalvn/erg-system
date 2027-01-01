import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { AccessPanel, Meta, NoteBox } from "@/features/iam/components/shared/access-parts";
import { useRolePreview } from "@/features/iam/hooks/use-iam-queries";
import { formatCount } from "@/features/iam/lib/access-text";
import type { ActionLabel, ActionRef } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

export function DiffList({ added, removed }: { added: ActionLabel[]; removed: ActionLabel[] }) {
  const line = (item: ActionLabel, sign: "+" | "−", color: string) => <Box key={item.ref} sx={{ color, ...t.type.label }}>{sign} {item.label}</Box>;
  return (
    <Box sx={{ bgcolor: t.color.surfaceMuted, border: `1px solid ${t.color.divider}`, borderRadius: `${t.radius.control}px`, maxHeight: 260, overflowY: "auto", px: 1.5, py: 1 }}>
      {added.map((item) => line(item, "+", "success.dark"))}
      {removed.map((item) => line(item, "−", t.color.brandRedHover))}
    </Box>
  );
}

const ScreenNames = ({ label, names }: { label: string; names: string[] }) => (names.length ? <Meta>{label}: {names.join(", ")}</Meta> : null);

/** "Thay đổi chưa lưu": what `/roles/{id}/preview` says saving would do. The server's answer, never a guess of the browser. */
export function RoleChangePanel({ actions, dirty, note, onReset, roleId, roleLabel }: { actions: ActionRef[]; dirty: boolean; note?: ReactNode; onReset: () => void; roleId: string; roleLabel: string }) {
  // Joined, because the debounce compares by identity and `actions` is a new array on every render.
  const key = actions.join(" ");
  const settledKey = useDebouncedValue(key, 300);
  const settled = settledKey ? settledKey.split(" ") : [];
  const preview = useRolePreview(roleId, settled, dirty);
  const waiting = settledKey !== key || preview.isPending || preview.isPlaceholderData;

  return (
    <AccessPanel note={dirty ? `So với bản đang lưu của vai trò ${roleLabel}` : "Bật hoặc tắt một việc để xem trước ảnh hưởng."} title="Thay đổi chưa lưu">
      <Box aria-live="polite" sx={{ display: "grid", gap: 1.25 }}>
        {!dirty ? null : preview.isError ? (
          <NoteBox tone="error">Chưa xem trước được ảnh hưởng. Bạn vẫn lưu được. <ErgButton onClick={() => void preview.refetch()} size="small" variant="text">Thử lại</ErgButton></NoteBox>
        ) : waiting || !preview.data ? (
          <ErgSkeleton height={72} />
        ) : (
          <>
            <DiffList added={preview.data.added} removed={preview.data.removed} />
            <ScreenNames label="Mở thêm màn hình" names={preview.data.screensGained} />
            <ScreenNames label="Không mở được nữa" names={preview.data.screensLost} />
            <NoteBox>{formatCount(preview.data.affectedUsers)} người đang giữ vai trò này sẽ nhận thay đổi ngay khi lưu. Thay đổi được ghi nhật ký.</NoteBox>
          </>
        )}
        {note}
        {dirty ? <Box><ErgButton onClick={onReset} size="small" variant="outlined">Bỏ thay đổi</ErgButton></Box> : null}
      </Box>
    </AccessPanel>
  );
}
