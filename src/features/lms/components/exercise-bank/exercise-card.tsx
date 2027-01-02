import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import QuizRoundedIcon from "@mui/icons-material/QuizRounded";
import SendIcon from "@mui/icons-material/Send";
import VisibilityIcon from "@mui/icons-material/Visibility";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ergCardSx, ErgIconTile } from "@/components/erg-mui/erg-card-parts";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateVi } from "@/domain/formatters/format-date";
import { OpenGameButton } from "@/features/games/teacher/open-game-button";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { difficultyLabels, type Exercise, exerciseSourceLabels, statusLabels, typeLabels } from "./exercise-bank-model";

const DIFFICULTY_TONE = { easy: "success", medium: "warning", hard: "error" } as const;
const iconButtonSx = { border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, height: 40, width: 40 } as const;
const clampSx = { display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 } as const;

const sourceLine = (exercise: Exercise) => {
  const source = exercise.source ?? "system";
  if (source === "shared" && exercise.authorName) return `${exercise.authorName} chia sẻ`;
  return source === "teacher" && exercise.shared ? "Của tôi, đang chia sẻ" : exerciseSourceLabels[source];
};

/** One exercise of the bank: what it is, who made it, and «Giao bài»; the rest sits in the «⋯» menu. */
export function ExerciseCard({ exercise, lastGame, onAssign, onMenu, onPreview }: {
  exercise: Exercise;
  lastGame?: string;
  onAssign: () => void;
  onMenu: (anchor: HTMLElement) => void;
  onPreview: () => void;
}) {
  const updated = formatDateVi(exercise.updatedAt);
  const tags = exercise.tags.filter((tag) => tag !== exercise.subject && tag !== exercise.level);
  return (
    <Box component="article" sx={{ ...ergCardSx, display: "flex", flexDirection: "column", p: 2 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 0.75 }}>
        <ErgIconTile tone={exercise.type === "exam" ? "error" : "info"}><QuizRoundedIcon /></ErgIconTile>
        <Box sx={{ flex: 1 }} />
        {exercise.status === "published" ? null : <ErgStatusChip dot={false} label={statusLabels[exercise.status]} />}
        <ErgStatusChip dot={false} label={difficultyLabels[exercise.difficulty]} tone={DIFFICULTY_TONE[exercise.difficulty]} />
      </Box>
      <ButtonBase onClick={onPreview} sx={{ borderRadius: 1, justifyContent: "flex-start", mt: 1.5, textAlign: "left", "&:hover": { color: "primary.main" } }}>
        <Typography component="h2" sx={clampSx} variant="subtitle1">{exercise.title}</Typography>
      </ButtonBase>
      <Typography color="text.secondary" sx={t.type.small}>{`${exercise.subject} · ${exercise.level} · ${exercise.questionCount} câu`}</Typography>
      <Typography color="text.secondary" component="p" sx={{ mt: 0.5 }} variant="caption">{[typeLabels[exercise.type], sourceLine(exercise), updated && `cập nhật ${updated}`].filter(Boolean).join(" · ")}</Typography>
      {lastGame ? <Typography color="text.secondary" component="p" variant="caption">{`Trò chơi gần nhất: ${lastGame}`}</Typography> : null}
      {tags.length ? <Typography color="text.secondary" component="p" noWrap variant="caption">{tags.map((tag) => `#${tag}`).join(" ")}</Typography> : null}
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, mt: "auto", pt: 1.75 }}>
        <ErgButton onClick={onAssign} startIcon={<SendIcon />} sx={{ flex: 1, minHeight: 40 }} variant="outlined">Giao bài</ErgButton>
        {exercise.status === "published" ? <OpenGameButton compact quizId={exercise.id} /> : null}
        <ErgIconButton label="Xem câu hỏi" onClick={onPreview} sx={iconButtonSx}><VisibilityIcon fontSize="small" /></ErgIconButton>
        <ErgIconButton label="Thao tác khác" onClick={(event) => onMenu(event.currentTarget)} sx={iconButtonSx}><MoreHorizIcon fontSize="small" /></ErgIconButton>
      </Box>
    </Box>
  );
}
