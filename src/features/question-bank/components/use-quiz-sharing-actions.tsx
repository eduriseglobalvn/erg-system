import { useState } from "react";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { useQuizSharingMutation } from "@/features/question-bank/api/question-bank-query";
import type { QuizBankItem } from "@/features/question-bank/types/question-bank-types";
import type { QuestionBankCopy } from "./question-bank-copy";
import type { QuizSharingAction } from "./quiz-bank-panel";

/** Propose and approve run at once; returning a proposal first asks the reviewer why, which the teacher then sees. */
export function useQuizSharingActions(copy: QuestionBankCopy) {
  const mutation = useQuizSharingMutation();
  const [returning, setReturning] = useState<QuizBankItem | null>(null);
  const [reason, setReason] = useState("");

  const run = (quiz: QuizBankItem, action: QuizSharingAction, why = "") => {
    const input = action === "reject" ? { quizId: quiz.id, action, reason: why } : { quizId: quiz.id, action };
    mutation.mutate(input, {
      onSuccess: () => {
        toast.success(action === "propose" ? copy.proposeQuizSuccess : action === "approve" ? copy.approveQuizSuccess : copy.rejectQuizSuccess);
        setReturning(null);
        setReason("");
      },
      onError: (error) => toast.error(copy.sharingError, { description: error instanceof Error ? error.message : undefined }),
    });
  };

  const onSharingAction = (quiz: QuizBankItem, action: QuizSharingAction) => {
    if (action === "reject") setReturning(quiz);
    else run(quiz, action);
  };

  const dialog = returning ? (
    <ErgDialog
      open
      onClose={mutation.isPending ? undefined : () => setReturning(null)}
      title={copy.rejectQuizTitle}
      description={returning.title}
      actions={
        <>
          <ErgButton variant="text" onClick={() => setReturning(null)} disabled={mutation.isPending}>{copy.close}</ErgButton>
          <ErgButton color="error" disabled={!reason.trim()} loading={mutation.isPending} onClick={() => run(returning, "reject", reason.trim())}>
            {copy.rejectQuiz}
          </ErgButton>
        </>
      }
    >
      <ErgTextField
        autoFocus
        fullWidth
        multiline
        minRows={3}
        label={copy.rejectQuizReason}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
    </ErgDialog>
  ) : null;

  return { onSharingAction, dialog };
}
