import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { SCHOOL_SETUP_OVERVIEW } from "@/features/lcms/school-management/components/setup/school-setup-sections";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type SchoolSetupView = number | typeof SCHOOL_SETUP_OVERVIEW;
export type SchoolSetupTab = { count?: number; label: string; view: SchoolSetupView };

export function SchoolSetupTabs({ onChange, tabs, value }: { onChange: (view: SchoolSetupView) => void; tabs: SchoolSetupTab[]; value: SchoolSetupView }) {
  return (
    <Tabs
      aria-label="Mục của trường"
      onChange={(_, next: SchoolSetupView) => onChange(next)}
      scrollButtons={false}
      sx={{ borderBottom: 1, borderColor: t.color.border, minHeight: 44, "& .MuiTab-root": { minHeight: 44, minWidth: 0, px: 1.75 } }}
      value={value}
      variant="scrollable"
    >
      {tabs.map(({ count, label, view }) => (
        <Tab key={view} label={<span>{label}{count ? <Box component="span" sx={{ color: "text.secondary", fontWeight: "fontWeightRegular", ml: 0.75 }}>{count.toLocaleString("vi-VN")}</Box> : null}</span>} value={view} />
      ))}
    </Tabs>
  );
}
