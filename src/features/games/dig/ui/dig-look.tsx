// The words and the look of Đảo Ẩn Số around the beach: waiting room, countdown, notices, result, and the teacher's screens.
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import KeyboardIcon from "@mui/icons-material/Keyboard";
import LooksThreeIcon from "@mui/icons-material/Looks3";
import QuizIcon from "@mui/icons-material/Quiz";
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

export const DIG_NAME = "Đảo Ẩn Số";
/** Above the TanStack devtools button, as the other games; notices go one above. */
export const DIG_STAGE_Z = 100001;

export const DIG_ROUND_COPY: RoundCopy<"SPADE"> = { SPADE: { title: "Lấy lượt dời", hint: "Trả lời đúng được 3 lượt dời cua" } };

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
    { icon: <LooksThreeIcon />, text: "Mỗi ô số muốn có đúng bấy nhiêu con cua nằm ở 8 ô kề nó. Dòng nhỏ bên dưới cho biết đang có mấy con." },
    { icon: <OpenWithIcon />, text: "Bấm một con cua để nhấc lên, bấm một ô cát trống để đặt xuống. Cua không đứng lên ô số." },
    { icon: <QuizIcon />, text: "Vào trận chưa có lượt dời nào: trả lời đúng 1 câu được 3 lượt, mỗi lần dời cua tốn 1 lượt." },
    { icon: <EmojiEventsIcon />, text: "Mỗi số đang khớp được 10 điểm, hết khớp thì mất 10 điểm đó. Khớp hết mọi số được thưởng lớn và sang bãi rộng hơn." },
    { icon: <KeyboardIcon />, text: "Bàn phím: mũi tên chọn ô, Space nhấc cua lên hoặc đặt xuống, Esc trả cua về chỗ, Q lấy câu hỏi." },
  ],
  hero: <DigAvatar size={104} />,
  mode: { name: "Đơn", hint: "Mỗi bạn xếp cua trên một bãi cát riêng. Xếp hạng cả lớp theo điểm.", group: "Nhóm" },
  score: { mine: "Bạn được", unit: "điểm", top: "điểm cao nhất" },
  overlayZ: DIG_STAGE_Z + 1,
};

export const DigLobby = ({ state, room, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) => <GameLobby look={LOOK} state={state} room={room} onLeave={onLeave} onStart={onStart} />;
export const DigCountdown = ({ state }: { state: RoomViewState }) => <GameCountdown look={LOOK} state={state} />;
/** Over the island backdrop when `backdrop` is set, otherwise over the beach. */
export const DigNotice = ({ backdrop = false, title, text, action, secondaryAction }: { backdrop?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={LOOK} backdrop={backdrop} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const DigResult = ({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) => <GameResult look={LOOK} ended={ended} onLeave={onLeave} />;

export const DIG_HOST_GAME: HostGame = { name: DIG_NAME, logo: logoUrl, backdrop: backdropUrl, fieldName: "Các bãi cát", Avatar: DigAvatar };
/** The server reports the points as the score and the number of the beach where other games count lives. */
export const DIG_HOST_COPY: HostCopy = { unit: "điểm", top: "điểm cao nhất", now: "Điểm", best: "Điểm xếp hạng", lives: { label: "Bãi số" }, playing: "Đang xếp cua" };
