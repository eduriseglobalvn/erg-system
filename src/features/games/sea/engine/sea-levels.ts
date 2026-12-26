// The ten levels as the player sees them: name, what is new, and how the sea looks. What a level gives is the server's (SeaLevels.java).

export type SeaWeather = "none" | "mist" | "snow" | "stars" | "rain" | "ash";
export type RockLook = "coral" | "stone" | "ice" | "lava";

export type LevelLook = {
  /** Deep, middle and pale water of the player's own sea; the rivals' seas are a shade darker. */
  water: readonly [string, string, string];
  /** Behind the seas, middle and edge. */
  sky: readonly [string, string];
  sun: string;
  /** How strong the light on ships is; 1 is a bright day. */
  light: number;
  weather: SeaWeather;
  rock: RockLook;
};
export type SeaLevel = { name: string; /** The new thing in a few words, then how it works. */ news: string; how: string; look: LevelLook };

const DAY: LevelLook = { water: ["hsl(204, 92%, 29%)", "hsl(193, 88%, 42%)", "hsl(180, 78%, 70%)"], sky: ["hsl(212, 62%, 25%)", "hsl(222, 62%, 9%)"], sun: "hsl(40, 100%, 92%)", light: 1, weather: "none", rock: "stone" };

export const LEVELS: readonly SeaLevel[] = [
  { name: "Vịnh Nắng", news: "Khởi động", how: "Biển nhỏ, mỗi bạn 3 tàu.", look: DAY },
  { name: "Rạn San Hô", news: "Có san hô", how: "Ô san hô không đặt tàu và không bắn vào được.", look: { ...DAY, water: ["hsl(186, 88%, 25%)", "hsl(172, 72%, 42%)", "hsl(160, 76%, 74%)"], sky: ["hsl(184, 56%, 24%)", "hsl(196, 64%, 9%)"], rock: "coral" } },
  { name: "Hoàng Hôn", news: "Radar và tàu sân bay", how: "Radar soi vùng 3×3, đếm xem có mấy ô tàu. Không tốn đạn.", look: { ...DAY, water: ["hsl(244, 48%, 28%)", "hsl(282, 30%, 46%)", "hsl(28, 94%, 74%)"], sky: ["hsl(14, 66%, 36%)", "hsl(276, 52%, 12%)"], sun: "hsl(26, 100%, 74%)", light: 0.95 } },
  { name: "Đảo Kho Báu", news: "Rương vàng", how: "Mỗi biển giấu 5 rương. Bắn trúng rương được 80 điểm.", look: { ...DAY, water: ["hsl(196, 82%, 25%)", "hsl(178, 70%, 39%)", "hsl(48, 86%, 72%)"], sky: ["hsl(38, 58%, 29%)", "hsl(206, 60%, 10%)"], sun: "hsl(46, 100%, 80%)" } },
  { name: "Biển Sương Mù", news: "Đạn lớn", how: "Một quả đạn lớn bắn cả vùng 2×2.", look: { ...DAY, water: ["hsl(204, 26%, 32%)", "hsl(196, 24%, 48%)", "hsl(190, 28%, 78%)"], sky: ["hsl(202, 18%, 42%)", "hsl(212, 24%, 18%)"], light: 0.85, weather: "mist" } },
  { name: "Quần Đảo", news: "Nhiều đảo đá", how: "6 đảo đá chắn đường. Có cả radar lẫn đạn lớn.", look: { ...DAY, water: ["hsl(216, 82%, 26%)", "hsl(204, 82%, 43%)", "hsl(158, 66%, 72%)"], sky: ["hsl(152, 40%, 22%)", "hsl(212, 60%, 9%)"] } },
  { name: "Biển Băng", news: "Thêm đạn", how: "Trả lời đúng được thêm 1 quả đạn. Coi chừng băng trôi!", look: { ...DAY, water: ["hsl(208, 68%, 36%)", "hsl(196, 66%, 58%)", "hsl(190, 90%, 90%)"], sky: ["hsl(204, 46%, 46%)", "hsl(216, 52%, 18%)"], sun: "hsl(200, 60%, 96%)", weather: "snow", rock: "ice" } },
  { name: "Đêm Trăng", news: "Trúng được bắn tiếp", how: "Bắn trúng thì được trả lại đạn, tối đa 2 lần mỗi lượt.", look: { ...DAY, water: ["hsl(232, 68%, 15%)", "hsl(224, 60%, 30%)", "hsl(212, 80%, 72%)"], sky: ["hsl(236, 50%, 20%)", "hsl(240, 60%, 5%)"], sun: "hsl(222, 90%, 86%)", light: 0.72, weather: "stars" } },
  { name: "Bão Sét", news: "Sét đánh", how: "Đầu mỗi lượt, sét đánh một ô trên biển của mọi người.", look: { ...DAY, water: ["hsl(212, 46%, 16%)", "hsl(206, 38%, 30%)", "hsl(196, 34%, 64%)"], sky: ["hsl(216, 26%, 24%)", "hsl(224, 38%, 7%)"], sun: "hsl(210, 40%, 86%)", light: 0.75, weather: "rain" } },
  { name: "Núi Lửa", news: "Điểm nhân đôi", how: "Trận cuối! Trúng và chìm tàu được gấp đôi điểm, có 2 radar và 2 đạn lớn.", look: { ...DAY, water: ["hsl(350, 58%, 16%)", "hsl(8, 66%, 33%)", "hsl(30, 100%, 62%)"], sky: ["hsl(8, 66%, 25%)", "hsl(352, 60%, 6%)"], sun: "hsl(24, 100%, 72%)", light: 0.9, weather: "ash", rock: "lava" } },
];

export const levelOf = (no: number): SeaLevel => LEVELS[Math.min(LEVELS.length, Math.max(1, no)) - 1];

/** What the player holds: an ordinary shell, the radar, or the big shell. The number is how many squares wide it reaches. */
export type SeaTool = "shell" | "radar" | "big";
export const REACH: Record<SeaTool, 1 | 2 | 3> = { shell: 1, big: 2, radar: 3 };

/** First square of the block `reach` wide around `cell`; at the edge the block stays inside the sea. */
export function blockAt(cell: number, reach: number, side: number): number {
  const back = Math.floor((reach - 1) / 2);
  const inside = (at: number) => Math.min(side - reach, Math.max(0, at - back));
  return inside(Math.floor(cell / side)) * side + inside(cell % side);
}
export const blockCells = (first: number, reach: number, side: number): number[] => Array.from({ length: reach * reach }, (_, index) => first + Math.floor(index / reach) * side + (index % reach));
