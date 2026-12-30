// The words of Phố Tri Thức: why a player is asked a question, and what just happened on the board.
import { CARDS, GROUPS, HAND_CARDS, SEAT_COLORS, TILES, type GroupId, type HandCard } from "@/features/games/town/engine/town-board";
import { DETENTION_ROUNDS, FREE_STREAK, WRONGS_TO_DETENTION, type Ask, type BellKind, type Purpose, type TownEvent } from "@/features/games/town/engine/town-table";
import type { RoundCopy } from "@/features/games/ui/question-card";

export const TOWN_NAME = "Phố Tri Thức";

const ASK_COPY: RoundCopy<Purpose> = {
  BUY: { title: "Mua ô đất", hint: "Đúng thì được mua ô này và chọn xây gì trên đó." },
  RENT: { title: "Tiền thuê", hint: "Đúng thì bớt 5-10% tiền thuê và được ngỏ ý mua lại ô này." },
  UPGRADE: { title: "Nâng cấp nhà", hint: "Đúng thì được thưởng và được xây cao thêm trên ô của bạn." },
  FEE: { title: "Ô nộp phí", hint: "Đúng thì khỏi nộp." },
  DUEL: { title: "Sân khấu đối đầu", hint: "Đúng thì bạn thắng 100 xu của bạn kia." },
  BONUS: { title: "Câu thưởng", hint: "Đúng thì được thưởng xu." },
  JAIL: { title: "Phòng giám thị", hint: `Đúng ${FREE_STREAK} câu liền thì được ra. Sai một câu là đếm lại từ đầu.` },
};

export const TOWN_RULES = [
  "Mỗi bàn 3-4 bạn chơi theo vòng: cả bàn cùng đổ, cùng đi, mỗi bạn trả lời câu của ô mình, rồi sang vòng mới. Một vòng khoảng 30 giây.",
  "Ô trống: đúng thì mua và xây. Ô bạn khác: trả tiền thuê, đúng thì bớt và có thể mua lại. Ô của mình: đúng thì xây cao thêm.",
  "Hai bạn tới cùng một ô: ai đúng và nhanh hơn thì được mua, hoặc lấy 100 xu của bạn kia.",
  "Đủ cả nhóm màu thì tiền thuê gấp đôi và mới xây được Toà nhà. Bạn đổi đất với bạn cùng bàn được.",
  `Phòng giám thị: vào khi tới ô Giám thị gọi, bị bạn dùng thẻ, hoặc sai ${WRONGS_TO_DETENTION} câu liền. Ra khi đúng ${FREE_STREAK} câu liền hoặc nộp 20% tài sản.`,
  "Hộp bí ẩn cho thẻ giữ trên tay. 3 phút cuối mọi tiền thuê gấp đôi. Hết giờ, ai nhiều tài sản nhất thắng.",
];

export const BELLS: Record<BellKind, { name: string; hint: string }> = {
  GOLD: { name: "Giờ vàng ×2", hint: "Lương qua Cổng trường và câu thưởng gấp đôi" },
  MARKET: { name: "Chợ phiên", hint: "Xây cao thêm giảm nửa giá" },
  ORAL: { name: "Kiểm tra miệng", hint: "Ai trả lời sai mất 30 xu" },
};

export const LEVELS = ["", "Quầy", "Lớp học", "Toà nhà"] as const;

export const HAND: Record<HandCard, { name: string; short: string; text: string; icon: string; color: string }> = {
  SUMMON: { name: "Mời lên giám thị", short: "Bắt 1 bạn vào phòng", text: "Chọn một bạn vào phòng giám thị ngay vòng này.", icon: "🔔", color: SEAT_COLORS[0] },
  PARDON: { name: "Giấy miễn phạt", short: "Tự dùng khi bị gọi", text: "Tự dùng khi bạn bị gọi lên phòng giám thị.", icon: "🛡️", color: SEAT_COLORS[3] },
  COLLECT: { name: "Thu hộ", short: "Lấy tiền thuê của 1 bạn", text: "Vòng này tiền thuê trả cho bạn được chọn sẽ về tay bạn.", icon: "💰", color: SEAT_COLORS[5] },
  SWAP: { name: "Đổi chỗ", short: "Đổi vị trí với 1 bạn", text: "Đổi vị trí với một bạn khác trước khi đổ.", icon: "🔄", color: SEAT_COLORS[4] },
};

