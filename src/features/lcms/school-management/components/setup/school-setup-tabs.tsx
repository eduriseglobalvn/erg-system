import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { SCHOOL_SETUP_OVERVIEW, type SchoolSetupSection } from "@/features/lcms/school-management/components/setup/school-setup-sections";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Section tabs of the setup screen: the overview first, then one tab per section with its state and count. */
export function SchoolSetupTabs({ onChange, sections, value }: {
  onChange: (value: number | typeof SCHOOL_SETUP_OVERVIEW) => void;
  sections: SchoolSetupSection[];
  value: number | typeof SCHOOL_SETUP_OVERVIEW;
}) {
  return (
    <Tabs
      allowScrollButtonsMobile
      aria-label="Các phần thiết lập trường"
      onChange={(_, next: number | typeof SCHOOL_SETUP_OVERVIEW) => onChange(next)}
      scrollButtons="auto"
      value={value}
      variant="scrollable"
      sx={{ borderBottom: "1px solid", borderColor: "divider", mb: 2, minHeight: 44, "& .MuiTab-root": { gap: 0.75, minHeight: 44, minWidth: 0, px: 1.5 } }}
    >
      <Tab label="Tổng quan" value={SCHOOL_SETUP_OVERVIEW} />
      {sections.map((section) => (
        <Tab
          aria-label={`${section.label}: ${section.done ? "đã xong" : "cần bổ sung"}`}
          icon={section.done
            ? <CheckCircleRoundedIcon sx={{ color: t.statusTint.success.dot, fontSize: t.size.iconSm }} />
            : <ErrorOutlineRoundedIcon sx={{ color: t.statusTint.warning.dot, fontSize: t.size.iconSm }} />}
          iconPosition="start"
          key={section.step}
          label={
            <Box component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.75 }}>
              {section.label}
              {section.count ? <Box component="span" sx={{ color: "text.secondary", typography: "caption" }}>{section.count}</Box> : null}
            </Box>
          }
          value={section.step}
        />
      ))}
    </Tabs>
  );
}
