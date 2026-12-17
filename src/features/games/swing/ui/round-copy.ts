import type { SwingRound } from "@/features/games/swing/engine/swing-run";
import type { RoundCopy } from "@/features/games/ui/question-card";

export const SWING_ROUND_COPY: RoundCopy<SwingRound> = {
  START: { title: "Lấy đà", hint: "Đúng càng nhiều, càng được đưa lên cao" },
  HEARTS: { title: "Hết tim!", hint: "Đúng bao nhiêu câu, hồi bấy nhiêu tim" },
  FALL: { title: "Bạn đang rơi!", hint: "Đúng ít nhất 1 câu là được đưa về chỗ cũ" },
  QUICK: { title: "Câu hỏi nhanh", hint: "Đúng thì được đẩy lên cao hơn" },
};