const tileName = (tile: unknown) => TILES[Number(tile)]?.name ?? "ô đất";
const ids = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);
const DETAINED: Record<string, string> = { SUMMON: "bị mời lên phòng giám thị", WRONG: `sai ${WRONGS_TO_DETENTION} câu liền nên vào phòng giám thị`, RECESS: "bị giám thị gọi về phòng" };
const FREED: Record<string, string> = { ANSWERS: `đúng ${FREE_STREAK} câu liền, được ra khỏi phòng giám thị`, TIME: `ở đủ ${DETENTION_ROUNDS} vòng, được ra khỏi phòng giám thị` };

/**
 * What happened, without the name of who it happened to (`by`, null for the whole table); null for what the board
 * itself shows (dice, steps) and for what another event already says.
 */
export function tellEvent(event: TownEvent, nameOf: (id: string) => string): { by: string | null; text: string } | null {
  const amount = `${Number(event.amount ?? event.price ?? 0).toLocaleString("vi-VN")} xu`;
  const tile = tileName(event.tile);
  const to = nameOf(String(event.to));
  const own = (text: string | undefined) => (text ? { by: String(event.by), text } : null);
  const table = (text: string) => ({ by: null, text });
  switch (event.type) {
    case "salary": return own(`qua Cổng trường: +${amount}`);
    case "flew": return own(`đi xe buýt nhanh tới ${tileName(event.to)}`);
    case "card": {
      const card = Number(event.card);
      const kept = HAND_CARDS[card - CARDS.length];
      return own(kept ? `rút được thẻ ${HAND[kept].name}` : `mở hộp: ${CARDS[card] ?? ""}`);
    }
    case "visit": return own("ghé phòng giám thị: PET đầy năng lượng");
    case "detained": return own(DETAINED[String(event.why)]);
    case "pardoned": return own("dùng Giấy miễn phạt, không phải lên phòng giám thị");
    // Who pays is told by "bail".
    case "freed": return own(FREED[String(event.how)]);
    case "bail": return own(`nộp ${amount} để ra khỏi phòng giám thị`);
    case "played": return own(`dùng thẻ ${HAND[event.card as HandCard]?.name ?? ""} với ${to}`);
    case "race": return event.winner ? { by: String(event.winner), text: `nhanh nhất, giành quyền mua ${tile}` } : table(`Không ai đúng ở ${tile}: đấu giá!`);
    case "duel": return event.winner ? { by: String(event.winner), text: `thắng đấu tay đôi: +${amount}` } : table("Đấu tay đôi hoà, không ai mất xu");
    case "bonus": return own(`được thưởng ${amount}`);
    case "nobuy": return own(`không mua được ${tile}`);
    case "bought": return own(`mua ${tile}, xây ${LEVELS[Number(event.level)] ?? "Quầy"}: ${amount}`);
    case "upgraded": return own(`nâng ${tile} lên ${LEVELS[Number(event.level)] ?? "cấp mới"}: ${amount}`);
    case "taken": return own(`mua lại ${tile} của ${nameOf(String(event.from))} với ${amount}`);
    case "group": return own(`đủ nhóm ${GROUPS[Number(event.group) as GroupId]?.name ?? ""}: tiền thuê gấp đôi, xây được Toà nhà`);
    case "auctioned": return own(`thắng đấu giá ${tile} với ${amount}`);
    case "unsold": return table(`${tile} không ai mua`);
    case "rent": return own(`trả ${to} ${amount} tiền thuê ${tile}${Number(event.off) > 0 ? ` (đúng nên bớt ${Number(event.off)}%)` : ""}`);
    case "norent": return own(`ghé ${tile}, ${to} đang ở phòng giám thị nên không thu tiền`);
    case "shielded": return own(`được khiên chặn tiền thuê ${tile}`);
    case "ownerBonus": return own(`về ô của mình và trả lời đúng: +${amount}`);
    case "feeFree": return own("trả lời đúng nên khỏi nộp phí");
    case "fee": return own(`nộp phí ${amount}`);
    case "sold": return own(`bán ${Number(event.level) > 0 ? "một tầng của " : ""}${tile} được ${amount}`);
    case "forgiven": return own(`hết đất để bán, được xoá nợ ${amount}`);
    case "offered": return own(`gửi ${to} một đề nghị đổi đất`);
    case "refused": return own(`không đổi đất với ${to}`);
    case "traded": return own(`đổi đất với ${to}`);
    case "oral": return table(`Kiểm tra miệng: ${ids(event.ids).map(nameOf).join(", ")} mất ${amount}`);
    case "bell": return table(`Chuông reo: ${BELLS[event.kind as BellKind]?.name ?? ""}!`);
    case "rush": return table("3 phút cuối: mọi tiền thuê gấp đôi!");
    default: return null;
  }
}

