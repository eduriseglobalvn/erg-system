// The words of Phố Tri Thức: why the table is asked a question, and what just happened on the board.
import { CARDS, TILES } from "@/features/games/town/engine/town-board";
import type { BellKind, Purpose, TownEvent } from "@/features/games/town/engine/town-table";
import type { RoundCopy } from "@/features/games/ui/question-card";

export const TOWN_NAME = "Phố Tri Thức";

/** Said to the player whose turn it is; the mates of the table read TOWN_MATE_HINT. */
export const TOWN_ASK_COPY: RoundCopy<Purpose> = {
  BUY: { title: "Mua ô đất", hint: "Đúng thì được chọn mua ô này và xây gì trên đó. Sai thì cả bàn đấu giá." },
  RENT: { title: "Tiền thuê", hint: "Đúng thì bớt 5-10% tiền thuê và được ngỏ ý mua lại ô này." },
  UPGRADE: { title: "Nâng cấp nhà", hint: "Đúng thì được thưởng và được xây cao thêm trên ô của bạn." },
  FEE: { title: "Ô nộp phí", hint: "Đúng thì khỏi nộp." },
  DUEL: { title: "Sân khấu đối đầu", hint: "Chỉ một bạn đúng thì bạn ấy thắng 100 xu của bạn kia." },
  BONUS: { title: "Câu thưởng", hint: "Đúng thì được thưởng xu." },
};
export const TOWN_MATE_HINT = "Trả lời đúng thì PET của bạn được thêm 1 năng lượng.";

export const TOWN_RULES = [
  "Mỗi bàn 3-4 bạn, đi lần lượt. Tới lượt thì bấm Đổ xúc xắc (hoặc phím Space); đổ đôi được đi thêm lượt.",
  "Tới ô nào cả bàn cùng trả lời 1 câu. Bạn đang đi đúng thì được chọn mua ô và xây Quầy, Lớp học hay Toà nhà; sai thì ô đem đấu giá.",
  "Ghé ô bạn khác phải trả tiền thuê theo công trình. Đúng thì bớt 5-10% và có thể mua lại ô đó. Ghé ô mình, đúng thì xây cao thêm.",
  "Trả lời đúng nạp năng lượng cho PET: đổ lại, nhích thêm vài ô, hoặc bật khiên. Hết giờ, ai nhiều tài sản nhất thắng.",
];

export const BELLS: Record<BellKind, { name: string; hint: string }> = {
  GOLD: { name: "Giờ vàng", hint: "Lương qua Cổng trường và câu thưởng gấp đôi" },
  MARKET: { name: "Chợ phiên", hint: "Xây cao thêm giảm nửa giá" },
  ORAL: { name: "Kiểm tra miệng", hint: "Ai trả lời sai mất 30 xu" },
};

export const LEVELS = ["", "Quầy", "Lớp học", "Toà nhà"] as const;

const tileName = (tile: unknown) => TILES[Number(tile)]?.name ?? "ô đất";

