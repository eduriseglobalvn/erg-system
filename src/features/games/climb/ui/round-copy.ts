import type { RoundKind } from "@/features/games/climb/engine/climb-rounds";
import type { RoundCopy } from "@/features/games/ui/question-card";

/** Shown instead when the last try had no right answer. Short title: a phone cuts the end off. */
const AGAIN = { title: "Sai hết, làm lại!", hint: "Đúng ít nhất 1 câu mới được đi tiếp" };
export const CLIMB_AGAIN_COPY: RoundCopy<RoundKind> = { START: AGAIN, HEARTS: AGAIN, FALL: AGAIN, QUICK: AGAIN, PULL: AGAIN };

export const CLIMB_ROUND_COPY: RoundCopy<RoundKind> = {
  START: { title: "Lấy đà", hint: "Đúng càng nhiều, máy bắn đá bắn càng cao" },
  HEARTS: { title: "Hết tim!", hint: "Đúng bao nhiêu câu, hồi bấy nhiêu tim (tối đa 3)" },
  FALL: { title: "Bạn đang rơi!", hint: "Đúng ít nhất 1 câu, máy bắn đá đưa bạn về chỗ cũ" },
  QUICK: { title: "Câu hỏi nhanh", hint: "Đúng thì được đẩy lên cao hơn" },
  PULL: { title: "Kéo bạn lên", hint: "Đúng là bạn bay lên ngay bệ của mình" },
};
