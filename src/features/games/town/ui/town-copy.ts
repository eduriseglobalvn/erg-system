// The words of Phố Tri Thức: what a round of questions is called, and what just happened on the board.
import { TILES } from "@/features/games/town/engine/town-board";
import { RULES, type RoundKind, type TownEvent } from "@/features/games/town/engine/town-rules";
import type { RoundCopy } from "@/features/games/ui/question-card";

export const TOWN_NAME = "Phố Tri Thức";

export const TOWN_ROUND_COPY: RoundCopy<RoundKind> = {
  BUY: { title: "Mua ô đất", hint: "Trả lời đúng thì ô này là của bạn" },
  QUIZ: { title: "Giờ học", hint: `Mỗi câu đúng được ${RULES.quizPay} xu` },
  RESCUE: { title: "Học bổng", hint: `Hết xu rồi! Mỗi câu đúng được ${RULES.rescuePay} xu để chơi tiếp` },
};

export const TOWN_RULES = [
  "Bấm Đổ xúc xắc (hoặc phím Space) để đi. Ai cũng đi cùng lúc, không phải chờ lượt.",
  "Tới ô đất còn trống: trả lời đúng 1 câu để mua. Có đủ 3 ô cùng môn thì tiền thuê gấp đôi.",
  "Vào ô của bạn cùng bàn thì trả tiền thuê cho bạn ấy. Ghé ô của mình thì được thưởng.",
  `Qua Cổng trường, vào Thư viện hay Hội trường: trả lời 3 câu, mỗi câu đúng được ${RULES.quizPay} xu.`,
  "Hết xu thì phải bán ô đất. Hết cả ô đất thì trả lời câu hỏi để nhận học bổng. Ai nhiều tài sản nhất thắng.",
];

const tileName = (tile: number) => TILES[tile].name;

/** One line for the screen about what a roll or a round did. `nameOf` turns a player id into a name. */
export function describeEvent(event: TownEvent, nameOf: (id: string) => string): string {
  switch (event.type) {
    case "rent": return `Trả ${event.amount} xu tiền thuê ${tileName(event.tile)} cho ${nameOf(event.to)}`;
    case "income": return `Ghé ${tileName(event.tile)} của mình: +${event.amount} xu`;
    case "fee": return `${tileName(event.tile)}: −${event.amount} xu`;
    case "away": return `${tileName(event.tile)}: chủ đi vắng, không mất tiền thuê`;
    case "poor": return `Chưa đủ xu để mua ${tileName(event.tile)}`;
    case "bought": return `Đã mua ${tileName(event.tile)}!`;
    case "taken": return `${tileName(event.tile)} đã có bạn mua trước`;
    case "missed": return `Sai rồi, chưa mua được ${tileName(event.tile)}`;
    case "card": return event.card.text;
    case "bus": return "Lên xe buýt về Cổng trường";
    case "sold": return `Bán ${event.tiles.map(tileName).join(", ")} để trả nợ`;
    case "broke": return "Hết xu! Trả lời câu hỏi để nhận học bổng";
    case "paid": return event.round === "RESCUE" ? `Nhận học bổng ${event.amount} xu` : `Thưởng ${event.amount} xu`;
  }
}

/** The two ways to play, in the words of this game: a "team" of the room is a table that shares one board. */
export const TOWN_MODES = {
  SOLO: { name: "Chơi đơn", hint: "Mỗi bạn một bàn cờ riêng. Xếp hạng cả lớp theo tài sản." },
  TEAM: { name: "Chơi theo bàn", hint: "Máy xếp ngẫu nhiên mỗi bàn vài bạn chung một bàn cờ: mua ô, thu tiền thuê của nhau. Xếp hạng cả lớp theo tài sản." },
} as const;
