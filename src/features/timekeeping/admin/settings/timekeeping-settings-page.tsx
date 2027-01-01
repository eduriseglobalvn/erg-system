import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ApiClientError } from "@/lib/api-client/errors";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { useSchoolAssignments } from "../../api/school-punch-query";
import { useTimekeepingSchools } from "../../api/timekeeping-admin-query";
import { useAdminSearch } from "../use-admin-search";
import { CompanySettingsGate } from "./company-settings-gate";
import { PerSchool } from "./per-school-settings";
import { PolicyPanel } from "./policy-panel";
import { SchoolPunchPanel } from "./school-punch-tab";
import { ShiftsPanel } from "./shifts-panel";

const COMPANY = "Áp dụng chung toàn công ty · thay đổi áp dụng ngay từ hôm nay";
const SCHOOL = "Áp dụng theo cơ sở · thay đổi áp dụng ngay từ hôm nay";
const TABS = [
  { id: "sites", label: "Địa điểm & làm từ xa", description: SCHOOL },
  { id: "school", label: "Chấm tại trường", description: "Áp dụng theo cơ sở" },
  { id: "shifts", label: "Ca làm việc", description: COMPANY },
  { id: "policy", label: "Chính sách công", description: COMPANY },
  { id: "days", label: "Ngày nghỉ & thứ 7", description: "Áp dụng toàn hệ thống" },
] as const;

/** A04: shifts and policy are one rule for the company; sites and remote work stay per school. */
export function TimekeepingSettingsPage() {
  const [id, setId] = useState<(typeof TABS)[number]["id"]>("sites");
  // An older server has no such API: no tab then.
  const { search } = useAdminSearch("/employees/timekeeping-settings");
  const schools = useTimekeepingSchools();
  const assignments = useSchoolAssignments(search.schoolId ?? schools.data?.[0]?.id ?? "");
  const missing = assignments.error instanceof ApiClientError && assignments.error.status === 404;
  const tabs = TABS.filter((item) => item.id !== "school" || !missing);
  const tab = tabs.find((item) => item.id === id) ?? tabs[0];

  return (
    <Box sx={{ display: "grid", gap: 2, px: { xs: 2, sm: 3 }, py: 2 }}>
      <ErgPageHeader description={tab.description} title="Cấu hình chấm công" />
      <Tabs allowScrollButtonsMobile aria-label="Cấu hình chấm công" onChange={(_, next: typeof id) => setId(next)} value={tab.id} variant="scrollable">
        {tabs.map((item) => <Tab id={`tk-settings-tab-${item.id}`} key={item.id} label={item.label} value={item.id} />)}
      </Tabs>
      <Box aria-labelledby={`tk-settings-tab-${tab.id}`} role="tabpanel" sx={{ maxWidth: 960, minWidth: 0 }}>
        {/* Stays mounted (hidden) so its unsaved values survive a look at another tab. */}
        <Box hidden={tab.id !== "sites"}><PerSchool /></Box>
        {tab.id === "school" ? <SchoolPunchPanel onAddSite={() => setId("sites")} /> : null}
        {tab.id === "shifts" ? <CompanySettingsGate>{(settings) => <ShiftsPanel shifts={settings.shifts ?? []} />}</CompanySettingsGate> : null}
        <Box hidden={tab.id !== "policy"}>
          <CompanySettingsGate>{(settings) => <PolicyPanel settings={settings} />}</CompanySettingsGate>
        </Box>
        {tab.id === "days" ? <DaysOffLink /> : null}
      </Box>
    </Box>
  );
}

/** Days off and Saturday modes moved to their own screen under the teaching calendar; this tab is only the shortcut. */
function DaysOffLink() {
  const navigate = useNavigate();
  return (
    <Box sx={{ display: "grid", gap: 1.5, justifyItems: "start" }}>
      <Typography color="text.secondary" variant="body2">Ngày nghỉ lễ, nghỉ công ty và chế độ làm việc các ngày thứ 7 áp cho toàn hệ thống, nên được quản lý ở một màn riêng.</Typography>
      <ErgButton onClick={() => void navigate({ href: adminPath("/calendar/days-off") })} variant="outlined">Ngày nghỉ & thứ 7</ErgButton>
    </Box>
  );
}
