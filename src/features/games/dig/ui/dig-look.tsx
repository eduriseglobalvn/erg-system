// The words and the look of Dò Mìn Ngược around the board: waiting room, countdown, notices, result, and the teacher's screens.
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import KeyIcon from "@mui/icons-material/Key";
import KeyboardIcon from "@mui/icons-material/Keyboard";
import LooksThreeIcon from "@mui/icons-material/Looks3";
import OpenWithIcon from "@mui/icons-material/OpenWith";
import Box from "@mui/material/Box";

import logoUrl from "@/features/games/assets/logos/dig.svg";
import backdropUrl from "@/features/games/dig/assets/backdrop.svg";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import type { HostCopy } from "@/features/games/teacher/host/host-room";
import type { HostGame } from "@/features/games/teacher/host/host-ui";
import { GameCountdown, GameLobby, GameNotice, GameResult, type GameLook, type NoticeAction } from "@/features/games/ui/game-screens";
import type { RoundCopy } from "@/features/games/ui/question-card";

export const DIG_NAME = "Dò Mìn Ngược";
/** The whole rule, in one line, as every screen says it. */
export const DIG_GOAL = "Dời mìn để mọi con số đều là 1";
/** Above the TanStack devtools button, as the other games; notices go one above. */
export const DIG_STAGE_Z = 100001;

export const DIG_ROUND_COPY: RoundCopy<"UNLOCK"> = { UNLOCK: { title: "Lấy chìa khoá", hint: "Trả lời đúng được 1 chìa khoá" } };

/** The mine of the game, as a picture for the result and the teacher's screens. */
export function DigAvatar({ size }: { size: number; pose?: "idle" | "jump"; red?: boolean }) {
  return <Box component="img" src={logoUrl} alt="" aria-hidden sx={{ display: "block", flex: "none", height: size, width: size, borderRadius: "22%" }} />;
}

const LOOK: GameLook = {
  name: DIG_NAME,
  logo: logoUrl,
  // Quoted: a small SVG comes inlined as a data URI, which holds brackets and quotes.
  backdrop: `url("${backdropUrl}") 50% 50% / cover`,
  rules: [
    { icon: <LooksThreeIcon />, text: "Mỗi ô hiện số quả mìn nằm sát nó (cả 8 ô xung quanh). Số 1 là đúng, số 2 trở lên là còn sai." },
    { icon: <OpenWithIcon />, text: "Bấm một quả mìn để nhấc lên, bấm ô muốn đặt xuống. Dời bao nhiêu lần cũng được, không mất gì." },
    { icon: <EmojiEventsIcon />, text: "Khi mọi con số đều là 1 thì xong màn: được 100 điểm, làm ít bước được thưởng thêm tới 50 điểm." },
    { icon: <KeyIcon />, text: "Trả lời đúng 1 câu được 1 chìa khoá. Chìa khoá mở màn kế tiếp, hoặc đổi lấy một gợi ý khi bí." },
    { icon: <KeyboardIcon />, text: "Bàn phím: mũi tên chọn ô, Space nhấc mìn lên hoặc đặt xuống, Esc trả mìn về chỗ, H xin gợi ý." },
  ],
  hero: <DigAvatar size={104} />,
  mode: { name: "Đơn", hint: "Cả lớp chơi cùng những màn giống nhau, mỗi bạn một bàn. Xếp hạng theo điểm.", group: "Nhóm" },
  score: { mine: "Bạn được", unit: "điểm", top: "điểm cao nhất" },
  overlayZ: DIG_STAGE_Z + 1,
};

export const DigLobby = ({ state, room, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) => <GameLobby look={LOOK} state={state} room={room} onLeave={onLeave} onStart={onStart} />;
export const DigCountdown = ({ state }: { state: RoomViewState }) => <GameCountdown look={LOOK} state={state} />;
/** Over the backdrop when `backdrop` is set, otherwise over the board. */
export const DigNotice = ({ backdrop = false, title, text, action, secondaryAction }: { backdrop?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={LOOK} backdrop={backdrop} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const DigResult = ({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) => <GameResult look={LOOK} ended={ended} onLeave={onLeave} />;

export const DIG_HOST_GAME: HostGame = { name: DIG_NAME, logo: logoUrl, backdrop: backdropUrl, fieldName: "Các bàn mìn", Avatar: DigAvatar };
/** The server reports the points as the score and the number of the board where other games count lives. */
export const DIG_HOST_COPY: HostCopy = { unit: "điểm", top: "điểm cao nhất", now: "Điểm", best: "Điểm xếp hạng", lives: { label: "Màn số" }, playing: "Đang dời mìn" };
