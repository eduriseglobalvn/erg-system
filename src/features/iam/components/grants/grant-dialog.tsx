import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { PrincipalStep, RoleStep, ScopeStep } from "@/features/iam/components/grants/grant-steps";
import { GrantSummary } from "@/features/iam/components/grants/grant-summary";
import { Meta, NoteBox } from "@/features/iam/components/shared/access-parts";
import { ExpiryField } from "@/features/iam/components/shared/expiry-field";
import { iamApi } from "@/features/iam/api/iam-api";
import { useIamCommand } from "@/features/iam/hooks/use-iam-command";
import { useAccessCatalog, useRoles } from "@/features/iam/hooks/use-iam-queries";
import { GRANT_STEPS, grantRequest, grantStepError, type GrantDraft, type GrantPrincipal } from "@/features/iam/lib/grant-draft";
import { iamErrorCode, iamErrorText } from "@/features/iam/lib/iam-errors";
import type { RoleSummary } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** "Cấp quyền" in four steps. Opened from a person or a group it starts at the role. */
export function GrantDialog({ onClose, principal }: { onClose: () => void; principal?: GrantPrincipal }) {
  const { abilities } = useAccessConsole();
  const catalog = useAccessCatalog().data;
  const roles = useRoles().data;
  const [step, setStep] = useState(principal ? 1 : 0);
  const [draft, setDraft] = useState<GrantDraft>({ confirmExternalWrite: false, expiry: undefined, principal, reason: "" });
  const [stepError, setStepError] = useState("");
  const create = useIamCommand(iamApi.createGrant, { showError: false, success: "Đã cấp quyền" });

  const role = roles?.find((item) => item.id === draft.roleId);
  const tenantLabel = catalog?.scopeTypes.find((item) => item.code === "TENANT")?.label ?? "Toàn tổ chức";
  const external = draft.principal?.external ?? false;
  const last = step === GRANT_STEPS.length - 1;
  const writeRole = iamErrorCode(create.error) === "WRITE_ROLE_FOR_EXTERNAL";
  // Any change makes the last answer of the server out of date.
  const patch = (next: Partial<GrantDraft>) => { setDraft((current) => ({ ...current, ...next })); setStepError(""); if (!("confirmExternalWrite" in next)) create.reset(); };
  const pickPrincipal = (next: GrantPrincipal) => patch({ confirmExternalWrite: false, principal: next, ...(next.external && draft.expiry === null ? { expiry: undefined } : {}) });
  const pickRole = (next: RoleSummary) => patch({
    confirmExternalWrite: false,
    roleId: next.id,
    // Tenant-wide roles have one possible scope; any other role loses a scope it cannot take.
    scope: next.scopeTypes.length === 1 && next.scopeTypes[0] === "TENANT" ? { id: null, label: tenantLabel, type: "TENANT" }
      : draft.scope && next.scopeTypes.includes(draft.scope.type) ? draft.scope : undefined,
  });
  const forward = () => {
    const problem = grantStepError(step, draft, role?.scopeTypes ?? []);
    setStepError(problem);
    if (problem) return;
    if (last) create.mutate(grantRequest(draft), { onSuccess: onClose });
    else setStep(step + 1);
  };

  return (
    <ErgDialog
      actions={
        <Box sx={{ "& .MuiButton-root": { whiteSpace: "nowrap" }, display: "flex", flex: 1, gap: 1, justifyContent: "space-between" }}>
          <ErgButton disabled={create.isPending} onClick={onClose} variant="text">Huỷ</ErgButton>
          <Box sx={{ display: "flex", gap: 1 }}>
            {step > 0 ? <ErgButton disabled={create.isPending} onClick={() => { setStep(step - 1); setStepError(""); }} variant="outlined">Quay lại</ErgButton> : null}
            <ErgButton loading={create.isPending} onClick={forward}>{last ? "Cấp quyền" : "Tiếp tục"}</ErgButton>
          </Box>
        </Box>
      }
      maxWidth="md"
      onClose={create.isPending ? undefined : onClose}
      open
      title="Cấp quyền"
    >
      <Box aria-hidden sx={{ display: "flex", gap: 1, mb: 1 }}>
        {GRANT_STEPS.map((name, index) => <Box key={name} sx={{ bgcolor: index <= step ? "primary.main" : t.color.border, borderRadius: `${t.radius.chip}px`, flex: 1, height: 4 }} />)}
      </Box>
      <Meta>Bước {step + 1} trên {GRANT_STEPS.length} · {GRANT_STEPS[step]}</Meta>
      <Box sx={{ alignItems: "start", display: "grid", gap: 3, gridTemplateColumns: { md: "minmax(0, 1fr) 290px", xs: "minmax(0, 1fr)" }, minHeight: { md: 400 }, mt: 2 }}>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          {step === 0 ? <PrincipalStep onPick={pickPrincipal} picked={draft.principal} /> : null}
          {step === 1 ? <RoleStep catalog={catalog} external={external} onPick={pickRole} picked={draft.roleId} /> : null}
          {step === 2 && role ? <ScopeStep onPick={(scope) => patch({ scope })} picked={draft.scope} role={role} tenantLabel={tenantLabel} /> : null}
          {last ? (
            <>
              {external ? <NoteBox>Người nhận là tài khoản ngoài tổ chức: bắt buộc có ngày hết hạn, và nên chỉ cấp vai trò xem.</NoteBox> : null}
              <ExpiryField onChange={(expiry) => patch({ expiry })} required={external} value={draft.expiry} />
              <ErgTextField compact label="Lý do" multiline onChange={(event) => patch({ reason: event.target.value })} placeholder="Ví dụ: thay người nghỉ thai sản" slotProps={{ htmlInput: { maxLength: 500 } }} value={draft.reason} />
            </>
          ) : null}
          {stepError ? <NoteBox tone="error">{stepError}</NoteBox> : null}
          {create.isError ? <NoteBox tone="error">{iamErrorText(create.error)}{writeRole && !abilities.everything ? " Chỉ người có toàn quyền mới xác nhận cấp được." : ""}</NoteBox> : null}
          {writeRole && abilities.everything ? (
            <FormControlLabel control={<Checkbox checked={draft.confirmExternalWrite} onChange={(event) => patch({ confirmExternalWrite: event.target.checked })} />} label="Tôi hiểu và vẫn cấp vai trò này cho người ngoài tổ chức" />
          ) : null}
        </Box>
        <GrantSummary draft={draft} role={role} />
      </Box>
    </ErgDialog>
  );
}
