// The words and the look of Vượt Bãi Mìn around the field: waiting room, countdown, notices, result, and the teacher's screens.
import DirectionsRunIcon from "@mui/icons-material/DirectionsRun";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import KeyboardIcon from "@mui/icons-material/Keyboard";
import LooksThreeIcon from "@mui/icons-material/Looks3";
import RadarIcon from "@mui/icons-material/Radar";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import Box from "@mui/material/Box";

import logoUrl from "@/features/games/assets/logos/dig.svg";
import backdropUrl from "@/features/games/dig/assets/backdrop.svg";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import type { HostCopy } from "@/features/games/teacher/host/host-room";
import type { HostGame } from "@/features/games/teacher/host/host-ui";
import { GameCountdown, GameLobby, GameNotice, GameResult, type GameLook, type NoticeAction } from "@/features/games/ui/game-screens";
import type { RoundCopy } from "@/features/games/ui/question-card";

export const DIG_NAME = "Vượt Bãi Mìn";
/** The whole game, in one line, as every screen says it. */
export const DIG_GOAL = "Chạy tới rương kho báu, đừng đạp mìn!";
/** Above the TanStack devtools button, as the other games; notices go one above. */
export const DIG_STAGE_Z = 100001;

export const DIG_ROUND_COPY: RoundCopy<"SCAN"> = { SCAN: { title: "Lấy máy dò", hint: "Trả lời đúng được 1 máy dò mìn" } };

/** The badge of the game, as a picture for the result and the teacher's screens. */
export function DigAvatar({ size }: { size: number; pose?: "idle" | "jump"; red?: boolean }) {
  return <Box component="img" src={logoUrl} alt="" aria-hidden sx={{ display: "block", flex: "none", height: size, width: size, borderRadius: "22%" }} />;
}

const LOOK: GameLook = {
  name: DIG_NAME,
  logo: logoUrl,
  // Quoted: a small SVG comes inlined as a data URI, which holds brackets and quotes.
  backdrop: `url("${backdropUrl}") 50% 50% / cover`,
  rules: [
    { icon: <DirectionsRunIcon />, text: "Chạy từng ô từ bờ tới rương kho báu ở cuối bãi. Mìn nằm giấu dưới cỏ." },
    { icon: <LooksThreeIcon />, text: "Ô bạn đã đứng hiện một con số: có bấy nhiêu quả mìn nằm sát ô đó (cả 8 ô xung quanh). Số 0 là an toàn mọi phía." },
    { icon: <WarningAmberIcon />, text: "Đạp trúng mìn là nổ tung, văng về trại gần nhất (hàng đá xám không có mìn). Không bị trừ điểm, quả mìn đó được cắm cờ." },
    { icon: <RadarIcon />, text: "Trả lời đúng 1 câu được 1 máy dò: soi hết mìn trong 2 ô quanh bạn. Sau mỗi lần nổ sẽ có một câu hỏi." },
    { icon: <EmojiEventsIcon />, text: "Mở rương được 100 điểm; ai tới trước được thưởng nhiều hơn, không nổ lần nào được thêm 30 điểm. Rồi sang bãi khó hơn." },
    { icon: <KeyboardIcon />, text: "Bàn phím: mũi tên để đi, Space để dùng máy dò. Hoặc bấm chuột vào ô sáng cạnh bạn." },
  ],
  hero: <DigAvatar size={104} />,
  mode: { name: "Đơn", hint: "Cả lớp đua trên cùng một bãi mìn và thấy nhau đang chạy. Xếp hạng theo điểm.", group: "Nhóm" },
  score: { mine: "Bạn được", unit: "điểm", top: "điểm cao nhất" },
  overlayZ: DIG_STAGE_Z + 1,
};

export const DigLobby = ({ state, room, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) => <GameLobby look={LOOK} state={state} room={room} onLeave={onLeave} onStart={onStart} />;
export const DigCountdown = ({ state }: { state: RoomViewState }) => <GameCountdown look={LOOK} state={state} />;
/** Over the backdrop when `backdrop` is set, otherwise over the board. */
export const DigNotice = ({ backdrop = false, title, text, action, secondaryAction }: { backdrop?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={LOOK} backdrop={backdrop} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const DigResult = ({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) => <GameResult look={LOOK} ended={ended} onLeave={onLeave} />;

export const DIG_HOST_GAME: HostGame = { name: DIG_NAME, logo: logoUrl, backdrop: backdropUrl, fieldName: "Bãi mìn", Avatar: DigAvatar };
/** The server reports the points as the score and the number of the field where other games count lives. */
export const DIG_HOST_COPY: HostCopy = { unit: "điểm", top: "điểm cao nhất", now: "Điểm", best: "Điểm xếp hạng", lives: { label: "Bãi số" }, playing: "Đang vượt bãi mìn" };
