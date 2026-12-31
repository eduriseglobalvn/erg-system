import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { useCreateQuizEditorQuizMutation } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-query";
import { quizEditorLevelQuizzesQueryOptions } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-query";
import { buildTopicRail } from "@/features/lcms/quiz/quiz-editor/model/topic-rail";
import { ChoiceGroup } from "@/features/lcms/quiz/quiz-theme/quiz-theme-controls";
import type { QuestionBankSubject } from "@/features/question-bank/types/question-bank-types";
import type { QuestionBankCopy } from "./question-bank-copy";

type Place = "curriculum" | "offCurriculum";

/**
 * "Tạo bài tập": one dialog for both kinds. In the curriculum a topic holds one exercise, so picking a topic either
 * opens the exercise it already has or creates its (empty) one; outside it, a standalone exercise gets a name and group.
 * Either way the editor then opens for questions.
 */
export function ExerciseCreateDialog({ copy, subjects, initialSubjectId, initialLevelId, onClose, onCreated }: {
  copy: QuestionBankCopy;
  subjects: QuestionBankSubject[];
  initialSubjectId: string;
  initialLevelId: string;
  onClose: () => void;
  onCreated: (quizId: string) => void;
}) {
  const [place, setPlace] = useState<Place>(subjects.length ? "curriculum" : "offCurriculum");
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [levelId, setLevelId] = useState(initialLevelId);
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [collectionLabel, setCollectionLabel] = useState("");
  const [kind, setKind] = useState<"train" | "test">("train");
  // One key per dialog: a double click or retry creates the exercise once.
  const [idempotencyKey] = useState(() => `exercise-create:${crypto.randomUUID()}`);
  const createQuiz = useCreateQuizEditorQuizMutation();

  const subject = subjects.find((item) => item.id === subjectId) ?? subjects[0];
  const level = subject?.levels.find((item) => item.id === levelId) ?? subject?.levels[0];
  const levelTopics = subject?.categories.filter((topic) => topic.levelId === level?.id) ?? [];
  // The same list the editor's topic rail reads, so "this topic already has an exercise" means the same thing here.
  const levelQuizzes = useQuery({
    ...quizEditorLevelQuizzesQueryOptions({ subjectId: subject?.id ?? "", levelId: level?.id ?? "" }),
    enabled: place === "curriculum" && Boolean(subject?.id && level?.id),
  });
  const topics = buildTopicRail(levelTopics, levelQuizzes.data ?? [], {});
  const topic = topics.find((item) => item.id === topicId);
  const inCurriculum = place === "curriculum";
  // Until the level's exercises are known, a topic must not pass for one without an exercise.
  const canSubmit = inCurriculum ? Boolean(topic && levelQuizzes.data) : Boolean(title.trim());

  const submit = async () => {
    if (inCurriculum && topic?.quizId) {
      onCreated(topic.quizId);
      return;
    }
    try {
      const { quizId } = await createQuiz.mutateAsync(
        inCurriculum && topic && subject && level
          // As the editor does on a topic's first save: the exercise is named after its topic.
          ? { title: topic.label, subtitle: topic.label, kind, subjectId: subject.id, levelId: level.id, categoryId: topic.id, idempotencyKey }
          : { title: title.trim(), kind, offCurriculum: true, collectionLabel: collectionLabel.trim() || undefined, idempotencyKey },
      );
      onCreated(quizId);
    } catch (error) {
      toast.error(copy.offCurriculum.createError, { description: error instanceof Error ? error.message : undefined });
    }
  };

  return (
    <ErgDialog
      open
      onClose={onClose}
      title={copy.createExercise.dialogTitle}
      actions={
        <>
          <ErgButton variant="text" onClick={onClose}>{copy.cancel}</ErgButton>
          <ErgButton onClick={() => void submit()} loading={createQuiz.isPending} disabled={!canSubmit}>
            {inCurriculum && topic?.quizId ? copy.createExercise.openExisting : copy.offCurriculum.confirm}
          </ErgButton>
        </>
      }
    >
      <Stack sx={{ gap: 2 }}>
        <ChoiceGroup label={copy.createExercise.placeLabel} value={place} options={copy.createExercise.place} onChange={(next) => setPlace(next === "offCurriculum" ? "offCurriculum" : "curriculum")} />
        {inCurriculum ? (
          <>
            <ErgSelect
              size="small"
              label={copy.subjectLabel}
              value={subject?.id ?? ""}
              options={subjects.map((item) => ({ label: item.label, value: item.id }))}
              onChange={(event) => { setSubjectId(event.target.value); setLevelId(""); setTopicId(""); }}
            />
            <ErgSelect
              size="small"
              label={copy.levelLabel}
              value={level?.id ?? ""}
              options={(subject?.levels ?? []).map((item) => ({ label: item.label, value: item.id }))}
              onChange={(event) => { setLevelId(event.target.value); setTopicId(""); }}
            />
            <ErgSelect
              size="small"
              label={copy.topicLabel}
              value={topic?.id ?? ""}
              disabled={!topics.length}
              options={topics.map((item) => ({ label: item.quizId ? `${item.label} · ${copy.createExercise.topicHasExercise}` : item.label, value: item.id }))}
              onChange={(event) => setTopicId(event.target.value)}
            />
            <Typography variant="body2" color="text.secondary">
              {!levelTopics.length ? copy.createExercise.noTopics : topic?.quizId ? copy.createExercise.existingHint : copy.createExercise.curriculumHint}
            </Typography>
          </>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary">{copy.offCurriculum.dialogDescription}</Typography>
            <ErgTextField autoFocus size="small" label={copy.offCurriculum.titleLabel} value={title} onChange={(event) => setTitle(event.target.value)} />
            <ErgTextField
              size="small"
              label={copy.offCurriculum.collectionLabel}
              value={collectionLabel}
              onChange={(event) => setCollectionLabel(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 120 } }}
            />
          </>
        )}
        {inCurriculum && topic?.quizId ? null : (
          <ChoiceGroup label={copy.quizKindLabel} value={kind} options={copy.quizKind} onChange={(next) => setKind(next === "test" ? "test" : "train")} />
        )}
      </Stack>
    </ErgDialog>
  );
}
