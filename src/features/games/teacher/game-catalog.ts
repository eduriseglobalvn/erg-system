import { blue, brown, cyan, deepOrange, green, indigo } from "@mui/material/colors";

import climbBackdrop from "@/features/games/climb/assets/snow/backdrop.webp";
import climbLogo from "@/features/games/assets/logos/climb.webp";
import digLogo from "@/features/games/assets/logos/dig.svg";
import digBackdrop from "@/features/games/dig/assets/backdrop.svg";
import hackLogo from "@/features/games/assets/logos/hack.webp";
import seaLogo from "@/features/games/assets/logos/sea.svg";
import swingLogo from "@/features/games/assets/logos/swing.webp";
import swingBackdrop from "@/features/games/swing/assets/dusk.webp";
import townLogo from "@/features/games/assets/logos/town.webp";
import popBackdrop from "@/features/games/assets/logos/pop-backdrop.svg";
import popLogo from "@/features/games/assets/logos/pop.svg";
import townBackdrop from "@/features/games/town/assets/backdrop.webp";
import type { GameType, RoomSummary } from "@/features/games/game-types";
import { HACK_GAME_DISPLAY_NAME, hk } from "@/features/games/hack/hack-tokens";
import seaBackdrop from "@/features/games/sea/assets/backdrop.svg";
import { SEA_NAME } from "@/features/games/sea/ui/sea-copy";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

export type CatalogGame = {
  name: string;
  logo: string;
  /** What stands behind the logo: CSS background. */
  stage: string;
  /** Buttons and picked lessons on the lesson screen; dark enough for white text. */
  accent: string;
  /** The logo is a whole scene with the name in it: it fills the card, with nothing behind it. */
  scene?: true;
  blurb: string;
  facts: readonly (readonly [label: string, value: string])[];
  note: string;
};

