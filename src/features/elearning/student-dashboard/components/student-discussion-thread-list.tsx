import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import type { DiscussionListFilter } from "@/features/elearning/student-dashboard/utils/discussion-thread-list";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { color, statusTint } = ergEnterpriseTokens;

export const DISCUSSION_FILTER_LABELS: Record<DiscussionListFilter, string> = {
  latest: "Mới nhất",
  teacher: "Của giáo viên",
  mine: "Của tôi",
  unanswered: "Chưa có trả lời",
};

function FilterChip({ count, label, onClick, selected }: { count?: number; label: string; onClick: () => void; selected: boolean }) {
  return (
    <Chip
      clickable
      aria-pressed={selected}
      color={selected ? "primary" : "default"}
      label={count === undefined ? label : (
        <Box component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.75 }}>
          {label}
          <Box component="span" sx={{ bgcolor: color.primarySofter, borderRadius: `${ergEnterpriseTokens.radius.chip}px`, color: statusTint.info.color, minWidth: 20, px: 0.75, textAlign: "center" }}>{count}</Box>
        </Box>
      )}
      variant="outlined"
      onClick={onClick}
      sx={{ bgcolor: selected ? color.primarySofter : color.surface, borderColor: selected ? color.primary : color.border, color: selected ? color.primary : color.textSecondary, height: ergEnterpriseTokens.size.controlSm }}
    />
  );
}

export function ThreadFilters({ filter, onFilter, onSubject, subject, subjects, unansweredCount }: {
  filter: DiscussionListFilter;
  onFilter: (filter: DiscussionListFilter) => void;
  onSubject: (subject: string | null) => void;
  subject: string | null;
  subjects: string[];
  unansweredCount: number;
}) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1, px: { xs: 0, md: 2.25 }, py: { xs: 0, md: 1.5 } }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
        {(Object.keys(DISCUSSION_FILTER_LABELS) as DiscussionListFilter[]).map((key) => (
          <FilterChip key={key} count={key === "unanswered" ? unansweredCount : undefined} label={DISCUSSION_FILTER_LABELS[key]} selected={filter === key} onClick={() => onFilter(key)} />
        ))}
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
        <FilterChip label="Tất cả" selected={subject === null} onClick={() => onSubject(null)} />
        {subjects.map((name) => <FilterChip key={name} label={name} selected={subject === name} onClick={() => onSubject(name)} />)}
      </Box>
    </Box>
  );
}
