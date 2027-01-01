import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import ListItemText from "@mui/material/ListItemText";
import MenuItem from "@mui/material/MenuItem";
import type { ReactNode } from "react";

import { ErgTextField } from "@/components/erg-mui/erg-form";
import { scopeTypesText } from "@/features/iam/lib/access-text";
import type { AccessCatalog, ScopeType } from "@/features/iam/types/iam-types";

export type RoleForm = { description: string; label: string; scopeTypes: ScopeType[] };

export function validateRoleForm(form: RoleForm) {
  return {
    ...(form.label.trim() ? {} : { label: "Nhập tên vai trò" }),
    ...(form.scopeTypes.length ? {} : { scopeTypes: "Chọn ít nhất một loại phạm vi" }),
  } as { label?: string; scopeTypes?: string };
}

/** Name, "bắt đầu từ" (slot, only when creating), scopes and description of a custom role. */
export function RoleFormFields({ basePicker, catalog, errors, onChange, value }: {
  basePicker?: ReactNode;
  catalog: AccessCatalog;
  errors: ReturnType<typeof validateRoleForm>;
  onChange: (patch: Partial<RoleForm>) => void;
  value: RoleForm;
}) {
  return (
    <Box sx={{ display: "grid", gap: 2, mb: 2.5 }}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { md: basePicker ? "repeat(3, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))", xs: "minmax(0, 1fr)" } }}>
        <ErgTextField compact error={Boolean(errors.label)} helperText={errors.label} label="Tên vai trò" onChange={(event) => onChange({ label: event.target.value })} required slotProps={{ htmlInput: { maxLength: 120 } }} value={value.label} />
        {basePicker}
        <ErgTextField
          compact
          error={Boolean(errors.scopeTypes)}
          helperText={errors.scopeTypes}
          label="Cấp được ở"
          onChange={(event) => onChange({ scopeTypes: catalog.scopeTypes.map((item) => item.code).filter((code) => (event.target.value as unknown as ScopeType[]).includes(code)) })}
          required
          select
          slotProps={{ select: { multiple: true, renderValue: (selected) => scopeTypesText(selected as ScopeType[], catalog) } }}
          value={value.scopeTypes}
        >
          {catalog.scopeTypes.map((item) => (
            <MenuItem dense key={item.code} value={item.code}><Checkbox checked={value.scopeTypes.includes(item.code)} size="small" /><ListItemText primary={item.label} /></MenuItem>
          ))}
        </ErgTextField>
      </Box>
      <ErgTextField compact label="Mô tả" multiline onChange={(event) => onChange({ description: event.target.value })} slotProps={{ htmlInput: { maxLength: 500 } }} value={value.description} />
    </Box>
  );
}
