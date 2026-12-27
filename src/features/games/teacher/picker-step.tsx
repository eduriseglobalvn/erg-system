import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { GameSource, GameType } from "@/features/games/game-types";
import { hk } from "@/features/games/hack/hack-tokens";
import { GAME_TYPES, GAMES } from "@/features/games/teacher/game-catalog";
import { QuestionKinds } from "@/features/games/teacher/question-kinds";

const c = hk.color;
// Dark stage of the board: the hack backdrop with white text; the side panel keeps the same dark tone.
export const stageSx = { minHeight: "100dvh", bgcolor: c.bg, color: c.white, boxSizing: "border-box" } as const;
export const darkOutlineSx = { color: c.white, bgcolor: "transparent", borderColor: c.border, "&:hover": { borderColor: c.dim, bgcolor: c.panel } } as const;

type PickerStepProps = {
  game: GameType;
  quizTitle: string | undefined;
  source: GameSource | undefined;
  loading: boolean;
  onGame: (game: GameType) => void;
  onBack: () => void;
  onNext: () => void;
};

function Tile({ game, chosen, onSelect }: { game: GameType; chosen: boolean; onSelect: () => void }) {
  const { name, logo, stage, scene } = GAMES[game];
  return (
    <ButtonBase
      role="radio"
      aria-checked={chosen}
      aria-label={name}
      onClick={onSelect}
      sx={{
        position: "relative", aspectRatio: "16 / 10", borderRadius: 2, overflow: "hidden", background: scene ? "none" : stage, p: scene ? 0 : 2,
        outline: chosen ? `3px solid ${c.white}` : "none", outlineOffset: 3, transition: "transform 160ms", "&:hover": { transform: "scale(1.02)" }, "&.Mui-focusVisible": { outline: `3px solid ${c.cyan}` },
      }}
    >
      <Box component="img" src={logo} alt="" sx={scene ? { width: "100%", height: "100%", objectFit: "cover" } : { maxWidth: "88%", maxHeight: "84%", objectFit: "contain", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.35))" }} />
      {chosen && <Typography variant="caption" component="span" sx={{ position: "absolute", left: 12, bottom: 12, px: 1.25, py: 0.25, borderRadius: 999, bgcolor: "common.white", color: "text.primary", fontWeight: "fontWeightBold" }}>Đang chọn</Typography>}
    </ButtonBase>
  );
}

/** LMS 2 · Chọn trò chơi (LmsPicker). */
export function PickerStep({ game, quizTitle, source, loading, onGame, onBack, onNext }: PickerStepProps) {
  const { name, blurb, facts, note } = GAMES[game];
  const cellSx = { border: `1px solid ${c.border}`, borderRadius: 1.5, p: 1.25 };
  return (
    <Box sx={{ ...stageSx, display: "flex", flexDirection: { xs: "column", md: "row" } }}>
      <Box sx={{ flex: 1, p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap", mb: 3 }}>
          <ErgButton variant="outlined" size="small" leadingIcon={<ArrowBackIcon />} onClick={onBack} sx={darkOutlineSx}>Kho bài tập</ErgButton>
          <Typography component="h1" variant="h4" sx={{ fontWeight: "fontWeightBold" }}>Chọn trò chơi</Typography>
          <Typography variant="body2" sx={{ ml: "auto", color: c.dim }}>{quizTitle ?? source?.title ?? ""}{source ? ` · ${source.questionCount} câu` : ""}</Typography>
        </Box>
        <Box role="radiogroup" aria-label="Trò chơi" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2.5, maxWidth: 1000 }}>
          {GAME_TYPES.map((type) => <Tile key={type} game={type} chosen={type === game} onSelect={() => onGame(type)} />)}
        </Box>
      </Box>
      <Box component="aside" sx={{ width: { xs: "auto", md: 360 }, flexShrink: 0, p: 2.5, bgcolor: c.panel, borderLeft: { md: `1px solid ${c.border}` }, display: "flex", flexDirection: "column", gap: 2 }}>
        <Typography variant="h4" component="h2">{name}</Typography>
        <Typography variant="body2" sx={{ color: c.mint }}>{blurb}</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
          {facts.map(([label, value]) => (
            <Box key={label} sx={cellSx}>
              <Typography variant="caption" component="p" sx={{ color: c.dim }}>{label}</Typography>
              <Typography variant="body2" sx={{ fontWeight: "fontWeightBold" }}>{value}</Typography>
            </Box>
          ))}
          <Box sx={{ ...cellSx, gridColumn: "1 / -1" }}>
            <Typography variant="caption" component="p" sx={{ color: c.dim }}>Bài đang chọn</Typography>
            <Typography variant="body2" sx={{ fontWeight: "fontWeightBold", mb: 0.75 }}>{source ? `${source.playableCount} / ${source.questionCount} câu chơi được` : loading ? "Đang tải..." : "Chưa chọn bài"}</Typography>
            {source && <QuestionKinds source={source} />}
          </Box>
        </Box>
        <Box sx={{ mt: "auto" }}>
          <ErgButton variant="contained" fullWidth size="large" disabled={!source} onClick={onNext}>Chơi trò này</ErgButton>
          <Typography variant="caption" component="p" sx={{ mt: 1, textAlign: "center", color: c.dim }}>{note}</Typography>
        </Box>
      </Box>
    </Box>
  );
}
