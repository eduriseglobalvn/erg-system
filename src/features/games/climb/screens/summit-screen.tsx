import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { classProgress, firstTryCount, type Climber, type ClimbState } from "@/features/games/climb/climb-model";
import { ck } from "@/features/games/climb/climb-tokens";
import { Mountain } from "@/features/games/climb/ui/mountain";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";

const card = { bgcolor: tk.color.surface, border: "1px solid", borderColor: tk.color.border, borderRadius: `${tk.radius.card}px` } as const;

type SummitScreenProps = {
  phone: boolean;
  state: ClimbState;
  playerName: string;
  others: readonly Climber[];
  /** Titles of the questions, by id, for the "cần ôn lại" list. */
  titles: Record<string, string>;
  onLeave: () => void;
};

/** The top: what the player mastered, what needed more than one try, and how far the class is. */
export function SummitScreen({ phone, state, playerName, others, titles, onLeave }: SummitScreenProps) {
  const classShare = Math.round(classProgress([state.altitude, ...others.map((other) => other.altitude)], state.total) * 100);
  const retried = Object.entries(state.wrong).sort((a, b) => b[1] - a[1]);
  const stats: [string, string][] = [
    ["Đúng ngay lần đầu", `${firstTryCount(state)} / ${state.total}`],
    ["Chuỗi đúng dài nhất", String(state.bestStreak)],
    ["Lượt trả lời", String(state.answered)],
  ];
  return (
    <Box component="main" aria-label="Đỉnh núi" sx={{ minHeight: ["100vh", "100dvh"], bgcolor: ck.color.page, display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(320px, 38%) 1fr" }, gridTemplateRows: { xs: "auto 1fr", md: "1fr" } }}>
      <Box sx={{ height: phone ? 230 : ["100vh", "100dvh"], overflow: "hidden" }}>
        <Mountain total={state.total} me={{ name: playerName, climberId: state.climberId ?? "", altitude: state.altitude, mood: "happy" }} others={others} follow={phone} />
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, p: { xs: 2, md: 4 }, maxWidth: 720 }}>
        <Box>
          <Typography variant="h5" component="h1">{playerName} đã cắm cờ trên đỉnh!</Typography>
          <Typography variant="body2" color="text.secondary">Bạn đã làm đúng cả {state.total} câu.</Typography>
        </Box>
        <Box sx={{ ...card, p: 2, display: "grid", gap: 2, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          {stats.map(([label, value]) => (
            <Box key={label}>
              <Typography variant="caption" color="text.secondary" component="div">{label}</Typography>
              <Typography variant="h6" component="div">{value}</Typography>
            </Box>
          ))}
        </Box>
        <Box sx={{ ...card, p: 2 }}>
          <Typography variant="subtitle2" component="h2">Cả lớp đã leo {classShare}%</Typography>
          <LinearProgress variant="determinate" value={classShare} aria-label="Tiến độ cả lớp" sx={{ height: 8, borderRadius: `${tk.radius.chip}px`, mt: 1 }} />
        </Box>
        {retried.length ? (
          <Box sx={{ ...card, p: 2 }}>
            <Typography variant="subtitle2" component="h2" sx={{ mb: 1 }}>Câu nên ôn lại</Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {retried.map(([id, count]) => (
                <Typography key={id} component="li" variant="body2">{titles[id] ?? id} · sai {count} lần</Typography>
              ))}
            </Box>
          </Box>
        ) : null}
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <ErgButton size="large" onClick={onLeave}>Về danh sách trò chơi</ErgButton>
        </Box>
      </Box>
    </Box>
  );
}
