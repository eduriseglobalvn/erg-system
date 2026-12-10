import { useMutation, useQueryClient } from "@tanstack/react-query";

import { questionBankQueryKeys } from "@/features/question-bank/api/question-bank-query";
import {
  createLearningResourceTaxonomy,
  deleteLearningResourceTaxonomy,
  updateLearningResourceTaxonomy,
} from "@/features/lms/learning-resources/api/learning-resource-authoring-taxonomy-command-api";

/**
 * Topics made from the quiz editor are ordinary curriculum topics of the Level (the same REST the course structure uses),
 * for extra question sets that should not land in an existing topic. The server refuses to delete a topic that still has
 * questions, quizzes or attempts; failures surface through the global mutation toast.
 */
export function useTopicCommands({ subjectId, levelId, topicCount }: { subjectId: string; levelId: string | null; topicCount: number }) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: questionBankQueryKeys.root() });

  const create = useMutation({
    mutationFn: (label: string) =>
      createLearningResourceTaxonomy("topics", { label, subjectId, categoryId: levelId ?? "", status: "active", sortOrder: topicCount + 1 }),
    onSuccess: refresh,
  });
  const rename = useMutation({
    mutationFn: ({ id, label }: { id: string; label: string }) => updateLearningResourceTaxonomy("topics", id, { label }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteLearningResourceTaxonomy("topics", id),
    onSuccess: refresh,
  });

  if (!levelId) return null;
  return {
    create: async (label: string) => (await create.mutateAsync(label)).id,
    rename: (id: string, label: string) => rename.mutateAsync({ id, label }).then(() => undefined),
    remove: (id: string) => remove.mutateAsync(id).then(() => undefined),
  };
}

export type TopicCommands = NonNullable<ReturnType<typeof useTopicCommands>>;
