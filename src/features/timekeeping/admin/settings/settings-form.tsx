import { useForm, useStore } from "@tanstack/react-form";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import { useMemo } from "react";

import { ChangedElsewhereAlert } from "../../site/changed-elsewhere-alert";
import type { SiteConfig } from "../../api/timekeeping-types";
import { LocationsTab } from "./locations-tab";
import { siteSignature, siteToForm, validateSite, type SiteForm } from "./settings-model";
import { SaveBar, UnsavedGuard } from "./unsaved-changes";
import { useSettingsSave } from "./use-settings-save";

type SettingsFormProps = {
  schoolId: string;
  sites: readonly SiteConfig[];
  /** Id of the site being edited, undefined for "Thêm" (a new one). Kept by the page so it survives reloads. */
  selectedId: string | undefined;
  onSelect: (id: string | undefined) => void;
  /** Reads the sites again and returns them. */
  onReload: () => Promise<readonly SiteConfig[]>;
};

/**
 * The per-school settings. One form holds the selected site; "Lưu thay đổi" / "Huỷ" act on it
 * (disabled while nothing changed). Remote rules save themselves in their own dialogs.
 */
export function SettingsForm({ onReload, onSelect, schoolId, selectedId, sites }: SettingsFormProps) {
  const baseline = useMemo(() => ({ site: siteToForm(sites.find((s) => s.id === selectedId)) }), [selectedId, sites]);
  const form = useForm({ defaultValues: baseline });
  const values = useStore(form.store, (state) => state.values);
  const save = useSettingsSave((id) => onSelect(id));

  const dirty = siteSignature(values.site) !== siteSignature(baseline.site);
  const invalid = dirty && Object.keys(validateSite(values.site)).length > 0;

  // An edit starts from what the server has now, with its revision.
  const setSite = (patch: Partial<SiteForm>) => form.setFieldValue("site", { ...(dirty ? values.site : baseline.site), ...patch });
  const pick = (id: string | undefined, list: readonly SiteConfig[] = sites) => {
    save.reset();
    onSelect(id);
    form.setFieldValue("site", siteToForm(list.find((s) => s.id === id)));
  };

  const reload = async () => {
    const list = await onReload();
    pick(list.find((s) => s.id === selectedId)?.id ?? list[0]?.id, list);
  };

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <SaveBar
        dirty={dirty}
        invalid={invalid}
        onCancel={() => form.reset(baseline)}
        onSave={() => save.run({ schoolId, id: selectedId, form: values.site })}
        pending={save.pending}
      />
      {save.stale ? <ChangedElsewhereAlert onReload={() => void reload()} /> : null}
      {save.error ? <Alert severity="error">{save.error}</Alert> : null}
      {invalid ? <Alert severity="warning">Còn trường chưa hợp lệ, kiểm tra lại địa điểm.</Alert> : null}
      <LocationsTab
        onDeleted={(id) => { const rest = sites.filter((s) => s.id !== id); pick(rest[0]?.id, rest); }}
        onSelect={(id) => pick(id)}
        onSiteChange={setSite}
        schoolId={schoolId}
        selectedId={selectedId}
        site={values.site}
        siteDirty={dirty}
        sites={sites}
      />
      <UnsavedGuard dirty={dirty} />
    </Box>
  );
}
