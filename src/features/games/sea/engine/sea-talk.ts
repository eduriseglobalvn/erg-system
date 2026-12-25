// What the PETs say, and when. Fixed lines written by us: nothing a student typed is ever shown here.
import { isDown, mineBoard, newShells, shipsAfloat, type SeaShell, type SeaView } from "@/features/games/sea/engine/sea-view";

/** What a player's own PET says from its corner. */
const LINES = {
  place: ["Chọn chỗ giấu tàu thôi!", "Đừng xếp tàu sát nhau quá nha!", "Giấu tàu ngầm chỗ nào bí mật nhỉ?", "Tớ canh gác cho, cậu xếp đi!"],
  placeIdle: ["Bấm vào tàu để xoay đó!", "Để tàu ở góc cũng hay mà!", "Bí quá thì bấm Trộn nha!", "Xếp xong nhớ bấm Sẵn sàng!"],
  ready: ["Đội tàu oai quá!", "Xong rồi, ra khơi thôi!", "Tớ hồi hộp quá!", "Chỗ này thì khó tìm lắm nha!"],
  right: ["Giỏi quá, có đạn rồi!", "Đúng rồi! Nạp đạn thôi!", "Cậu thông minh ghê!", "Tớ biết cậu làm được mà!"],
  streak: ["Đúng liên tiếp, thêm 1 quả đạn!", "Không ai cản nổi cậu!", "Siêu quá, 3 quả đạn luôn!", "Cậu đang vào phom đó!"],
  wrong: ["Không sao, câu sau gỡ lại!", "Tiếc quá, suýt đúng rồi!", "Bình tĩnh, còn nhiều lượt mà!", "Lần sau mình đọc kỹ hơn nha!"],
  aim: ["Bắn vào đâu ta?", "Thử giữa biển xem sao!", "Ngắm kỹ rồi hẵng bắn nha!", "Tớ nghi có tàu ở góc đó!", "Khai hoả nào!"],
  aimIdle: ["Nhanh lên, sắp hết giờ rồi!", "Cạnh ô trúng hay có tàu lắm!", "Chọn ô đi, tớ sẵn sàng rồi!"],
  miss: ["Ối, trúng nước rồi!", "Trượt mất rồi, tiếc ghê!", "Cá bơi hết cả rồi!", "Gần lắm rồi đó!"],
  hurt: ["Hên thôi nha!", "Ui da! Lát nữa biết tay tớ!", "Mới xước sơn thôi mà!", "Đợi đó, tới lượt tụi tớ!", "Hứ, không đau!"],
  lost: ["Huhu, chìm mất một tàu!", "Tàu của tụi mình…", "Phải gỡ lại thôi!"],
  lostAll: ["Lượt sau có đội tàu mới, đừng lo!", "Hết tàu rồi, làm lại nào!"],
  wait: ["Chờ các bạn chút nha!", "Các bạn nghĩ lâu ghê!", "Hát một bài trong lúc chờ nhé!", "Đoán xem ai xong trước?", "Tớ đói bụng rồi…"],
} as const;
export type Moment = keyof typeof LINES;

/** Over somebody's own sea after a hit; a rival's PET names its owner so the player knows who it was. */
const CHEERS = ["Trúng rồi, giỏi quá!", "Bùm! Chuẩn luôn!", "Đỉnh quá cậu ơi!", "Yeah, trúng phóc!"];
const SINK_CHEERS = ["Chìm tàu rồi, tuyệt vời!", "Hạ được một tàu luôn!", "Cho chìm nghỉm!"];
const OWNER_CHEERS = ["bắn trúng!", "bắn chuẩn ghê!", "ngắm giỏi chưa!"];
const OWNER_SINK_CHEERS = ["bắn chìm một tàu!", "hạ được tàu rồi!"];
const TEASES = ["Lêu lêu! 😝", "Lêu lêu, trúng rồi nha! 😜", "Giấu tàu kiểu gì vậy? 😝", "Hí hí, tớ thấy tàu rồi! 😆", "Lêu lêu, bắt được rồi! 😋"];
const SINK_TEASES = ["Lêu lêu, chìm tàu rồi! 😝", "Tạm biệt tàu nha! 👋", "Tàu cậu đi thăm cá rồi! 🐟"];

/** One after the other, so the same line never comes twice in a row. */
const line = (lines: readonly string[], no: number) => lines[no % lines.length];
export const sayOf = (moment: Moment, no: number) => line(LINES[moment], no);

/** The words of a visit after this shell; the same ones on the screens of both players. */
export function visitWords({ cell, sunk }: SeaShell, turn: number, owner: string | null): { cheer: string; tease: string } {
  const no = turn * 3 + cell;
  return {
    cheer: owner ? `${owner} ${line(sunk ? OWNER_SINK_CHEERS : OWNER_CHEERS, no)}` : line(sunk ? SINK_CHEERS : CHEERS, no),
    tease: line(sunk ? SINK_TEASES : TEASES, no),
  };
}

/** What just happened to the player that their PET has a word about; null: nothing. A hit is left to the visit. */
export function momentOf(before: SeaView | null, now: SeaView): Moment | null {
  const rivals = new Set(now.rivals.map(({ id }) => id));
  const shells = newShells(before, now);
  const taken = shells.filter(({ to, hit }) => hit && !rivals.has(to));
  if (taken.length > 0) return shipsAfloat(mineBoard(now)) === 0 ? "lostAll" : taken.some(({ sunk }) => sunk) ? "lost" : "hurt";
  const fired = shells.filter(({ by }) => !rivals.has(by));
  if (fired.length > 0) return fired.some(({ hit }) => hit) ? null : "miss";
  if (now.phase === "PLACE") return now.ready ? (before?.ready ? null : "ready") : before?.phase === "PLACE" ? null : "place";
  if (now.right !== null && now.turn > 0 && (before?.right === null || before?.turn !== now.turn)) return now.right ? (now.shells > 2 ? "streak" : "right") : "wrong";
  return now.phase === "FIRE" && before?.phase !== "FIRE" && now.shells > 0 ? "aim" : null;
}

/** When nothing happened for a while. */
export function idleMoment({ phase, ready, shells }: SeaView): Moment {
  if (phase === "PLACE" && !ready) return "placeIdle";
  return phase === "FIRE" && shells > 0 ? "aimIdle" : "wait";
}

/** The rival whose PET answers back from its card: whoever was hit last. */
export function answerOf(before: SeaView | null, now: SeaView, no: number): { id: string; words: string } | null {
  const hit = newShells(before, now).findLast((shell) => shell.hit && now.rivals.some(({ id }) => id !== "" && id === shell.to));
  const rival = now.rivals.find(({ id }) => id === hit?.to);
  return rival ? { id: rival.id, words: sayOf(isDown(rival) ? "lostAll" : hit?.sunk ? "lost" : "hurt", no) } : null;
}
