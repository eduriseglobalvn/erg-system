import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { useSites } from "../../api/timekeeping-config-query";
import { useTimekeepingSchools } from "../../api/timekeeping-admin-query";
import { SchoolFilter } from "../school-filter";
import { useAdminSearch } from "../use-admin-search";
import { SettingsForm } from "./settings-form";

const NEW_SITE = "new";

/** Loads one school's sites. Remounted per school so the edited site and unsaved values never leak across schools. */
function SchoolSettings({ schoolId }: { schoolId: string }) {
  const sites = useSites(schoolId);
  const [picked, setPicked] = useState<string | null>(null);

  if (sites.isError) {
    const retry = <ErgButton onClick={() => { void sites.refetch(); }} variant="outlined">Tải lại</ErgButton>;
    return <ErgErrorState action={retry} description="Không tải được cấu hình chấm công của cơ sở này." title="Có lỗi xảy ra" />;
  }
  if (!sites.data) return <ErgSkeleton height={320} />;

  const items = sites.data.filter((site) => site.active !== false);
  const selectedId = picked === NEW_SITE ? undefined : (items.find((site) => site.id === picked) ?? items[0])?.id;
  return (
    <SettingsForm
      onReload={async () => ((await sites.refetch()).data ?? []).filter((site) => site.active !== false)}
      onSelect={(id) => setPicked(id ?? NEW_SITE)}
      schoolId={schoolId}
      selectedId={selectedId}
      sites={items}
    />
  );
}

/** The school picker and whatever the picked school (`?schoolId=`) has of its own. */
export function PerSchool() {
  const { search, update } = useAdminSearch("/employees/timekeeping-settings");
  const schools = useTimekeepingSchools();
  const schoolId = search.schoolId ?? schools.data?.[0]?.id ?? "";

  let body: ReactNode;
  if (schools.isError) {
    body = <ErgErrorState action={<ErgButton onClick={() => void schools.refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được danh sách cơ sở." title="Có lỗi xảy ra" />;
  } else if (schools.isPending) body = <ErgSkeleton height={320} />;
  else if (!schoolId) body = <ErgEmptyState description="Tạo cơ sở trước khi cấu hình chấm công." title="Chưa có cơ sở" />;
  else body = <SchoolSettings key={schoolId} schoolId={schoolId} />;

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      {schoolId ? (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          <SchoolFilter onChange={(next) => update({ schoolId: next })} schools={schools.data ?? []} value={schoolId} />
        </Box>
      ) : null}
      {body}
    </Box>
  );
}
