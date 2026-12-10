import AddIcon from "@mui/icons-material/Add";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import visuallyHidden from "@mui/utils/visuallyHidden";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { COURSE_STRUCTURE_WORKSPACE_LABEL } from "@/components/learning-resources/learning-resource-workspace-labels";
import { adminContentPathForSection } from "@/features/lcms/admin-content/admin-content-route";
import { TopicNameDialog } from "@/features/lcms/quiz/quiz-editor/components/quiz-list/topic-name-dialog";
import type { TopicCommands } from "@/features/lcms/quiz/quiz-editor/hooks/use-topic-commands";
import { lifecycleLabel, type QuizLifecycle } from "@/features/lcms/quiz/quiz-editor/model/quiz-publish-state";
import type { TopicRow } from "@/features/lcms/quiz/quiz-editor/model/topic-rail";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

const DOT: Record<QuizLifecycle, string> = {
  none: tokens.statusTint.neutral.dot,
  draft: tokens.statusTint.info.dot,
  published: tokens.statusTint.success.dot,
  changed: tokens.statusTint.warning.dot,
};

function RailItem({ label, count, lifecycle, selected, disabled, onClick }: {
  label: string;
  count: number;
  lifecycle?: QuizLifecycle;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      aria-current={selected ? "true" : undefined}
      disabled={disabled}
      onClick={onClick}
      sx={{
        alignItems: "center", borderRadius: `${tokens.radius.control}px`, display: "grid", gap: 1, gridTemplateColumns: "1fr auto 8px",
        justifyItems: "start", px: 1.5, py: 1, textAlign: "left", width: "100%", "&.Mui-disabled": { color: "text.disabled" },
        transition: `background-color ${tokens.motion.duration.fast}ms ${tokens.motion.easing.standard}`,
        // Same selected look as the sidebar: solid primary, white text.
        ...(selected
          ? { bgcolor: tokens.color.primary, color: tokens.color.surface, "&:hover": { bgcolor: tokens.color.primaryHover } }
          : { color: "text.primary", "&:hover": { bgcolor: tokens.color.primarySofter } }),
      }}
    >
      <Typography component="span" noWrap sx={{ fontWeight: "fontWeightMedium", maxWidth: "100%" }} variant="body2">
        {label}
      </Typography>
      <Typography component="span" sx={{ color: selected ? "inherit" : "text.secondary", fontVariantNumeric: "tabular-nums" }} variant="caption">
        {count}
        <Box component="span" sx={visuallyHidden}> câu</Box>
      </Typography>
      {lifecycle ? (
        <Box component="span" sx={{ bgcolor: DOT[lifecycle], border: 1, borderColor: selected ? tokens.color.surface : "transparent", borderRadius: "50%", height: 8, width: 8 }}>
          <Box component="span" sx={visuallyHidden}>{lifecycleLabel[lifecycle]}</Box>
        </Box>
      ) : <span />}
    </ButtonBase>
  );
}

/**
 * The Level's topics; "Tất cả" (row null) only views. With `commands`, topics can be added here for extra question sets,
 * and a topic with no questions yet renamed or deleted; topics that hold questions are edited in the course structure.
 */
export function TopicRail({ rows, allCount, selectedTopicId, loading = false, onSelect, commands }: {
  rows: TopicRow[];
  /** Questions "Tất cả" lists: every topic's plus the topicless quiz's. */
  allCount: number;
  selectedTopicId: string;
  /** The Level's quizzes are still loading: a topic picked now would look quizless and start a second quiz. */
  loading?: boolean;
  onSelect: (row: TopicRow | null) => void;
  /** Absent when no Level is picked. */
  commands?: TopicCommands | null;
}) {
  const [menu, setMenu] = useState<{ anchor: HTMLElement; row: TopicRow } | null>(null);
  const [editing, setEditing] = useState<TopicRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<TopicRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch {
      // The global mutation toast reports it; the dialog stays open to retry.
      return;
    } finally {
      setBusy(false);
    }
    setEditing(null);
    setDeleting(null);
  }

  function saveName(label: string) {
    if (!commands || !editing) return;
    void run(async () => {
      if (editing !== "new") return commands.rename(editing.id, label);
      const id = await commands.create(label);
      onSelect({ id, label, quizId: null, questionCount: 0, lifecycle: "none", slides: [] });
    });
  }

  return (
    <Box
      aria-label="Chủ đề"
      component="nav"
      aria-busy={loading || undefined}
      sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${tokens.radius.card}px`, display: "flex", flexDirection: "column", flexShrink: 0, gap: 0.5, overflowY: "auto", p: 1, width: 240 }}
    >
      {rows.length ? (
        <>
          <RailItem
            count={allCount}
            label="Tất cả"
            onClick={() => onSelect(null)}
            selected={selectedTopicId === "all"}
          />
          {rows.map((row) => (
            <Box key={row.id} sx={{ alignItems: "center", display: "flex", gap: 0.25 }}>
              <RailItem
                count={row.questionCount}
                disabled={loading}
                label={row.label}
                lifecycle={loading ? undefined : row.lifecycle}
                onClick={() => onSelect(row)}
                selected={row.id === selectedTopicId}
              />
              {commands && !loading && row.questionCount === 0 ? (
                <IconButton aria-label={`Sửa chủ đề ${row.label}`} onClick={(event) => setMenu({ anchor: event.currentTarget, row })} size="small">
                  <MoreVertIcon fontSize="small" />
                </IconButton>
              ) : null}
            </Box>
          ))}
        </>
      ) : commands ? (
        <Typography color="text.secondary" sx={{ p: 1 }} variant="body2">Level này chưa có chủ đề.</Typography>
      ) : (
        <Typography color="text.secondary" sx={{ p: 1 }} variant="body2">
          Level này chưa có chủ đề. Thêm chủ đề ở{" "}
          <Button component={Link} size="small" sx={{ minWidth: 0, p: 0, verticalAlign: "baseline" }} to={adminContentPathForSection("structure")} variant="text">
            {COURSE_STRUCTURE_WORKSPACE_LABEL}
          </Button>
          .
        </Typography>
      )}
      {commands ? (
        <Button onClick={() => setEditing("new")} size="small" startIcon={<AddIcon />} sx={{ justifyContent: "flex-start", mt: 0.5 }} variant="text">
          Thêm chủ đề
        </Button>
      ) : null}
      <Menu anchorEl={menu?.anchor} onClose={() => setMenu(null)} open={Boolean(menu)}>
        <MenuItem onClick={() => { setEditing(menu!.row); setMenu(null); }}>Đổi tên</MenuItem>
        <MenuItem onClick={() => { setDeleting(menu!.row); setMenu(null); }} sx={{ color: "error.main" }}>Xoá</MenuItem>
      </Menu>
      {editing ? (
        <TopicNameDialog busy={busy} initial={editing === "new" ? "" : editing.label} onCancel={() => setEditing(null)} onSave={saveName} />
      ) : null}
      <ErgConfirmDialog
        confirmLabel="Xoá chủ đề"
        description="Chỉ xoá được chủ đề chưa có câu hỏi hay bài nào."
        destructive
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && commands && void run(async () => {
          await commands.remove(deleting.id);
          if (deleting.id === selectedTopicId) onSelect(null);
        })}
        open={Boolean(deleting)}
        title={`Xoá chủ đề "${deleting?.label ?? ""}"?`}
      />
    </Box>
  );
}
