import { foldSearchText } from "@/domain/formatters/search-text";
import type {
  CurriculumRoadmapStage,
} from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";

export function normalizeRoadmapQuery(query: string): string {
  return foldSearchText(query);
}

export function filterRoadmapStages(
  stages: CurriculumRoadmapStage[],
  query: string,
): CurriculumRoadmapStage[] {
  const normalizedQuery = normalizeRoadmapQuery(query);
  return stages
    .map((stage) => ({
      ...stage,
      topics: stage.topics
        .map((topic) => ({
          ...topic,
          lessons: normalizedQuery
            ? topic.lessons.filter((lesson) =>
                foldSearchText(`${lesson.folder.title} ${lesson.folder.description ?? ""}`).includes(normalizedQuery),
              )
            : topic.lessons,
        }))
        .filter(
          (topic) =>
            !normalizedQuery ||
            foldSearchText(topic.title).includes(normalizedQuery) ||
            topic.lessons.length > 0,
        ),
    }))
    .filter(
      (stage) =>
        !normalizedQuery ||
        foldSearchText(`${stage.level.title} ${stage.level.description ?? ""}`).includes(normalizedQuery) ||
        stage.topics.length > 0,
    );
}

export function countRoadmapTotals(stages: CurriculumRoadmapStage[]): { topics: number; lessons: number } {
  return {
    topics: stages.reduce((total, stage) => total + stage.topics.length, 0),
    lessons: stages.reduce(
      (total, stage) => total + stage.topics.reduce((count, topic) => count + topic.lessons.length, 0),
      0,
    ),
  };
}
