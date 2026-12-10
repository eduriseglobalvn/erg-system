import Stack from "@mui/material/Stack";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import { useCreateQuizEditorQuizMutation } from "@/features/lcms/quiz/quiz-editor";
import { ChoiceGroup } from "@/features/lcms/quiz/quiz-theme/quiz-theme-controls";
import type { QuestionBankCopy } from "./question-bank-copy";

/** Creates an empty "Bài tập ngoài KCT" package (no subject, level or topic), then the editor opens it for questions. */
export function OffCurriculumCreateDialog({ copy, onClose, onCreated }: {
  copy: QuestionBankCopy;
  onClose: () => void;
  onCreated: (quizId: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [collectionLabel, setCollectionLabel] = useState("");
  const [kind, setKind] = useState<"train" | "test">("train");
  // One key per dialog: a double click or retry creates the package once.
  const [idempotencyKey] = useState(() => `off-kct-create:${crypto.randomUUID()}`);
  const createQuiz = useCreateQuizEditorQuizMutation();

  const submit = async () => {
    try {
      const { quizId } = await createQuiz.mutateAsync({
        title: title.trim(),
        kind,
        offCurriculum: true,
        collectionLabel: collectionLabel.trim() || undefined,
        idempotencyKey,
      });
      onCreated(quizId);
    } catch (error) {
      toast.error(copy.offCurriculum.createError, { description: error instanceof Error ? error.message : undefined });
    }
  };

  return (
    <ErgDialog
      open
      onClose={onClose}
      title={copy.offCurriculum.dialogTitle}
      description={copy.offCurriculum.dialogDescription}
      actions={
        <>
          <ErgButton variant="text" onClick={onClose}>{copy.cancel}</ErgButton>
          <ErgButton onClick={() => void submit()} loading={createQuiz.isPending} disabled={!title.trim()}>
            {copy.offCurriculum.confirm}
          </ErgButton>
        </>
      }
    >
      <Stack sx={{ gap: 2 }}>
        <ErgTextField autoFocus size="small" label={copy.offCurriculum.titleLabel} value={title} onChange={(event) => setTitle(event.target.value)} />
        <ErgTextField
          size="small"
          label={copy.offCurriculum.collectionLabel}
          value={collectionLabel}
          onChange={(event) => setCollectionLabel(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 120 } }}
        />
        <ChoiceGroup label={copy.quizKindLabel} value={kind} options={copy.quizKind} onChange={(next) => setKind(next === "test" ? "test" : "train")} />
      </Stack>
    </ErgDialog>
  );
}
