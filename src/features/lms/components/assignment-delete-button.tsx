import { useState } from "react";
import UndoIcon from "@mui/icons-material/Undo";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import { toast } from "sonner";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import {
  useDeleteLmsAssignmentMutation,
  useUpdateLmsAssignmentRecipientsMutation,
} from "@/features/lms/api/lms-assignment-command-query";
import type { StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";

type RevokeMode = "unstarted" | "everyone";

/** Placeholder ids the progress page invents when a row has no student id; never send them as recipients. */
const PLACEHOLDER_ID = /^(recipient|attempt|report-student)-\d+$/;

/**
 * Thu hồi bài đã giao (BUG-023): chỉ thu hồi với các em chưa làm (giữ kết quả các em đã làm),
 * hoặc thu hồi cả lớp và xoá luôn kết quả.
 */
export function AssignmentDeleteButton({ assignmentId, onRevoked, rows, size, title }: {
  assignmentId: string;
  /** The whole assignment is gone: leave its progress page (BUG-118). */
  onRevoked?: () => void;
  rows: readonly Pick<StudentProgressRow, "id" | "status">[];
  size?: "small" | "medium";
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<RevokeMode>("unstarted");
  const remove = useDeleteLmsAssignmentMutation();
  const narrow = useUpdateLmsAssignmentRecipientsMutation();
  const started = rows.filter((row) => row.status !== "notstarted").map((row) => row.id);
  const unstarted = rows.length - started.length;
  // The server drops unknown ids silently, so a placeholder would revoke a student who did the work.
  const canNarrow = started.length > 0 && unstarted > 0 && !started.some((id) => PLACEHOLDER_ID.test(id));
  const choice: RevokeMode = started.length > 0 && !canNarrow ? "everyone" : mode;

  const close = () => setOpen(false);
  const failed = () => {
    close();
    toast.error("Không thu hồi được bài. Tải lại trang rồi thử lại.");
  };
  const confirm = () => {
    if (choice === "unstarted" && started.length > 0) {
      narrow.mutate(
        { assignmentId, recipientMode: "students", studentIds: started },
        { onError: failed, onSuccess: () => { close(); toast.success(`Đã thu hồi bài với ${unstarted} em chưa làm.`); } },
      );
      return;
    }
    remove.mutate(
      { assignmentId, purgeResults: started.length > 0 },
      { onError: failed, onSuccess: () => { close(); toast.success("Đã thu hồi bài."); onRevoked?.(); } },
    );
  };

  return (
    <>
      <Button color="error" onClick={() => setOpen(true)} size={size} startIcon={<UndoIcon />} variant="outlined">
        Thu hồi bài
      </Button>
      <ErgConfirmDialog
        confirmLabel="Thu hồi"
        description={title ? `Bài "${title}"` : undefined}
        destructive
        impact={started.length > 0 ? "Không hoàn tác được." : "Chưa em nào làm. Không hoàn tác được."}
        loading={remove.isPending || narrow.isPending}
        onCancel={close}
        onConfirm={confirm}
        open={open}
        title="Thu hồi bài đã giao?"
      >
        {started.length > 0 ? (
          <RadioGroup onChange={(event) => setMode(event.target.value as RevokeMode)} value={choice}>
            <FormControlLabel
              control={<Radio />}
              disabled={!canNarrow}
              label={`Chỉ thu hồi với ${unstarted} em chưa làm, giữ kết quả ${started.length} em đã làm`}
              value="unstarted"
            />
            <FormControlLabel
              control={<Radio />}
              label={`Thu hồi với cả lớp và xoá kết quả của ${started.length} em đã làm`}
              value="everyone"
            />
          </RadioGroup>
        ) : null}
      </ErgConfirmDialog>
    </>
  );
}
