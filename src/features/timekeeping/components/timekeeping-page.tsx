import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { useTimekeepingPath } from "./timekeeping-paths";

const SECTIONS = [
  { label: "Hôm nay", value: "today", path: "/timekeeping" },
  { label: "Công của tôi", value: "timesheet", path: "/timekeeping/timesheet" },
  { label: "Đơn từ", value: "requests", path: "/timekeeping/requests" },
] as const;
type TimekeepingSection = (typeof SECTIONS)[number]["value"];

/** Switch between the three timekeeping screens where the shell shows its dock; from 1200px the sidebar lists them. */
export function TimekeepingSectionTabs({ section }: { section: TimekeepingSection }) {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  return (
    <Tabs
      aria-label="Chấm công"
      onChange={(_, next: TimekeepingSection) => void navigate({ href: toPath(SECTIONS.find((item) => item.value === next)?.path ?? "/timekeeping") })}
      sx={[ergSegmentedTabsSx, { display: { lg: "none" } }]}
      value={section}
      variant="fullWidth"
    >
      {SECTIONS.map(({ label, value }) => <Tab key={value} label={label} value={value} />)}
    </Tabs>
  );
}

const visuallyHidden = { clipPath: "inset(50%)", height: "1px", overflow: "hidden", position: "absolute", whiteSpace: "nowrap", width: "1px" } as const;
const shown = { clipPath: "none", height: "auto", overflow: "visible", position: "static", whiteSpace: "normal", width: "auto" } as const;

type TimekeepingPageProps = { title: string; actions?: ReactNode; section: TimekeepingSection; children: ReactNode };

/** Frame of the three main screens: title and actions on one row. Phones show the section tabs in place of the title (`contents`: no empty row when a page has no phone action). */
export function TimekeepingPage({ title, actions, section, children }: TimekeepingPageProps) {
  return (
    <Box sx={{ display: "grid", gap: { xs: 1.5, md: 2.5 }, gridTemplateColumns: "minmax(0, 1fr)", maxWidth: 1120, mx: "auto", px: { xs: 2, sm: 3 }, py: { xs: 1.5, md: 2 } }}>
      <TimekeepingSectionTabs section={section} />
      <Box sx={{ alignItems: "center", columnGap: 2, display: { xs: "contents", md: "flex" }, justifyContent: "space-between", minHeight: 40 }}>
        <Typography component="h1" sx={{ "@media (max-width:899.95px)": visuallyHidden, "@media (min-width:900px)": shown }} variant="h1">{title}</Typography>
        {actions}
      </Box>
      {children}
    </Box>
  );
}

/** Main column plus a 320px side column; one column below 1200px, where `sideFirst` puts the side part on top. */
export function TimekeepingColumns({ children, side, sideFirst = false }: { children: ReactNode; side: ReactNode; sideFirst?: boolean }) {
  const column = { alignContent: "start", display: "grid", gap: { xs: 1.5, md: 2 }, gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0 } as const;
  return (
    <Box sx={{ alignItems: "start", display: "grid", gap: { xs: 1.5, md: 2 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 320px" } }}>
      <Box sx={column}>{children}</Box>
      <Box sx={{ ...column, order: sideFirst ? { xs: -1, lg: 0 } : 0 }}>{side}</Box>
    </Box>
  );
}

/** Title row of a screen opened from one of the three: back arrow, title, then whatever belongs at the right end. */
export function TimekeepingBackBar({ backLabel = "Quay lại", onBack, title, subtitle, children }: { backLabel?: string; onBack: () => void; title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1, ml: -1 }}>
      <ErgIconButton label={backLabel} onClick={onBack}><ArrowBackIcon /></ErgIconButton>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="h1" variant="h4">{title}</Typography>
        {subtitle}
      </Box>
      {children}
    </Box>
  );
}