/** One line about something that happened at the table, or null for what needs no words. */
export function describeEvent(event: TownEvent, nameOf: (id: string) => string): string | null {
  const told = tellEvent(event, nameOf);
  return told && (told.by === null ? told.text : `${nameOf(told.by)} ${told.text}`);
}

/** The one way to play, in the words of this game: a "team" of the room is a table that shares one board. */
export const TOWN_MODES = {
  TEAM: { name: "Chơi theo bàn", hint: "Máy xếp ngẫu nhiên mỗi bàn 3-4 bạn chung một bàn cờ, cả bàn cùng đổ xúc xắc mỗi vòng. Xếp hạng cả lớp theo tài sản." },
} as const;

/** Two or more on one square: what they are about to play for. */
export const meetingCopy = (names: string[], tile: number, race: boolean) => `${names.slice(0, -1).join(", ")} và ${names.at(-1)} cùng đáp ${tileName(tile)}: ${race ? "tranh mua!" : "đấu tay đôi 100 xu!"}`;

/** Title and hint of a player's question: what it is worth here, and against whom. `others` are the names on the same square. */
export function askCopy(ask: Pick<Ask, "purpose" | "tile">, others: string, freeStreak: number): RoundCopy<Purpose> {
  const { title, hint } = ASK_COPY[ask.purpose];
  if (ask.purpose === "JAIL") return { ...ASK_COPY, JAIL: { title: `${title} · đúng ${freeStreak}/${FREE_STREAK} câu`, hint } };
  const said = !others ? hint
    : ask.purpose === "BUY" ? `Tranh mua với ${others}: ai đúng và nhanh hơn thì được mua, bạn còn lại nếu đúng được 50 xu.`
      : ask.purpose === "DUEL" ? `Đấu với ${others}. ${hint}`
        : `Đấu tay đôi với ${others}: ai đúng và nhanh hơn lấy 100 xu. ${hint}`;
  return { ...ASK_COPY, [ask.purpose]: { title: `${others && ask.purpose === "BUY" ? "Tranh mua" : title} · ${tileName(ask.tile)}`, hint: said } };
}

/**
 * What a refusal of the server says to the player. An empty line is said to nobody: the time ran out while they
 * pressed, which the board already shows.
 */
export const TOWN_REFUSALS: Record<string, string> = {
  BAD_BID: "Có bạn vừa trả cao hơn, hoặc bạn không đủ xu.",
  NO_ENERGY: "PET chưa đủ năng lượng.",
  NO_MONEY: "Bạn chưa đủ xu.",
  BAD_MOVE: "Không đi được như vậy.",
  BAD_TARGET: "Không dùng thẻ với bạn này được.",
  BAD_OFFER: "Đề nghị này không còn làm được nữa.",
  NO_OFFER: "Đề nghị đã hết giờ hoặc chưa gửi được lúc này.",
  NO_CARD: "",
  BAD_SALE: "",
  NOT_YOUR_TURN: "",
  NO_AUCTION: "",
  NOT_CURRENT_QUESTION: "",
  BAD_UPGRADE: "",
  NO_TABLE: "",
};
