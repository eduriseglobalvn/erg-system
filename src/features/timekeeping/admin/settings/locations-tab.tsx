import { useContext, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { AdminShellContext } from "@/features/lcms/admin-shell-context";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { useDeleteSite } from "../../api/timekeeping-config-query";
import type { SiteConfig } from "../../api/timekeeping-types";
import { DeleteConfirm } from "./delete-confirm";
import { RemoteWorkPanel } from "./remote-work-panel";
import type { SiteForm } from "./settings-model";
import { SiteEditor } from "./site-editor";

/** The server marks the site the school form edits. */
const isMain = (site: SiteConfig | undefined) => Boolean((site as { main?: boolean } | undefined)?.main);

type LocationsTabProps = {
  schoolId: string;
  sites: readonly SiteConfig[];
  /** Id of the site being edited; undefined while a new site is being filled in. */
  selectedId: string | undefined;
  site: SiteForm;
  siteDirty: boolean;
  onSelect: (id: string | undefined) => void;
  onSiteChange: (patch: Partial<SiteForm>) => void;
  onDeleted: (id: string) => void;
};

/** "Địa điểm & làm từ xa": site list + editor and remote-work rules. */
export function LocationsTab(props: LocationsTabProps) {
  const { onDeleted, onSelect, onSiteChange, schoolId, selectedId, site, siteDirty, sites } = props;
  const remove = useDeleteSite();
  const [deleting, setDeleting] = useState<SiteConfig | null>(null);
  const current = sites.find((s) => s.id === selectedId);
  // Outside the admin shell (tests) there is nobody to link for.
  const shell = useContext(AdminShellContext);
  const schoolLink = isMain(current) && shell?.canAccess(adminPath("/schools/detail")) ? `${adminPath("/schools/detail")}?schoolId=${encodeURIComponent(schoolId)}&step=0` : null;
  // One site is edited at a time; switching is held back until the edit is saved or cancelled.
  const locked = siteDirty;
  const removeAndSelect = {
    ...remove,
    mutate: (id: string, options: { onSuccess: () => void }) => remove.mutate(id, { onSuccess: () => { options.onSuccess(); onDeleted(id); } }),
  };

  return (
    <Box sx={{ display: "grid", gap: 4 }}>
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "260px 1fr" } }}>
        <Box sx={{ alignContent: "start", display: "grid", gap: 1 }}>
          {sites.map((item) => (
            <ButtonBase
              aria-current={item.id === selectedId ? "true" : undefined}
              disabled={locked && item.id !== selectedId}
              key={item.id}
              onClick={() => onSelect(item.id)}
              sx={{ alignItems: "flex-start", bgcolor: item.id === selectedId ? "action.selected" : "transparent", border: 1, borderColor: "divider", borderRadius: 2, display: "grid", p: 1.5, textAlign: "left", "&.Mui-disabled": { opacity: 0.5 } }}
            >
              <Typography variant="subtitle2">{item.name}</Typography>
              {isMain(item) ? <Typography color="primary" variant="caption">Địa điểm chính</Typography> : null}
              <Typography color="text.secondary" variant="caption">{[item.address, `bán kính ${item.radiusM} m`].filter(Boolean).join(" · ")}</Typography>
            </ButtonBase>
          ))}
          <ErgButton disabled={locked || (!selectedId && sites.length === 0)} onClick={() => onSelect(undefined)} startIcon={<AddIcon />} variant="outlined">Thêm</ErgButton>
          {locked ? <Typography color="text.secondary" variant="caption">Lưu hoặc huỷ thay đổi địa điểm trước khi chọn địa điểm khác.</Typography> : null}
        </Box>
        <Box sx={{ alignContent: "start", display: "grid", gap: 1.5 }}>
          {schoolLink ? <Link href={schoolLink} variant="body2">Mở trang trường</Link> : null}
          <SiteEditor onChange={onSiteChange} onDelete={current ? () => setDeleting(current) : undefined} showErrors={siteDirty} value={site} />
        </Box>
      </Box>
      <RemoteWorkPanel schoolId={schoolId} />
      {deleting?.id ? (
        <DeleteConfirm
          description={`Địa điểm đã có dữ liệu chấm công chỉ ngừng áp dụng, lịch sử vẫn giữ nguyên.${isMain(deleting) ? (sites.length > 1 ? " Địa điểm khác sẽ thành địa điểm chính." : " Trường sẽ hiện «Chưa có vị trí».") : ""}`}
          id={deleting.id}
          mutation={removeAndSelect}
          onClose={() => { remove.reset(); setDeleting(null); }}
          title={`Xoá địa điểm ${deleting.name}?`}
        />
      ) : null}
    </Box>
  );
}
