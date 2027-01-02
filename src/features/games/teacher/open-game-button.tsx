import SportsEsportsOutlinedIcon from "@mui/icons-material/SportsEsportsOutlined";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { useCanHostGames } from "@/features/games/teacher/use-last-games";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

/** "Mở trò chơi" on a quiz row of the exercise bank: opens the game picker for that quiz. Hidden without lms.games.host. */
export function OpenGameButton({ compact = false, quizId }: { compact?: boolean; quizId: string }) {
  const navigate = useNavigate();
  if (!useCanHostGames()) return null;
  const open = () => void navigate({ href: `${teacherPath("/games/new")}?quizId=${encodeURIComponent(quizId)}` });
  if (compact) {
    return (
      <ErgIconButton label="Mở trò chơi" onClick={open} sx={{ border: `1px solid ${ergEnterpriseTokens.color.border}`, borderRadius: `${ergEnterpriseTokens.radius.control}px`, height: 40, width: 40 }}>
        <SportsEsportsOutlinedIcon fontSize="small" />
      </ErgIconButton>
    );
  }
  return (
    <ErgButton
      leadingIcon={<SportsEsportsOutlinedIcon />}
      onClick={(event) => {
        event.stopPropagation();
        open();
      }}
      size="small"
      variant="outlined"
    >
      Mở trò chơi
    </ErgButton>
  );
}
