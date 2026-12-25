// The words and the look of Đảo Ẩn Số around the beach: waiting room, countdown, notices, result, and the teacher's screens.
import FlagIcon from "@mui/icons-material/Flag";
import KeyboardIcon from "@mui/icons-material/Keyboard";
import LooksThreeIcon from "@mui/icons-material/Looks3";
import QuizIcon from "@mui/icons-material/Quiz";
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

export const DIG_NAME = "Đảo Ẩn Số";
/** Above the TanStack devtools button, as the other games; notices go one above. */
export const DIG_STAGE_Z = 100001;

export const DIG_ROUND_COPY: RoundCopy<"SPADE"> = { SPADE: { title: "Lấy xẻng", hint: "Trả lời đúng được 3 xẻng" } };

/** The crab of the game, as a picture for the result and the teacher's screens. */
export function DigAvatar({ size }: { size: number; pose?: "idle" | "jump"; red?: boolean }) {
  return <Box component="img" src={logoUrl} alt="" aria-hidden sx={{ display: "block", flex: "none", height: size, width: size, borderRadius: "22%" }} />;
}

const LOOK: GameLook = {
  name: DIG_NAME,
  logo: logoUrl,
  // Quoted: a small SVG comes inlined as a data URI, which holds brackets and quotes.
  backdrop: `url("${backdropUrl}") 50% 50% / cover`,
  rules: [
    { icon: <QuizIcon />, text: "Trả lời đúng 1 câu được 3 xẻng. Mỗi lần đào tốn 1 xẻng." },
    { icon: <LooksThreeIcon />, text: "Con số trên ô đã đào cho biết có mấy con cua nấp ở 8 ô xung quanh." },
    { icon: <FlagIcon />, text: "Đoán ô nào có cua thì cắm cờ (chuột phải hoặc phím F) để khỏi đào nhầm." },
    { icon: <WarningAmberIcon />, text: "Đào trúng cua bị kẹp mất 50 điểm, nhưng vẫn chơi tiếp. Lần đào đầu của mỗi bãi luôn an toàn." },
    { icon: <KeyboardIcon />, text: "Bàn phím: mũi tên chọn ô, Space đào, F cắm cờ, Q lấy câu hỏi. Dọn sạch bãi được thưởng và sang bãi rộng hơn." },
  ],
  hero: <DigAvatar size={104} />,
  words: { hint: "Mỗi bạn đào một bãi cát riêng. Xếp hạng cả lớp theo điểm.", mine: "Bạn được", unit: "điểm", top: "điểm cao nhất" },
  overlayZ: DIG_STAGE_Z + 1,
};

export const DigLobby = ({ state, room, onLeave }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void }) => <GameLobby look={LOOK} state={state} room={room} onLeave={onLeave} />;
export const DigCountdown = ({ state }: { state: RoomViewState }) => <GameCountdown look={LOOK} state={state} />;
/** Over the island backdrop when `backdrop` is set, otherwise over the beach. */
export const DigNotice = ({ backdrop = false, title, text, action, secondaryAction }: { backdrop?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={LOOK} backdrop={backdrop} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const DigResult = ({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) => <GameResult look={LOOK} ended={ended} onLeave={onLeave} />;

export const DIG_HOST_GAME: HostGame = { name: DIG_NAME, logo: logoUrl, backdrop: backdropUrl, fieldName: "Các bãi cát", Avatar: DigAvatar };
/** The server reports the points as the score and the number of the beach where other games count lives. */
export const DIG_HOST_COPY: HostCopy = { unit: "điểm", top: "điểm cao nhất", now: "Điểm", best: "Điểm xếp hạng", lives: { label: "Bãi số" }, playing: "Đang đào" };
