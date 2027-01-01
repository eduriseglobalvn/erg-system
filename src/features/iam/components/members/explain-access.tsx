import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import { useState } from "react";

import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { Meta, NoteBox } from "@/features/iam/components/shared/access-parts";
import { ScopeSearchField } from "@/features/iam/components/shared/scope-search-field";
import { useAccessCatalog, useExplain } from "@/features/iam/hooks/use-iam-queries";
import { uniqueText } from "@/features/iam/lib/access-text";
import { actionRef, indexCatalog } from "@/features/iam/lib/role-draft";
import type { ScopeOption } from "@/features/iam/types/iam-types";

/** "Kiểm tra quyền hiệu lực": may this person do X at Y, and thanks to which grant. */
export function ExplainAccess({ userId }: { userId: string }) {
  const catalog = useAccessCatalog().data;
  const index = indexCatalog(catalog);
  const [action, setAction] = useState<string | null>(null);
  const [scope, setScope] = useState<ScopeOption | null>(null);
  const answer = useExplain(action ? { action, userId, ...(scope ? { scopeId: scope.id, scopeType: scope.type } : {}) } : undefined);
  const options = (catalog?.products ?? []).flatMap((product) => product.resources.flatMap((resource) => resource.actions.map((item) => ({ group: product.label, ref: actionRef(resource.code, item.code) }))));

  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <Autocomplete
        getOptionKey={(option) => option.ref}
        getOptionLabel={(option) => index.labelOf(option.ref)}
        groupBy={(option) => option.group}
        isOptionEqualToValue={(option, value) => option.ref === value.ref}
        noOptionsText="Không có việc nào khớp"
        onChange={(_, next) => setAction(next?.ref ?? null)}
        options={options}
        renderInput={(params) => <ErgTextField {...params} compact label="Việc" placeholder="Chọn một việc" slotProps={{ ...params.slotProps, inputLabel: { ...params.slotProps?.inputLabel, shrink: true } }} />}
        size="small"
        value={options.find((option) => option.ref === action) ?? null}
      />
      <ScopeSearchField label="Tại" onChange={setScope} placeholder="Bất kỳ đâu" types={["CENTER", "SCHOOL", "CLASS"]} value={scope} />
      <Box aria-live="polite">
        {!action ? <Meta>Chọn một việc để biết người này có được làm không và nhờ đâu.</Meta>
          : answer.isError ? <NoteBox tone="error">Chưa kiểm tra được. Thử lại sau.</NoteBox>
            : !answer.data ? <ErgSkeleton height={56} />
              : answer.data.allowed ? (
                <NoteBox tone="success">
                  <strong>Được phép</strong>
                  {answer.data.reasons.map((reason) => (
                    <div key={reason.grantId}>Nhờ lượt cấp «{reason.roleLabel}» tại {reason.scopeLabel}{reason.source === "GROUP" && reason.viaGroupName ? `, qua nhóm ${reason.viaGroupName}` : ""}.</div>
                  ))}
                </NoteBox>
              ) : (
                <NoteBox tone="error">
                  <strong>Không được phép</strong>
                  <div>{answer.data.missing.length ? `Thiếu: ${uniqueText(answer.data.missing.map(index.permissionLabel)).join(", ")}.` : "Không có lượt cấp nào cho việc này ở nơi đã chọn."}</div>
                </NoteBox>
              )}
      </Box>
    </Box>
  );
}
