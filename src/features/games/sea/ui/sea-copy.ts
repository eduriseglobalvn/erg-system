// The words of Hải Chiến Tri Thức, the same on the student's and the teacher's screens.
import type { RoundCopy } from "@/features/games/ui/question-card";

export const SEA_NAME = "Hải Chiến Tri Thức";

/** The one kind of round this game asks for: the question of a turn. */
export type SeaRound = "SHOT";
export const SEA_ROUND_COPY: RoundCopy<SeaRound> = { SHOT: { title: "Nạp đạn", hint: "Trả lời đúng để có đạn bắn lượt này" } };

/** The server's games/SEA.json has this one mode; groups are pairs, with one ring of three in an odd class. */
export const SEA_MODE = { id: "DUEL", name: "Đấu đôi 1-1", group: "Cặp", hint: "Máy ghép cặp ngẫu nhiên: mỗi bạn giấu một đội tàu và bắn vào biển của bạn kia. Lớp lẻ thì có một nhóm 3 bạn bắn vòng tròn." };

export const SEA_SCORE = { mine: "Bạn ghi được", unit: "điểm", top: "điểm cao nhất" };

/** As the server pays them (SeaEngine): only told here, never added up by the browser. */
export const SEA_POINTS = { right: 20, hit: 30, sink: 50, fleet: 200 };
