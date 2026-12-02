import InputBase from "@mui/material/InputBase";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import {
  upsertClassStudentRemark, type ClassScoreBoard, type StudentRemark,
} from "@/features/lms/api/lms-class-score-board-api";

export const classScoreBoardKey = (classId?: string) => ["lms", "class-score-board", classId] as const;
const MAX_REMARK = 500;

/** Saves a remark straight into the cached board; on failure the old remark comes back and the board reloads. */
export function useSaveRemark(classId: string) {
  const queryClient = useQueryClient();
  const key = classScoreBoardKey(classId);
  const put = (saved: StudentRemark) => queryClient.setQueryData<ClassScoreBoard>(key, (board) =>
    board && { ...board, remarks: [...board.remarks.filter((r) => r.studentId !== saved.studentId), saved] });
  return useMutation({
    mutationFn: (input: { studentId: string; remark: string; expectedVersion: number }) => upsertClassStudentRemark({ classId, ...input }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ClassScoreBoard>(key);
      put({ remark: input.remark, studentId: input.studentId, updatedAt: "", version: input.expectedVersion });
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error("Không lưu được nhận xét, thử lại.");
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onSuccess: put,
  });
}

/** One «Nhận xét» cell: saves on blur or Enter, Esc puts the saved text back. */
export function ScoreRemarkCell({ label, onSave, saved }: { label: string; onSave: (remark: string) => void; saved: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? saved;
  const commit = () => {
    if (draft !== null && draft.trim() !== saved) onSave(draft.trim());
    setDraft(null);
  };
  return (
    <InputBase
      fullWidth
      inputProps={{ "aria-label": label, maxLength: MAX_REMARK }}
      onBlur={commit}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") (event.target as HTMLInputElement).blur();
        if (event.key === "Escape") setDraft(null);
      }}
      placeholder="Nhận xét…"
      sx={{ typography: "body2", "& input": { p: 0 } }}
      value={value}
    />
  );
}
