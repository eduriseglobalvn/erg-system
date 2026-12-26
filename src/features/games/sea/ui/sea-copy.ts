// The words of Hải Chiến Tri Thức, the same on the student's and the teacher's screens.
import type { RoundCopy } from "@/features/games/ui/question-card";

export const SEA_NAME = "Hải Chiến Tri Thức";

/** The one kind of round this game asks for: the question of a turn. */
export type SeaRound = "SHOT";
export const SEA_ROUND_COPY: RoundCopy<SeaRound> = { SHOT: { title: "Nạp đạn", hint: "Trả lời đúng để có đạn bắn lượt này" } };

/** The server's games/SEA.json has this one mode, for groups of these sizes. */
export const SEA_MODE = { id: "BATTLE", name: "Mạnh ai nấy bắn", group: "Phòng" };
export const SEA_SIZES = [2, 3, 4, 5] as const;
export const sizeHint = (size: number) =>
  size === 2
    ? "Hai bạn đấu với nhau. Lớp lẻ thì có một phòng 3 bạn, máy báo rõ cho các bạn đó và ai cũng bắn được cả hai bạn kia."
    : `${size} bạn chung một phòng, không chia đội: tới lượt thì bắn ai cũng được. Biển rộng hơn để đủ chỗ. Lớp không chia hết thì có phòng nhiều hoặc ít hơn 1 bạn.`;

export const SEA_SCORE = { mine: "Bạn ghi được", unit: "điểm", top: "điểm cao nhất" };

/** As the server pays them (SeaEngine): only told here, never added up by the browser. */
export const SEA_POINTS = { right: 20, hit: 30, sink: 50, fleet: 200, level: 100 };
