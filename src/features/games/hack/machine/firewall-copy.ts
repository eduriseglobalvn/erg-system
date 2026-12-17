import type { AnswerResultData, FirewallActionKind, FirewallOutcome } from "@/features/games/game-types";
import type { RoundCopy } from "@/features/games/ui/question-card";

/** Title and hint above the question, by what the student chose to do with it. */
export const FIREWALL_COPY: RoundCopy<FirewallActionKind> = {
  DECODE: { title: "Giải mã", hint: "Đúng thì thành khóa mới trên máy bạn" },
  PATCH: { title: "Vá lỗ hổng", hint: "Câu từng sai, làm đúng là vá xong" },
  HACK: { title: "Hack", hint: "Đáp đúng câu khóa để mang dữ liệu về" },
  STORE: { title: "Cất kho", hint: "Nhớ lại câu cũ để cất điểm, không ai lấy được nữa" },
  RECOVER: { title: "Đòi lại", hint: "Đáp đúng câu bị phá để lấy lại điểm" },
  SERVER: { title: "Máy chủ tổng", hint: "Câu cả lớp sai nhiều nhất" },
};

const SAID: Record<FirewallOutcome, string> = {
  MISSED: "Chưa đúng · câu này thành lỗ hổng, quay lại sau",
  LOCKED: "Thêm một khóa trên máy bạn",
  PATCHED: "Đã vá lỗ hổng",
  HACKED: "Bot đang mang dữ liệu về",
  STORED: "Đã cất kho an toàn",
  RECOVERED: "Đã đòi lại điểm",
  SERVER: "Phá được một khóa máy chủ tổng",
};

/** One line on what the answer did, shown under the result. */
export function outcomeLine(result: AnswerResultData) {
  const said = result.outcome ? SAID[result.outcome] : result.correct ? "Đúng rồi" : "Chưa đúng";
  return result.gained ? `${said} · +${result.gained} điểm` : said;
}

/** Outcomes that bring data home; the bot flies it in when the student is back on the machine. */
export const CARRIES: ReadonlySet<FirewallOutcome> = new Set(["HACKED", "STORED", "RECOVERED", "SERVER"]);
