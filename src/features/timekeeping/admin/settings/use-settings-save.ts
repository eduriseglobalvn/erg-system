import { toast } from "sonner";

import { useSaveSite } from "../../api/timekeeping-config-query";
import { requestErrorText } from "../../components/requests/request-model";
import { formToSiteCommand, type SiteForm } from "./settings-model";

/** `id` is undefined for a new site. */
type SaveInput = { schoolId: string; id?: string; form: SiteForm };

/** "Lưu thay đổi" of a school's site. */
export function useSettingsSave(onSiteSaved: (id: string) => void) {
  const saveSite = useSaveSite();
  const run = ({ form, id, schoolId }: SaveInput) =>
    saveSite.mutate({ id, body: formToSiteCommand(form, schoolId) }, {
      onSuccess: (saved) => {
        if (saved.id) onSiteSaved(saved.id);
        toast.success("Đã lưu địa điểm");
      },
    });
  return { run, pending: saveSite.isPending, error: saveSite.error ? requestErrorText(saveSite.error) : null };
}
