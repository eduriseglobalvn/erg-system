import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { STUDENT_PAGE_TITLES, type StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import { useStudentNavIcons } from "@/features/elearning/student-dashboard/utils/student-nav-icons";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const WORK_PAGES = ["assignments", "practice"] as const;
type WorkPage = (typeof WORK_PAGES)[number];

/** Phones: "Bài tập | Tự ôn" above both pages. The dock has no room for a seventh tab, so they share the "Bài tập" one. */
export function StudentWorkSwitch({ page, onPageChange }: { page: StudentPageKey; onPageChange: (page: StudentPageKey) => void }) {
  const icons = useStudentNavIcons();
  if (page !== "assignments" && page !== "practice") return null;
  return (
    <Tabs aria-label="Bài tập hoặc Tự ôn" onChange={(_, next: WorkPage) => onPageChange(next)} sx={{ ...ergSegmentedTabsSx, mb: 2 }} value={page} variant="fullWidth">
      {WORK_PAGES.map((key) => {
        const Icon = icons[key]?.[page === key ? "activeIcon" : "icon"];
        return <Tab icon={Icon ? <Icon sx={{ fontSize: t.size.iconMd }} /> : undefined} iconPosition="start" key={key} label={STUDENT_PAGE_TITLES[key]} value={key} />;
      })}
    </Tabs>
  );
}

/** "Tự ôn" on the phone overview: the whole card opens the page. */
export function StudentPracticeCard({ onOpen }: { onOpen: () => void }) {
  const Icon = useStudentNavIcons().practice?.activeIcon;
  return (
    <ButtonBase
      onClick={onOpen}
      sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, display: "flex", gap: 1.5, justifyContent: "flex-start", minHeight: 64, px: 2, py: 1.5, textAlign: "left", width: "100%", "&:hover": { bgcolor: t.color.surfaceMuted } }}
    >
      <Box aria-hidden sx={{ alignItems: "center", bgcolor: t.color.primarySofter, borderRadius: `${t.radius.control}px`, color: "primary.dark", display: "flex", flexShrink: 0, height: 36, justifyContent: "center", width: 36 }}>
        {Icon ? <Icon sx={{ fontSize: t.size.iconLg }} /> : null}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" sx={{ display: "block" }} variant="subtitle2">Tự ôn</Typography>
        <Typography color="text.secondary" component="span" sx={{ display: "block" }} variant="caption">Ôn theo chủ đề, có thêm XP</Typography>
      </Box>
      <ChevronRightRoundedIcon sx={{ color: "text.disabled", flexShrink: 0 }} />
    </ButtonBase>
  );
}
