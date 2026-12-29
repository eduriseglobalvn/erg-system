import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { useNavigate } from "@tanstack/react-router";

import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { useAdminShellModel } from "@/features/lcms/admin-shell-context";
import { adminPath } from "@/platform/workspaces/workspace-paths";

// The "Trường & lớp" menu entries, in menu order.
const SECTIONS = [
  { label: "Danh sách trường", path: "/schools/list" },
  { label: "Người học", path: "/schools/students" },
  { label: "Giáo viên phụ trách", path: "/schools/class-teachers" },
  { label: "Giám sát", path: "/schools/reports" },
  { label: "Bảng điểm", path: "/schools/scores" },
] as const;

export type SchoolSectionPath = (typeof SECTIONS)[number]["path"];

/** Phone switcher between the screens of the "Trường & lớp" menu; only those the session can open. */
export function SchoolSectionTabs({ value }: { value: SchoolSectionPath }) {
  const navigate = useNavigate();
  const { canAccess } = useAdminShellModel();
  const sections = SECTIONS.filter((section) => canAccess(adminPath(section.path)));
  if (sections.length < 2 || !sections.some((section) => section.path === value)) return null;
  return (
    <Tabs
      aria-label="Mục trường học"
      onChange={(_, path: string) => void navigate({ href: adminPath(path) })}
      scrollButtons={false}
      sx={ergChipTabsSx}
      value={value}
      variant="scrollable"
    >
      {sections.map((section) => <Tab key={section.path} label={section.label} value={section.path} />)}
    </Tabs>
  );
}
