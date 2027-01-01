import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { AccessChip, Meta, NoteBox } from "@/features/iam/components/shared/access-parts";
import { ExpiryField } from "@/features/iam/components/shared/expiry-field";
import { iamApi } from "@/features/iam/api/iam-api";
import { useIamCommand } from "@/features/iam/hooks/use-iam-command";
import { grantOriginText } from "@/features/iam/lib/access-text";
import { expiryError, expiryInstant, type GrantExpiry } from "@/features/iam/lib/grant-draft";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import type { Grant } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** One grant. A grant that comes through a group is changed on the group, so it has no buttons here. */
export function GrantCard({ external = false, grant, origin = grantOriginText(grant), owner }: { external?: boolean; grant: Grant; origin?: string; owner: string }) {
  const { abilities } = useAccessConsole();
  const [dialog, setDialog] = useState<"extend" | "revoke">();
  const close = () => setDialog(undefined);
  return (
    <Box data-testid="grant-card" sx={{ border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, px: 1.75, py: 1.5 }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
        <Typography variant="subtitle2">{grant.roleLabel}</Typography>
        <AccessChip tone={grant.source === "GROUP" ? "neutral" : "info"}>{grant.scopeLabel}</AccessChip>
      </Box>
      <Meta>{origin}</Meta>
      {grant.reason ? <Meta>Lý do: {grant.reason}</Meta> : null}
      {abilities.assign && grant.source === "DIRECT" ? (
        <Box sx={{ display: "flex", gap: 0.5, ml: -1, mt: 0.5 }}>
          <ErgButton onClick={() => setDialog("extend")} size="small" variant="text">Đổi thời hạn</ErgButton>
          <ErgButton color="error" onClick={() => setDialog("revoke")} size="small" variant="text">Thu hồi</ErgButton>
        </Box>
      ) : null}
      {dialog === "revoke" ? <RevokeDialog grant={grant} onClose={close} owner={owner} /> : null}
      {dialog === "extend" ? <ExtendDialog external={external} grant={grant} onClose={close} /> : null}
    </Box>
  );
}

function RevokeDialog({ grant, onClose, owner }: { grant: Grant; onClose: () => void; owner: string }) {
  const [reason, setReason] = useState("");
  const revoke = useIamCommand(() => iamApi.revokeGrant(grant.id, reason), { showError: false, success: "Đã thu hồi" });
  return (
    <ErgConfirmDialog
      confirmLabel="Thu hồi"
      description={`${owner} mất vai trò «${grant.roleLabel}» tại ${grant.scopeLabel} ngay lập tức. Quyền từ các lượt cấp khác vẫn giữ.`}
      destructive
      loading={revoke.isPending}
      onCancel={onClose}
      onConfirm={() => revoke.mutate(undefined, { onSuccess: onClose })}
      open
      title="Thu hồi quyền?"
    >
      <Box sx={{ display: "grid", gap: 1.5, mt: 2 }}>
        <ErgTextField compact label="Lý do" onChange={(event) => setReason(event.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} value={reason} />
        {revoke.isError ? <NoteBox tone="error">{iamErrorText(revoke.error)}</NoteBox> : null}
      </Box>
    </ErgConfirmDialog>
  );
}

function ExtendDialog({ external, grant, onClose }: { external: boolean; grant: Grant; onClose: () => void }) {
  const [expiry, setExpiry] = useState<GrantExpiry>(grant.expiresAt ? undefined : null);
  const extend = useIamCommand((expiresAt: string | null) => iamApi.extendGrant(grant.id, expiresAt), { showError: false, success: "Đã đổi thời hạn" });
  const problem = expiryError(expiry, external);
  return (
    <ErgConfirmDialog
      confirmDisabled={Boolean(problem)}
      confirmLabel="Lưu thời hạn"
      description={`«${grant.roleLabel}» tại ${grant.scopeLabel}: ${grantOriginText(grant).split(" · ").at(-1)}.`}
      loading={extend.isPending}
      onCancel={onClose}
      onConfirm={() => extend.mutate(expiry ? expiryInstant(expiry) : null, { onSuccess: onClose })}
      open
      title="Đổi thời hạn"
    >
      <Box sx={{ display: "grid", gap: 1.5, mt: 2 }}>
        <ExpiryField onChange={setExpiry} required={external} value={expiry} />
        {expiry && problem ? <NoteBox tone="error">{problem}</NoteBox> : null}
        {extend.isError ? <NoteBox tone="error">{iamErrorText(extend.error)}</NoteBox> : null}
      </Box>
    </ErgConfirmDialog>
  );
}
