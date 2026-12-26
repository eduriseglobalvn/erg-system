import { useForm, useStore } from "@tanstack/react-form";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import { useMemo } from "react";

import type { PolicyVersions, SiteConfig } from "../../api/timekeeping-types";
import { ApprovalChainsPanel } from "./approval-chains-panel";
import { parseChains, validateChains, type Chains } from "./chains-model";
import { LocationsTab } from "./locations-tab";
import { siteSignature, siteToForm, validateSite, type SiteForm } from "./settings-model";
import { SaveBar, UnsavedGuard } from "./unsaved-changes";
import { useSettingsSave } from "./use-settings-save";

type SettingsFormProps = {
  schoolId: string;
  /** Which of the school's two tabs is shown; the draft of the other one is kept. */
  view: "sites" | "chains";
  versions: PolicyVersions;
  sites: readonly SiteConfig[];
  /** Id of the site being edited, undefined for "Thêm" (a new one). Kept by the page so it survives reloads. */
  selectedId: string | undefined;
  onSelect: (id: string | undefined) => void;
};

/**
 * The per-school settings. One form holds the selected site and the approval chains; "Lưu thay đổi" / "Huỷ" act on it
 * (disabled while nothing changed). Remote rules save themselves in their own dialogs.
 */
export function SettingsForm({ onSelect, schoolId, selectedId, sites, versions, view }: SettingsFormProps) {
  const inForce = versions.next ?? versions.current;
  const baseline = useMemo(() => ({ chains: parseChains(inForce?.approvalChains), site: siteToForm(sites.find((s) => s.id === selectedId)) }), [inForce, selectedId, sites]);
  const form = useForm({ defaultValues: baseline });
  const values = useStore(form.store, (state) => state.values);
  const save = useSettingsSave((id) => onSelect(id));

  const siteDirty = siteSignature(values.site) !== siteSignature(baseline.site);
  // Chains are keyed in edit order, the server's copy in a fixed order: compare them in one order (BUG-109).
  const chainsDirty = JSON.stringify(parseChains(values.chains)) !== JSON.stringify(baseline.chains);
  const dirty = siteDirty || chainsDirty;
  const chainErrors = validateChains(values.chains);
  const chainsInvalid = Object.keys(chainErrors).length > 0;
  const invalid = chainsInvalid || (siteDirty && Object.keys(validateSite(values.site)).length > 0);

  const setChains = (chains: Chains) => form.setFieldValue("chains", chains);
  const setSite = (patch: Partial<SiteForm>) => form.setFieldValue("site", { ...values.site, ...patch });
  const pick = (id: string | undefined, list: readonly SiteConfig[] = sites) => {
    onSelect(id);
    form.setFieldValue("site", siteToForm(list.find((s) => s.id === id)));
  };

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <SaveBar
        dirty={dirty}
        invalid={invalid}
        onCancel={() => form.reset(baseline)}
        onSave={() => void save.run({ schoolId, site: siteDirty ? { id: selectedId, form: values.site } : undefined, chains: chainsDirty ? values.chains : undefined })}
        pending={save.pending}
      />
      {save.error ? <Alert severity="error">{save.error}</Alert> : null}
      {invalid && dirty ? <Alert severity="warning">Còn trường chưa hợp lệ, kiểm tra các tab cấu hình.</Alert> : null}
      {view === "sites" ? (
        <LocationsTab
          onDeleted={(id) => { const rest = sites.filter((s) => s.id !== id); pick(rest[0]?.id, rest); }}
          onSelect={(id) => pick(id)}
          onSiteChange={setSite}
          schoolId={schoolId}
          selectedId={selectedId}
          site={values.site}
          siteDirty={siteDirty}
          sites={sites}
        />
      ) : (
        <ApprovalChainsPanel chains={values.chains} errors={chainErrors} onChange={setChains} />
      )}
      <UnsavedGuard dirty={dirty} />
    </Box>
  );
}
