// The board of Phố Tri Thức: 24 squares around a school yard. Data only; the rules are in town-rules.ts.

export type GroupId = "math" | "lang" | "science" | "arts";
export type TileKind = "gate" | "plot" | "quiz" | "card" | "fee" | "rest" | "bus";
export type Tile = { kind: TileKind; name: string; icon?: string; group?: GroupId; price?: number; fee?: number };

export const GROUPS: Record<GroupId, { name: string; color: string }> = {
  math: { name: "Toán", color: "#2f7de1" },
  lang: { name: "Ngôn ngữ", color: "#e2504c" },
  science: { name: "Khoa học", color: "#2fa866" },
  arts: { name: "Nghệ thuật", color: "#f08a24" },
};

const plot = (name: string, group: GroupId, price: number): Tile => ({ kind: "plot", name, group, price });
const quiz = (name: string): Tile => ({ kind: "quiz", name, icon: "📚" });
const card: Tile = { kind: "card", name: "Hộp bí ẩn", icon: "🎁" };

/** Square 0 is the school gate; the squares go round from there. A side is five squares between two corners. */
export const TILES: readonly Tile[] = [
  { kind: "gate", name: "Cổng trường", icon: "🏫" },
  plot("Lớp Số học", "math", 100),
  card,
  plot("Lớp Hình học", "math", 120),
  quiz("Thư viện"),
  plot("Lớp Đại số", "math", 140),
  { kind: "rest", name: "Sân chơi", icon: "🌳" },
  plot("Góc Thơ ca", "lang", 160),
  plot("Góc Truyện kể", "lang", 180),
  { kind: "fee", name: "Căng tin", icon: "🥪", fee: 60 },
  plot("Phòng Tiếng Anh", "lang", 200),
  card,
  quiz("Hội trường"),
  plot("Phòng Vật lý", "science", 220),
  plot("Phòng Hóa học", "science", 240),
  card,
  plot("Vườn Sinh học", "science", 260),
  quiz("Thư viện"),
  { kind: "bus", name: "Bến xe buýt", icon: "🚌" },
  plot("Phòng Âm nhạc", "arts", 280),
  { kind: "fee", name: "Quỹ lớp", icon: "🐷", fee: 80 },
  plot("Xưởng Mỹ thuật", "arts", 300),
  card,
  plot("Sân bóng", "arts", 340),
];

export const TILE_COUNT = TILES.length;
/** Squares on one edge of the board, corners included. */
export const SIDE = TILE_COUNT / 4 + 1;

/** Column and row of a square on the SIDE x SIDE grid: the gate is bottom right, the way goes left, up, right and down. */
export function tileCell(index: number): { col: number; row: number } {
  const last = SIDE - 1;
  const side = Math.floor(index / last);
  const step = index % last;
  if (side === 0) return { col: last - step, row: last };
  if (side === 1) return { col: 0, row: last - step };
  if (side === 2) return { col: step, row: 0 };
  return { col: last, row: step };
}

/** What a card of the mystery box does: money, steps along the way, or a ride to the gate. */
export type Card = { text: string; cash?: number; steps?: number; toGate?: true };

export const CARDS: readonly Card[] = [
  { text: "Bài kiểm tra được điểm 10! Nhận 80 xu.", cash: 80 },
  { text: "Giúp bạn trực nhật. Nhận 50 xu.", cash: 50 },
  { text: "Đạt học bổng nhỏ. Nhận 120 xu.", cash: 120 },
  { text: "Quên vở ở nhà. Mất 40 xu.", cash: -40 },
  { text: "Làm vỡ bình hoa của lớp. Đền 70 xu.", cash: -70 },
  { text: "Giờ ra chơi! Tiến 2 ô.", steps: 2 },
  { text: "Đi học muộn. Lùi 3 ô.", steps: -3 },
  { text: "Xe buýt tới đúng lúc. Về Cổng trường.", toGate: true },
];

/** Dark blue of every outline and label, and the green of the lawn around the board. */
export const INK = "#22304f";
export const LAWN = "#7cc56c";

/** Colours of the players of one table, in the order of their seats. */
export const SEAT_COLORS = ["#e2504c", "#2f7de1", "#f2b632", "#2fa866", "#8e5bd6", "#f08a24"] as const;
