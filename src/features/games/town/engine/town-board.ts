// The board of Phố Tri Thức: 32 squares around a school yard. Data only: the rules are on the server, and the order
// of the squares and of the cards here is the order of TownBoard.java.

export type GroupId = 1 | 2 | 3 | 4 | 5 | 6;
export type TileKind = "gate" | "canteen" | "express" | "recess" | "plot" | "bus" | "box" | "fee" | "stage";
export type Tile = { kind: TileKind; name: string; icon?: string; group?: GroupId; price?: number; fee?: number };

export const GROUPS: Record<GroupId, { name: string; color: string }> = {
  1: { name: "Toán", color: "#2f7de1" },
  2: { name: "Ngôn ngữ", color: "#e2504c" },
  3: { name: "Khoa học", color: "#2fa866" },
  4: { name: "Tin học", color: "#14a3a8" },
  5: { name: "Nghệ thuật", color: "#f08a24" },
  6: { name: "Thể thao", color: "#8e5bd6" },
};

/** A bus stop costs the same everywhere; its rent grows with the stops one player owns. */
export const BUS_PRICE = 150;
const plot = (name: string, group: GroupId, price: number): Tile => ({ kind: "plot", name, group, price });
const bus = (name: string): Tile => ({ kind: "bus", name, icon: "🚌", price: BUS_PRICE });
const box: Tile = { kind: "box", name: "Hộp bí ẩn", icon: "🎁" };

/** Square 0 is the school gate; the squares go round from there. A side is seven squares between two corners. */
export const TILES: readonly Tile[] = [
  { kind: "gate", name: "Cổng trường", icon: "🏫" },
  plot("Lớp Số học", 1, 100),
  box,
  plot("Lớp Hình học", 1, 100),
  bus("Bến Cổng Nam"),
  plot("Lớp Đại số", 1, 120),
  { kind: "fee", name: "Quỹ lớp", icon: "🐷", fee: 80 },
  plot("Góc Thơ ca", 2, 140),
  { kind: "canteen", name: "Căng tin", icon: "🥪" },
  plot("Góc Truyện kể", 2, 140),
  plot("Phòng Tiếng Anh", 2, 160),
  box,
  bus("Bến Cổng Tây"),
  plot("Phòng Vật lý", 3, 180),
  plot("Phòng Hóa học", 3, 180),
  plot("Vườn Sinh học", 3, 200),
  { kind: "express", name: "Xe buýt nhanh", icon: "🚀" },
  plot("Phòng Máy tính", 4, 220),
  { kind: "stage", name: "Sân khấu", icon: "🎤" },
  plot("Xưởng Robot", 4, 220),
  bus("Bến Cổng Bắc"),
  plot("Góc Lập trình", 4, 240),
  plot("Phòng Âm nhạc", 5, 260),
  plot("Xưởng Mỹ thuật", 5, 260),
  { kind: "recess", name: "Giờ ra chơi", icon: "🌳" },
  plot("Phòng Múa", 5, 280),
  box,
  plot("Sân bóng", 6, 300),
  bus("Bến Cổng Đông"),
  plot("Hồ bơi", 6, 300),
  { kind: "fee", name: "Đi học muộn", icon: "⏰", fee: 100 },
  plot("Nhà thi đấu", 6, 340),
];

export const TILE_COUNT = TILES.length;
/** Squares on one edge of the board, corners included. */
export const SIDE = TILE_COUNT / 4 + 1;
/** What each side of the yard is called, from the gate's side round. */
export const DISTRICTS = ["Khu Lớp học", "Khu Thí nghiệm", "Khu Sáng tạo", "Khu Thể thao"] as const;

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

/** What the cards of the mystery box say, in the order the server deals them. */
export const CARDS: readonly string[] = [
  "Bài kiểm tra được điểm 10! Nhận 100 xu.",
  "Giúp bạn trực nhật. Nhận 60 xu.",
  "Làm vỡ bình hoa của lớp. Đền 60 xu.",
  "PET được ăn no. Thêm 2 năng lượng.",
  "Xe buýt tới đúng lúc. Về Cổng trường.",
  "Sinh nhật bạn! Mỗi bạn cùng bàn tặng 30 xu.",
  "Khao cả bàn trà sữa. Trả mỗi bạn 20 xu.",
  "Thức khuya ôn bài: mất 40 xu, thêm 1 năng lượng.",
];

/** Dark blue of every outline and label, and the green of the lawn around the board. */
export const INK = "#22304f";
export const LAWN = "#7cc56c";

/** Colours of the players of one table, in the order of their seats. */
export const SEAT_COLORS = ["#e2504c", "#2f7de1", "#f2b632", "#2fa866", "#8e5bd6", "#f08a24"] as const;
