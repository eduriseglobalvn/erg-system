import { useState } from "react";
import { toast } from "sonner";

import { useSavePolicy, useSaveSite } from "../../api/timekeeping-config-query";
import { requestErrorText } from "../../components/requests/request-model";
import type { Chains } from "./chains-model";
import { formToSiteCommand, type SiteForm } from "./settings-model";

type SaveInput = {
  schoolId: string;
  /** Present only when the site part changed; `id` is undefined for a new site. */
  site?: { id?: string; form: SiteForm };
  chains?: Chains;
};

/** "Lưu thay đổi" of a school: site first, then its approval chains. */
export function useSettingsSave(onSiteSaved: (id: string) => void) {
  const saveSite = useSaveSite();
  const savePolicy = useSavePolicy();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const run = async ({ chains, schoolId, site }: SaveInput) => {
    setError(null);
    setPending(true);
    let siteSaved = false;
    try {
      if (site) {
        const saved = await saveSite.mutateAsync({ id: site.id, body: formToSiteCommand(site.form, schoolId) });
        siteSaved = true;
        if (saved.id) onSiteSaved(saved.id);
      }
      if (chains) await savePolicy.mutateAsync({ schoolId, body: { approvalChains: chains } });
      toast.success(site && chains ? "Đã lưu địa điểm và quy trình duyệt" : site ? "Đã lưu địa điểm" : "Đã lưu quy trình duyệt");
    } catch (failure) {
      const reason = requestErrorText(failure);
      setError(siteSaved ? `Đã lưu địa điểm, chưa lưu được quy trình duyệt: ${reason}` : reason);
    } finally {
      setPending(false);
    }
  };
  return { run, pending, error };
}
