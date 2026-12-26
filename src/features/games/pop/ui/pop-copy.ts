// The words of Đại Chiến Bóng Nước: its name, its one way to play, and what a set of questions is called.
import type { RoundCopy } from "@/features/games/ui/question-card";

export const POP_NAME = "Đại Chiến Bóng Nước";

/** STATION: the questions before every round of play. RESPAWN: the question of a player who was caught. */
export type PopRound = "STATION" | "RESPAWN";

export const POP_ROUND_COPY: RoundCopy<PopRound> = {
  STATION: { title: "Trạm tiếp sức", hint: "3 câu đúng đầu tiên, mỗi câu thêm 1 sức mạnh · đúng đủ 3 câu được thêm khiên" },
  RESPAWN: { title: "Bị nhốt trong bong bóng!", hint: "Trả lời đúng để thoát ra ngay và lấy lại 1 sức mạnh" },
};

/** The class always plays at tables: a maze needs rivals. */
export const POP_MODE = { name: "Theo bàn", group: "Bàn", hint: "Máy chia lớp thành các bàn 3-5 bạn, mỗi bàn một mê cung riêng. Điểm của ai nấy tính, xếp hạng chung cả lớp." };

export const POP_SCORE = { mine: "Bạn ghi được", unit: "điểm", top: "nhiều điểm nhất" };
