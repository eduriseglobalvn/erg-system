// Everything a student sees around the cliff: waiting, countdown, paused, offline and the result.
import FavoriteIcon from "@mui/icons-material/Favorite";
import MouseIcon from "@mui/icons-material/Mouse";
import PanToolIcon from "@mui/icons-material/PanTool";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";

import logoUrl from "@/features/games/assets/logos/swing.webp";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import duskUrl from "@/features/games/swing/assets/dusk.webp";
import { Monkey } from "@/features/games/swing/teacher/monkey";
import { GameCountdown, GameLobby, GameNotice, GameResult, type GameLook, type NoticeAction } from "@/features/games/ui/game-screens";

const LOOK: GameLook = {
  name: "Vượt vách",
  logo: logoUrl,
  backdrop: `url(${duskUrl}) 50% 50% / cover`,
  rules: [
    { icon: <MouseIcon />, text: "Kéo chuột (hoặc đặt ngón tay) lên mỏm đá để bám, thả ra để văng người lên." },
    { icon: <PanToolIcon />, text: "Bám chắc rồi mới với tay kia: bấm liên tục sẽ trượt tay và rơi." },
    { icon: <RocketLaunchIcon />, text: "Trả lời đúng càng nhiều, cú nhảy đầu càng cao." },
    { icon: <FavoriteIcon />, text: "Rơi mất 1 tim. Hết 3 tim thì trả lời 3 câu để leo tiếp từ chỗ cũ." },
    { icon: <TrendingUpIcon />, text: "Vách đá không có đỉnh: leo càng cao càng khó, ai cao nhất thắng." },
  ],
  hero: <Monkey size={104} />,
  // Above the cliff, which is fixed over the page.
  overlayZ: 100002,
};

export const SwingLobby = ({ state, room, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) => <GameLobby look={LOOK} state={state} room={room} onLeave={onLeave} onStart={onStart} />;
export const SwingCountdown = ({ state }: { state: RoomViewState }) => <GameCountdown look={LOOK} state={state} />;
/** Over the dusk backdrop when `backdrop` is set, otherwise over the cliff. */
export const SwingNotice = ({ backdrop = false, title, text, action, secondaryAction }: { backdrop?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={LOOK} backdrop={backdrop} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const SwingResult = ({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) => <GameResult look={LOOK} ended={ended} onLeave={onLeave} />;