/** Fixed copy of every game a teacher can open, in the order of the picker. */
export const GAMES: Record<GameType, CatalogGame> = {
  CLIMB: {
    name: "Leo núi",
    logo: climbLogo,
    stage: `url(${climbBackdrop}) 50% 75% / cover`,
    accent: deepOrange[900],
    blurb: "Trả lời đúng để máy bắn đá đưa lên cao, né vật cản và leo tới đỉnh 100 m rồi sang màn mới.",
    facts: [["Cách chơi", "Đơn, đôi, đội"], ["Kỹ năng", "Trả lời và leo trèo"], ["Thời lượng hợp lý", "8-15 phút"], ["Màn", "Tuyết, sa mạc, rừng"]],
    note: "Bước sau: chọn bài và thời lượng. Chế độ chơi và màn đầu chọn ở phòng chờ.",
  },
  SWING: {
    name: "Vượt vách",
    logo: swingLogo,
    stage: `url(${swingBackdrop}) 50% 60% / cover`,
    accent: brown[600],
    blurb: "Chạm vào mỏm đá để chú khỉ phóng tới, leo từng mỏm lên cao. Vách cao mãi không hết, trượt tay là rơi.",
    facts: [["Cách chơi", "Đơn, đội"], ["Kỹ năng", "Trả lời và canh nhịp lấy đà"], ["Thời lượng hợp lý", "8-15 phút"], ["Vách", "Cao vô hạn, khó dần"]],
    note: "Bước sau: chọn bài và thời lượng. Chế độ chơi chọn ở phòng chờ.",
  },
  TOWN: {
    name: "Phố Tri Thức",
    logo: townLogo,
    stage: `url(${townBackdrop}) 50% 50% / cover`,
    accent: green[800],
    scene: true,
    blurb: "Mỗi bàn 3-4 bạn đi lần lượt quanh sân trường cùng PET: trả lời đúng để mua ô, đấu giá, nâng cấp và thu tiền thuê. Ai nhiều tài sản nhất thắng.",
    facts: [["Cách chơi", "Theo bàn 3-4 bạn, đi lần lượt"], ["Kỹ năng", "Trả lời và tính toán"], ["Thời lượng hợp lý", "15 phút"], ["Bàn cờ", "3D, có bản 2D cho máy yếu"]],
    note: "Bước sau: chọn bài và thời lượng. Số bạn mỗi bàn chọn ở phòng chờ.",
  },
  DIG: {
    name: "Vượt Bãi Mìn",
    logo: digLogo,
    stage: `url("${digBackdrop}") 50% 50% / cover`,
    accent: cyan[900],
    blurb: "Cả lớp đua qua bãi mìn 3D tới rương kho báu. Con số dưới chân cho biết có mấy quả mìn sát bên; đạp mìn là nổ, văng về trại. Trả lời đúng để lấy máy dò mìn.",
    facts: [["Cách chơi", "Cả lớp đua trên cùng một bãi"], ["Kỹ năng", "Trả lời và suy luận"], ["Thời lượng hợp lý", "8-15 phút"], ["Bàn chơi", "3D, có bản 2D cho máy yếu"]],
    note: "Bước sau: chọn bài và thời lượng. Trò này chơi trên máy tính, bằng chuột hoặc bàn phím.",
  },
  POP: {
    name: "Đại Chiến Bóng Nước",
    logo: popLogo,
    stage: `url("${popBackdrop}") 50% 50% / cover`,
    accent: blue[800],
    blurb: "Mỗi bàn một mê cung: thả bóng nước để phá hòm, nhặt đồ và nhốt đối thủ vào bong bóng. Bị nhốt thì trả lời đúng để thoát, mở hòm vàng thì trả lời đúng để mạnh lên.",
    facts: [["Cách chơi", "Theo bàn 3-5 bạn"], ["Kỹ năng", "Trả lời và phản xạ"], ["Thời lượng hợp lý", "8-15 phút"], ["Mê cung", "3D, có bản 2D cho máy yếu"]],
    note: "Bước sau: chọn bài và thời lượng. Số bạn mỗi bàn chọn ở phòng chờ. Trò này chơi trên máy tính, bằng bàn phím.",
  },
  SEA: {
    name: SEA_NAME,
    logo: seaLogo,
    stage: `url("${seaBackdrop}") 50% 50% / cover`,
    accent: indigo[800],
    blurb: "Mỗi bạn tự xếp và giấu một đội tàu trên biển của mình. Trả lời đúng để có đạn, gọi ô bắn vào biển đối thủ và hạ cả đội tàu.",
    facts: [["Cách chơi", "Phòng 2-5 bạn, mạnh ai nấy bắn"], ["Kỹ năng", "Trả lời và suy đoán"], ["Thời lượng hợp lý", "8-15 phút"], ["Mặt biển", "3D, có bản 2D cho máy yếu"]],
    note: "Bước sau: chọn bài và thời lượng. Số bạn mỗi phòng chọn ở phòng chờ. Trò này chơi trên máy tính.",
  },
  HACK: {
    name: HACK_GAME_DISPLAY_NAME,
    logo: hackLogo,
    stage: `linear-gradient(${hk.color.panel}, ${hk.color.bg})`,
    accent: green[900],
    blurb: "Trả lời đúng để mở ô bí mật, gom điểm vào két sắt và đoán mật mã để đột nhập két của bạn khác.",
    facts: [["Độ khó làm quen", "Dễ"], ["Kỹ năng / may rủi", "50 / 50"], ["Thời lượng hợp lý", "8-10 phút"], ["Người chơi", "2-60"]],
    note: "Bước sau: chọn bài, thời lượng và luật riêng của trò.",
  },
};
export const GAME_TYPES = Object.keys(GAMES) as GameType[];

/** Name of the game of a room; one this build does not know yet keeps its code. */
export const gameName = (type: GameType) => GAMES[type]?.name ?? type;

/** A new room with the same game, quiz and class. */
export function newGameHref(room: Pick<RoomSummary, "gameType" | "quizId" | "quizIds" | "classId">) {
  const quizId = room.quizIds?.join(",") || room.quizId;
  return `${teacherPath("/games/new")}?${new URLSearchParams({ quizId, classId: room.classId, game: room.gameType }).toString()}`;
}
