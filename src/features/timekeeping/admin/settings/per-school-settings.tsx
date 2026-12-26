import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { usePolicy, useSites } from "../../api/timekeeping-config-query";
import { useTimekeepingSchools } from "../../api/timekeeping-admin-query";
import { SchoolFilter } from "../school-filter";
import { useAdminSearch } from "../use-admin-search";
import { SettingsForm } from "./settings-form";

const NEW_SITE = "new";

export type SchoolView = "sites" | "chains";

/** Loads one school's sites and approval chains. Remounted per school so the edited site and unsaved values never leak across schools. */
function SchoolSettings({ schoolId, view }: { schoolId: string; view: SchoolView }) {
  const policy = usePolicy(schoolId);
  const sites = useSites(schoolId);
  const [picked, setPicked] = useState<string | null>(null);

  if (policy.isError || sites.isError) {
    const retry = <ErgButton onClick={() => { void policy.refetch(); void sites.refetch(); }} variant="outlined">Tải lại</ErgButton>;
    return <ErgErrorState action={retry} description="Không tải được cấu hình chấm công của cơ sở này." title="Có lỗi xảy ra" />;
  }
  if (!policy.data || !sites.data) return <ErgSkeleton height={320} />;

  const items = sites.data.filter((site) => site.active !== false);
  const selectedId = picked === NEW_SITE ? undefined : (items.find((site) => site.id === picked) ?? items[0])?.id;
  return (
    <SettingsForm
      onSelect={(id) => setPicked(id ?? NEW_SITE)}
      schoolId={schoolId}
      selectedId={selectedId}
      sites={items}
      versions={policy.data}
      view={view}
    />
  );
}

/** The school picker and whatever the picked school (`?schoolId=`) has of its own. */
export function PerSchool({ view }: { view: SchoolView }) {
  const { search, update } = useAdminSearch("/employees/timekeeping-settings");
  const schools = useTimekeepingSchools();
  const schoolId = search.schoolId ?? schools.data?.[0]?.id ?? "";

  let body: ReactNode;
  if (schools.isError) {
    body = <ErgErrorState action={<ErgButton onClick={() => void schools.refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được danh sách cơ sở." title="Có lỗi xảy ra" />;
  } else if (schools.isPending) body = <ErgSkeleton height={320} />;
  else if (!schoolId) body = <ErgEmptyState description="Tạo cơ sở trước khi cấu hình chấm công." title="Chưa có cơ sở" />;
  else body = <SchoolSettings key={schoolId} schoolId={schoolId} view={view} />;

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
