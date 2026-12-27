// Everything a student sees around the climb: waiting, countdown, paused, offline and the result.
import FavoriteIcon from "@mui/icons-material/Favorite";
import FlagIcon from "@mui/icons-material/Flag";
import KeyboardIcon from "@mui/icons-material/Keyboard";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";

import logoUrl from "@/features/games/assets/logos/climb.webp";
import type { MapId } from "@/features/games/climb/engine/climb-level";
import { artUrl } from "@/features/games/climb/engine/climb-skins";
import { ClimbHero } from "@/features/games/climb/student/climb-hero";
import { Knight } from "@/features/games/climb/teacher/knight";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import { GameCountdown, GameLobby, GameNotice, GameResult, type GameLook, type NoticeAction } from "@/features/games/ui/game-screens";

const RULES = [
  { icon: <KeyboardIcon />, text: "← → để chạy, Space để nhảy, bấm thêm lần nữa để nhảy hai lần. Trên điện thoại dùng các nút trên màn hình." },
  { icon: <RocketLaunchIcon />, text: "Trả lời đúng càng nhiều, máy bắn đá bắn bạn càng cao. Sai hết thì làm lại, đúng ít nhất 1 câu mới được đi tiếp." },
  { icon: <FavoriteIcon />, text: "Đụng vật cản mất 1 tim. Hết 3 tim thì trả lời 3 câu: đúng mấy câu hồi bấy nhiêu tim." },
  { icon: <FlagIcon />, text: "Tới đỉnh 100 m là sang màn mới, số mét cộng dồn." },
];
const HERO = <Knight size={112} pose="jump" />;

const look = (map?: MapId): GameLook => ({ name: "Leo núi", logo: logoUrl, backdrop: map ? `url(${artUrl(map, "backdrop")}) 50% 70% / cover` : "none", rules: RULES, hero: HERO });

export const ClimbLobby = ({ state, room, map, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; map: MapId; onLeave: () => void; onStart?: () => void }) => <GameLobby look={{ ...look(map), hero: <ClimbHero /> }} state={state} room={room} onLeave={onLeave} onStart={onStart} />;
export const ClimbCountdown = ({ state, map }: { state: RoomViewState; map: MapId }) => <GameCountdown look={look(map)} state={state} />;
/** Over the map's backdrop when `map` is given, otherwise over the running game. */
export const ClimbNotice = ({ map, title, text, action, secondaryAction }: { map?: MapId; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={look(map)} backdrop={Boolean(map)} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const ClimbResult = ({ ended, map, onLeave }: { ended: RoomEndedData; map: MapId; onLeave: () => void }) => <GameResult look={look(map)} ended={ended} onLeave={onLeave} />;