/** One line about something that happened at the table, or null for what the board itself shows (dice, steps). */
export function describeEvent(event: TownEvent, nameOf: (id: string) => string): string | null {
  const who = nameOf(String(event.by));
  const amount = `${Number(event.amount ?? event.price ?? 0)} xu`;
  switch (event.type) {
    case "salary": return `${who} qua Cổng trường: +${amount}`;
    case "flew": return `${who} đi xe buýt nhanh tới ${tileName(event.to)}`;
    case "card": return `${who} mở hộp: ${CARDS[Number(event.card)] ?? ""}`;
    case "detained": return `${who} bị giám thị gọi về phòng: lượt sau phải đổ đôi mới đi`;
    case "stayed": return `${who} không đổ được đôi, ngồi lại phòng giám thị`;
    case "freed": return `${who} đổ đôi, ra khỏi phòng giám thị`;
    case "canteen": return `${who} ghé Căng tin: PET đầy năng lượng`;
    case "bought": return `${who} mua ${tileName(event.tile)}, xây ${LEVELS[Number(event.level)] ?? "Quầy"}: ${amount}`;
    case "taken": return `${who} mua lại ${tileName(event.tile)} của ${nameOf(String(event.from))} với ${amount}`;
    case "nobuy": return `${who} không mua ${tileName(event.tile)}: đấu giá!`;
    case "auctioned": return `${who} thắng đấu giá ${tileName(event.tile)} với ${amount}`;
    case "unsold": return `${tileName(event.tile)} không ai mua`;
    case "rent": return `${who} trả ${nameOf(String(event.to))} ${amount} tiền thuê ${tileName(event.tile)}${Number(event.off) > 0 ? ` (đúng nên bớt ${Number(event.off)}%)` : ""}`;
    case "shielded": return `Khiên của ${who} chặn tiền thuê ${tileName(event.tile)}`;
    case "ownerBonus": return `${who} là chủ ô, trả lời đúng: +${amount}`;
    case "upgraded": return `${who} nâng ${tileName(event.tile)} lên ${LEVELS[Number(event.level)] ?? "cấp mới"}`;
    case "feeFree": return `${who} trả lời đúng nên khỏi nộp phí`;
    case "fee": return `${who} nộp phí ${amount}`;
    case "duel": return event.winner ? `Sân khấu: ${nameOf(String(event.winner))} thắng ${amount}` : "Sân khấu: hoà, không ai mất xu";
    case "bonus": return `${who} được thưởng ${amount}`;
    case "oral": return `Kiểm tra miệng: ${(Array.isArray(event.ids) ? event.ids : []).map((id) => nameOf(String(id))).join(", ")} mất ${amount}`;
    case "sold": return `${who} hết xu, phải bán ${Number(event.level) > 0 ? "một cấp của " : ""}${tileName(event.tile)}`;
    case "relief": return `${who} nhận học bổng ${amount} để chơi tiếp`;
    case "bell": return `Chuông reo: ${BELLS[event.kind as BellKind]?.name ?? ""}!`;
    default: return null;
  }
}

/** The one way to play, in the words of this game: a "team" of the room is a table that shares one board. */
export const TOWN_MODES = {
  TEAM: { name: "Chơi theo bàn", hint: "Máy xếp ngẫu nhiên mỗi bàn 3-4 bạn chung một bàn cờ, đi lần lượt. Xếp hạng cả lớp theo tài sản." },
} as const;

/** Title and hint of the table's question for one player: what their own answer is worth. */
export function askCopy(purpose: Purpose, tile: number, role: "active" | "owner" | "rival" | "mate", activeName: string): RoundCopy<Purpose> {
  const hint = {
    active: TOWN_ASK_COPY[purpose].hint,
    owner: "Bạn là chủ ô này: trả lời đúng được thưởng 30 xu.",
    rival: "Bạn bị thách đấu: chỉ mình bạn đúng thì bạn thắng 100 xu.",
    mate: `Lượt của ${activeName}. ${TOWN_MATE_HINT}`,
  }[role];
  return { ...TOWN_ASK_COPY, [purpose]: { title: `${TOWN_ASK_COPY[purpose].title} · ${tileName(tile)}`, hint } };
}

/**
 * What a refusal of the server says to the player. An empty line is said to nobody: two players pressed at the same
 * moment and this one came second, which the board already shows.
 */
export const TOWN_REFUSALS: Record<string, string> = {
  BAD_BID: "Có bạn vừa trả cao hơn, hoặc bạn không đủ xu.",
  NO_ENERGY: "PET chưa đủ năng lượng.",
  NO_MONEY: "Bạn chưa đủ xu.",
  BAD_MOVE: "Không đi được như vậy.",
  NOT_YOUR_TURN: "",
  NO_AUCTION: "",
  NOT_CURRENT_QUESTION: "",
  BAD_UPGRADE: "",
  NO_TABLE: "",
};
