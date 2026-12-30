// The words of Đại Chiến Bóng Nước: its name, its rules as a student reads them, and what a question is called.
import type { PopItem } from "@/features/games/pop/engine/pop-model";
import type { RoundCopy } from "@/features/games/ui/question-card";

export const POP_NAME = "Đại Chiến Bóng Nước";

/** The whole game in four lines, on the waiting screen. */
export const POP_RULES = [
  "Phím mũi tên hoặc W A S D để đi, phím Space để thả bóng nước. Thả xong chạy ra ngay: 2 giây sau nước bắn hình chữ thập vào các ô đang nhấp nháy xanh.",
  "Nước phá hòm gỗ, hòm rơi ra đồ tăng sức mạnh và sao (+10 điểm). Nhốt được bạn khác vào bong bóng: +50 điểm.",
  "Bị nhốt thì trả lời 1 câu: đúng là thoát ra ngay, bị bạn khác nhốt thì còn được +30 điểm. Sai hoặc quá 30 giây thì ướt sũng: về góc sân, mất 1 sức mạnh.",
  "Hòm vàng có dấu ?: đi vào nó để trả lời 1 câu, đúng được +30 điểm và 1 sức mạnh. 15 giây cuối mỗi hiệp có mưa bóng nước. Hiệp mới: bản đồ mới, ai cũng về sức mạnh ban đầu, điểm thì cộng dồn.",
] as const;

/** The same, short enough to read in the seconds before a round. */
export const POP_RULES_SHORT = [
  "Space thả bóng nước, rồi chạy khỏi ô nhấp nháy xanh",
  "Nhốt bạn khác vào bong bóng: +50 điểm",
  "Bị bạn nhốt: trả lời đúng để thoát, +30 điểm",
  "Hòm vàng ?: đi vào, trả lời đúng lấy sức mạnh",
] as const;

/** RESPAWN: the question of a player in a bubble. CHEST: the question of a golden chest. */
export type PopRound = "RESPAWN" | "CHEST";

export const POP_ROUND_COPY: RoundCopy<PopRound> = {
  RESPAWN: { title: "Bị nhốt trong bong bóng!", hint: "Đúng: thoát ra ngay (bị bạn khác nhốt thì +30 điểm) · Sai: ướt sũng, về góc sân, mất 1 sức mạnh" },
  CHEST: { title: "Hòm vàng", hint: "Đúng: +30 điểm và 1 sức mạnh · Không ai nhốt được bạn trong lúc trả lời" },
};

/** What a crate or a chest gives, as the player is told. */
export const POP_ITEM_NAME: Record<PopItem, string> = { MORE: "thêm 1 bóng nước", REACH: "tầm nước dài thêm 1 ô", FAST: "chạy nhanh hơn", STAR: "1 sao" };

/** The class always plays at tables: a maze needs rivals. */
export const POP_MODE = { name: "Theo bàn", group: "Bàn", hint: "Máy chia lớp thành các bàn 3-5 bạn, mỗi bàn một mê cung riêng. Điểm của ai nấy tính, xếp hạng chung cả lớp." };

export const POP_SCORE = { mine: "Bạn ghi được", unit: "điểm", top: "nhiều điểm nhất" };
