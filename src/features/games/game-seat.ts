import { useNavigate } from "@tanstack/react-router";
import { createContext, useCallback, useContext } from "react";
import { toast } from "sonner";

import type { ClientMessage } from "@/features/games/game-types";
import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

/** True under a teacher's trial match: the same screens as a student, but the player starts the match and goes back to the teacher's page. */
export const PracticeContext = createContext(false);

export const PRACTICE_HINT = "Đọc cách chơi rồi bấm bắt đầu. Ván này không lưu điểm và học sinh không thấy.";

/** Where the player of a room goes back to and, in a trial match only, how it is started. */
export function useGameSeat(send: (message: ClientMessage) => boolean) {
  const practice = useContext(PracticeContext);
  const navigate = useNavigate();
  const leave = useCallback(() => {
    void navigate({ href: practice ? teacherPath("/games") : studentPath("/games") });
  }, [navigate, practice]);
  const start = useCallback(() => {
    if (!send({ type: "host.start", data: {} })) toast.error("Mất kết nối, thử lại sau ít giây.");
  }, [send]);
  return { leave, start: practice ? start : undefined };
}
