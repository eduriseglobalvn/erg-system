import CheckBoxIcon from "@mui/icons-material/CheckBox";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

import { practiceQuizTitle } from "@/features/elearning/student-dashboard/utils/practice-topic";
import type { GameSource, GameType } from "@/features/games/game-types";
import { GAMES } from "@/features/games/teacher/game-catalog";
import { GameSheet, GameSheetButton } from "@/features/games/teacher/game-sheet";
import { MAX_LESSONS } from "@/features/games/teacher/room-settings";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const listSx = { display: "flex", flexDirection: "column", gap: 0.75 } as const;

type LessonStepProps = {
  game: GameType;
  /** The class the lessons belong to; "" when the account has none. */
  className: string;
  /** The lessons of the Module(s) the class studies; the server does the filtering. */
  lessons: GameSource[];
  /** quizId → "Chủ đề 3: Quản lý thông tin"; a lesson that is not in it shows its own title. */
  topics: ReadonlyMap<string, string>;
  selected: GameSource[];
  loading: boolean;
  failed: boolean;
  onToggle: (quizId: string) => void;
  onBack: () => void;
  onNext: () => void;
};

function LessonRow({ lesson, topic, accent, checked, blocked, onToggle }: { lesson: GameSource; topic: string | undefined; accent: string; checked: boolean; blocked: boolean; onToggle: () => void }) {
  // The lesson's own name, only when it says more than its topic does.
  const ownTitle = topic ? practiceQuizTitle({ title: lesson.title, topicName: topic, topicNumber: null }) : null;
  return (
    <ButtonBase
      role="checkbox"
      aria-checked={checked}
      disabled={blocked}
      onClick={onToggle}
      sx={{
        display: "flex", width: "100%", justifyContent: "flex-start", gap: 1.5, px: 2, py: 1.25, minHeight: 52, borderRadius: `${t.radius.control}px`, textAlign: "left", font: "inherit",
        color: checked ? "common.white" : "text.primary", bgcolor: checked ? accent : "background.default", opacity: blocked ? 0.5 : 1,
        "&:hover": { bgcolor: checked ? accent : "divider" }, "&.Mui-focusVisible": { outline: `3px solid ${accent}`, outlineOffset: 2 },
      }}
    >
      {checked ? <CheckBoxIcon /> : <CheckBoxOutlineBlankIcon color="disabled" />}
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <Typography variant="subtitle1" component="span" sx={{ display: "block" }}>{topic ?? lesson.title}</Typography>
        {ownTitle ? <Typography variant="body2" component="span" sx={{ display: "block", color: checked ? "inherit" : "text.secondary" }}>{ownTitle}</Typography> : null}
      </Box>
      <Typography variant="body2" component="span" sx={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: checked ? "inherit" : "text.secondary" }}>{lesson.playableCount} câu</Typography>
    </ButtonBase>
  );
}

/** Step 2 of a new room, on the game's own scenery: any number of the class's lessons, played as one game. */
export function LessonStep({ game, className, lessons, topics, selected, loading, failed, onToggle, onBack, onNext }: LessonStepProps) {
  const { accent } = GAMES[game];
  const chosen = new Set(selected.map((lesson) => lesson.quizId));
  const playable = selected.reduce((sum, lesson) => sum + lesson.playableCount, 0);
  return (
    <GameSheet
      game={game}
      title={className ? `Hôm nay lớp ${className} luyện tập chủ đề:` : "Chọn bài"}
      subtitle="Bước 2/3 · Chọn nhiều bài thì câu hỏi được gộp vào một ván."
      width={760}
      backLabel="Chọn trò khác"
      onBack={onBack}
      footer={
        <>
          <Typography role="status" variant="body2" sx={{ color: "text.secondary" }}>
            {selected.length ? <><Typography component="span" variant="h4" sx={{ color: "text.primary" }}>{playable} câu</Typography> từ {selected.length} bài, câu trùng chỉ hỏi một lần</> : "Chưa chọn bài nào"}
          </Typography>
          <GameSheetButton game={game} disabled={loading || playable <= 0} onClick={onNext}>Tiếp tục</GameSheetButton>
        </>
      }
    >
      {failed ? <Alert severity="error">Không tải được danh sách bài. Kiểm tra mạng hoặc quyền của lớp này rồi thử lại.</Alert> : null}
      {loading ? (
        <Box sx={listSx}>{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} variant="rounded" height={52} />)}</Box>
      ) : lessons.length === 0 ? (
        !failed && <Alert severity="info">{className ? "Lớp này chưa có bài nào đã xuất bản trong module đang học." : "Tài khoản này chưa có lớp nào để mở trò chơi."}</Alert>
      ) : (
        <Box role="group" aria-label="Bài của lớp" sx={listSx}>
          {lessons.map((lesson) => {
            const checked = chosen.has(lesson.quizId);
            return <LessonRow key={lesson.quizId} lesson={lesson} topic={topics.get(lesson.quizId)} accent={accent} checked={checked} blocked={!checked && (lesson.playableCount <= 0 || selected.length >= MAX_LESSONS)} onToggle={() => onToggle(lesson.quizId)} />;
          })}
        </Box>
      )}
    </GameSheet>
  );
}
