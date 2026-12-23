import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import type { QuizPlayerTemplate } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";
import { QuizThemeDialog } from "@/features/lcms/quiz/quiz-theme/quiz-theme-dialog";
import type { NotReadyQuestion, PublishFailure } from "@/features/lcms/quiz/quiz-editor/hooks/use-quiz-editor-save-publish";
import { PublishBlockedPopover } from "./publish-blocked-popover";

type Option = { id: string; label: string };

/** "Bài tập › tên bài" with the way back, Môn, Level, the save chip and the screen's one contained button, with the server's refusal right under it. */
export function QuizListTitlebar({
  title, onBack,
  courseOptions, selectedCourseId, levelOptions, selectedLevelId, onChangeCourse, onChangeLevel,
  syncChip, playerTemplate, questionCount, onApplyTheme, themeDisabled, themeRequested, onThemeRequestHandled, onPublish, publishBlockedReason, publishReadinessOnly, notReady, onOpenQuestion,
  publishFailure, onDismissPublishFailure, isPublishing,
}: {
  /** The open exercise (its topic or own name), or "Tất cả câu hỏi". */
  title: string;
  /** Back to the exercise list; without it (tests, embeds) the breadcrumb is left out. */
  onBack?: () => void;
  courseOptions: Option[];
  selectedCourseId: string;
  levelOptions: Option[];
  selectedLevelId: string | null;
  onChangeCourse: (courseId: string) => void;
  onChangeLevel: (levelId: string) => void;
  syncChip: ReactNode;
  playerTemplate: QuizPlayerTemplate;
  /** Question slides in the draft: the theme applies to all of them. */
  questionCount: number;
  onApplyTheme: (next: QuizPlayerTemplate) => void;
  /** The template is replaced when the draft loads, so a theme applied before that would be lost. */
  themeDisabled: boolean;
  /** The link from Giao bài (`panel=theme`) wants the dialog open as soon as the draft is ready. */
  themeRequested?: boolean;
  /** Called when that request is done (dialog closed), so the caller can drop `panel=theme` from the URL. */
  onThemeRequestHandled?: () => void;
  onPublish: () => void;
  publishBlockedReason: string | null;
  publishReadinessOnly: boolean;
  notReady: NotReadyQuestion[];
  onOpenQuestion: (slideId: string) => void;
  publishFailure: PublishFailure | null;
  onDismissPublishFailure: () => void;
  isPublishing: boolean;
}) {
  const [themeOpen, setThemeOpen] = useState(false);
  const [requestDismissed, setRequestDismissed] = useState(false);
  const dialogOpen = themeOpen || Boolean(themeRequested && !themeDisabled && !requestDismissed);
  const closeTheme = () => {
    setThemeOpen(false);
    setRequestDismissed(true);
    if (themeRequested) onThemeRequestHandled?.();
  };
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  const select = (label: string, value: string, options: Option[], onChange: (value: string) => void) => (
    <ErgSelect
      label={label}
      onChange={(event) => onChange(event.target.value)}
      options={options.map((option) => ({ label: option.label, value: option.id }))}
      size="small"
      sx={{ maxWidth: 220 }}
      value={options.some((option) => option.id === value) ? value : ""}
    />
  );
  // Not-ready stays clickable (it opens the list); every other reason is a dead button with its reason as tooltip.
  const hardBlocked = Boolean(publishBlockedReason) && !publishReadinessOnly;

  return (
    <>
      <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1.5, px: 2, py: 1.5 }}>
        {onBack ? (
          <Box component="nav" aria-label="Đường dẫn" sx={{ alignItems: "center", display: "flex", gap: 0.5, minWidth: 0, width: "100%" }}>
            <ErgIconButton label="Quay lại danh sách bài tập" onClick={onBack} size="small">
              <ArrowBackRoundedIcon fontSize="small" />
            </ErgIconButton>
            <Button onClick={onBack} size="small" variant="text">Bài tập</Button>
            <Typography aria-hidden color="text.secondary" component="span" variant="body2">›</Typography>
            <Typography component="h1" noWrap sx={{ minWidth: 0 }} title={title} variant="subtitle1">{title}</Typography>
          </Box>
        ) : null}
        {select("Môn", selectedCourseId, courseOptions, onChangeCourse)}
        {select("Module", selectedLevelId ?? "", levelOptions, onChangeLevel)}
        {syncChip}
        <Box sx={{ display: "flex", gap: 1, ml: "auto" }}>
          <Button disabled={themeDisabled} onClick={() => setThemeOpen(true)} variant="text">Giao diện bài tập</Button>
          <Tooltip title={publishBlockedReason ?? ""}>
            <span>
              <ErgButton
                aria-disabled={publishReadinessOnly || undefined}
                aria-expanded={publishReadinessOnly ? Boolean(popoverAnchor) : undefined}
                aria-haspopup={publishReadinessOnly ? "dialog" : undefined}
                disabled={hardBlocked}
                loading={isPublishing}
                onClick={(event) => (publishReadinessOnly ? setPopoverAnchor(event.currentTarget) : onPublish())}
                sx={publishReadinessOnly ? { "&, &:hover": { bgcolor: "action.disabledBackground", color: "action.disabled" } } : undefined}
                variant="contained"
              >
                Xuất bản
              </ErgButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
      {publishFailure?.kind === "network" ? (
        <Alert closeText="Đóng" onClose={onDismissPublishFailure} severity="warning" sx={{ borderRadius: 0 }}>
          Mất kết nối, chưa xuất bản.{" "}
          <Button color="inherit" onClick={onPublish} size="small" sx={{ verticalAlign: "baseline" }} variant="text">Thử lại</Button>
        </Alert>
      ) : publishFailure ? (
        <Alert closeText="Đóng" onClose={onDismissPublishFailure} severity="error" sx={{ borderRadius: 0 }}>
          <Box>Máy chủ chưa cho xuất bản.</Box>
          <Box>{publishFailure.message}</Box>
          {publishFailure.items.length ? (
            <Box component="ul" sx={{ m: 0, pl: 2 }}>
              {publishFailure.items.map((item, index) => <li key={`${index}:${item}`}>{item}</li>)}
            </Box>
          ) : null}
        </Alert>
      ) : null}
      <QuizThemeDialog
        onApply={(next) => {
          onApplyTheme(next);
          closeTheme();
        }}
        onClose={closeTheme}
        open={dialogOpen}
        questionCount={questionCount}
        value={playerTemplate}
      />
      <PublishBlockedPopover
        anchorEl={popoverAnchor}
        notReady={notReady}
        onClose={() => setPopoverAnchor(null)}
        onSelect={(slideId) => {
          setPopoverAnchor(null);
          onOpenQuestion(slideId);
        }}
      />
    </>
  );
}
