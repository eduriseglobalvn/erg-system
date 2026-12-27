// Everything a student sees around the sea: waiting, countdown, paused, offline and the result.
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import GpsFixedIcon from "@mui/icons-material/GpsFixed";
import QuizIcon from "@mui/icons-material/Quiz";
import Box from "@mui/material/Box";

import logoUrl from "@/features/games/assets/logos/sea.svg";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import backdropUrl from "@/features/games/sea/assets/backdrop.svg";
import { SEA_MODE, SEA_NAME, SEA_POINTS, SEA_SCORE } from "@/features/games/sea/ui/sea-copy";
import { GameCountdown, GameLobby, GameNotice, GameResult, type GameLook, type NoticeAction } from "@/features/games/ui/game-screens";

const RULES = [
  { icon: <DirectionsBoatIcon />, text: "Kéo tàu từ bến dưới màn hình lên biển của bạn, xoay ngang hay dọc tuỳ ý. Đối thủ không nhìn thấy tàu của bạn." },
  { icon: <QuizIcon />, text: "Mỗi lượt cả phòng cùng trả lời 1 câu. Đúng được 2 quả đạn, đúng 3 câu liên tiếp được 3 quả. Sai thì lượt đó không có đạn." },
  { icon: <GpsFixedIcon />, text: "Bấm vào ô trên biển đối thủ để bắn, hoặc dùng phím mũi tên rồi Enter. Phòng từ 3 bạn thì muốn bắn ai cũng được. Hết giờ mà còn đạn thì máy bắn hộ." },
  { icon: <EmojiEventsIcon />, text: `Có 10 màn, cứ 3 lượt là qua màn mới, hoặc sớm hơn nếu có bạn hết tàu. Đúng +${SEA_POINTS.right}, trúng +${SEA_POINTS.hit}, chìm tàu +${SEA_POINTS.sink}, hạ cả đội tàu +${SEA_POINTS.fleet} điểm. Bị hạ hết thì nhận đội tàu mới, không ai bị loại.` },
];

const LOOK: GameLook = {
  name: SEA_NAME,
  logo: logoUrl,
  // Quoted: the picture may be inlined as a data URI with brackets in it.
  backdrop: `url("${backdropUrl}") 50% 50% / cover`,
  rules: RULES,
  mode: { ...SEA_MODE, hint: "Không chia đội: mỗi bạn một đội tàu, bắn được mọi bạn khác trong phòng." },
  score: SEA_SCORE,
  hero: <Box component="img" src={logoUrl} alt="" sx={{ width: 112, height: 112, display: "block" }} />,
};

export const SeaLobby = ({ state, room, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) => <GameLobby look={LOOK} state={state} room={room} onLeave={onLeave} onStart={onStart} />;
export const SeaCountdown = ({ state }: { state: RoomViewState }) => <GameCountdown look={LOOK} state={state} />;
/** Over the backdrop, or over the running game. */
export const SeaNotice = ({ backdrop = false, title, text, action, secondaryAction }: { backdrop?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={LOOK} backdrop={backdrop} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const SeaResult = ({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) => <GameResult look={LOOK} ended={ended} onLeave={onLeave} />;
