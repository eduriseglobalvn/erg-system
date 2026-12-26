import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { CompanySettingsGate } from "./company-settings-gate";
import { PerSchool, type SchoolView } from "./per-school-settings";
import { PolicyPanel } from "./policy-panel";
import { ShiftsPanel } from "./shifts-panel";

const COMPANY = "Áp dụng chung toàn công ty · thay đổi áp dụng ngay từ hôm nay";
const SCHOOL = "Áp dụng theo cơ sở · thay đổi áp dụng ngay từ hôm nay";
const TABS = [
  { id: "sites", label: "Địa điểm & làm từ xa", description: SCHOOL },
  { id: "shifts", label: "Ca làm việc", description: COMPANY },
  { id: "policy", label: "Chính sách công", description: COMPANY },
  { id: "chains", label: "Loại đơn & quy trình duyệt", description: SCHOOL },
  { id: "days", label: "Ngày nghỉ & thứ 7", description: "Áp dụng toàn hệ thống" },
] as const;

/** A04: shifts and policy are one rule for the company; sites, remote work and approval chains stay per school. */
export function TimekeepingSettingsPage() {
  const [index, setIndex] = useState(0);
  const tab = TABS[index];
  const view: SchoolView | null = tab.id === "sites" || tab.id === "chains" ? tab.id : null;
  // The last school tab stays mounted (hidden) so its unsaved values survive a look at another tab.
  const [schoolView, setSchoolView] = useState<SchoolView>("sites");
  if (view && view !== schoolView) setSchoolView(view);

  return (
    <Box sx={{ display: "grid", gap: 2, px: { xs: 2, sm: 3 }, py: 2 }}>
      <ErgPageHeader description={tab.description} title="Cấu hình chấm công" />
      <Tabs allowScrollButtonsMobile aria-label="Cấu hình chấm công" onChange={(_, next: number) => setIndex(next)} value={index} variant="scrollable">
        {TABS.map((item, i) => <Tab id={`tk-settings-tab-${i}`} key={item.id} label={item.label} />)}
      </Tabs>
      <Box aria-labelledby={`tk-settings-tab-${index}`} role="tabpanel" sx={{ maxWidth: 960, minWidth: 0 }}>
        <Box hidden={!view}><PerSchool view={schoolView} /></Box>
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
