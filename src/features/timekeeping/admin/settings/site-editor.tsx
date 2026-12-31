import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { LocationFields } from "../../site/location-fields";
import { validateSite, type SiteForm } from "./settings-model";

type SiteEditorProps = {
  value: SiteForm;
  onChange: (patch: Partial<SiteForm>) => void;
  /** Errors are hidden until the admin has changed something, so a fresh "Thêm" form is not red. */
  showErrors: boolean;
  onDelete?: () => void;
};

/** Name and place of one punch site. Saving is the page header's "Lưu thay đổi". */
export function SiteEditor({ onChange, onDelete, showErrors, value }: SiteEditorProps) {
  const nameError = showErrors ? validateSite(value).name : undefined;

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <ErgTextField error={Boolean(nameError)} helperText={nameError} label="Tên địa điểm" onChange={(event) => onChange({ name: event.target.value })} required value={value.name} />
      <LocationFields name={value.name} onChange={onChange} showErrors={showErrors} value={value} />
      {onDelete ? (
        <Box>
          <ErgButton color="error" onClick={onDelete} variant="outlined">Xoá địa điểm</ErgButton>
        </Box>
      ) : null}
    </Box>
  );
}
