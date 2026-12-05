import { useMemo } from "react";

import type { CurriculumRoadmapActions } from "@/features/lcms/admin-operations/components/curriculum-roadmap-view";
import { findNode } from "@/features/lcms/admin-operations/components/learning-resource-authoring-utils";
import type { StudioNode, StudioSubject } from "@/features/lcms/admin-operations/types/learning-resource-authoring";
import type { CurriculumFolder } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";

export function useRoadmapActions({
  onCreateChild,
  onCreateRoot,
  onCreateTopic,
  onDeleteNodeSelection,
  onDeleteResource,
  onDeleteSubject,
  onEditNodeSelection,
  onEditResource,
  onEditSubject,
  onOpenTeachingPlan,
  onSelectNode,
  selectedSubject,
}: {
  onCreateChild: (option?: "section" | "lecture" | "exercise" | "resource") => void;
  onCreateRoot: () => void;
  onCreateTopic: () => void;
  onDeleteNodeSelection: (node: StudioNode) => void;
  onDeleteResource: (lesson: { id: string; title: string }) => void;
  onDeleteSubject: () => void;
  onEditNodeSelection: (node: StudioNode) => void;
  onEditResource: (resourceId: string) => void;
  onEditSubject: () => void;
  onOpenTeachingPlan: (levelFolder: CurriculumFolder) => void;
  onSelectNode: (id: string) => void;
  selectedSubject?: StudioSubject;
}): CurriculumRoadmapActions {
  return useMemo(
    () => ({
      onCreateLevel: onCreateRoot,
      onOpenTeachingPlan,
      onCreateTopic: (levelFolder: CurriculumFolder) => {
        if (levelFolder.target.type === "node") {
          onSelectNode(levelFolder.target.id);
        }
        onCreateTopic();
      },
      onCreateLesson: (topicFolder: CurriculumFolder) => {
        if (topicFolder.target.type === "node") {
          onSelectNode(topicFolder.target.id);
        }
        onCreateChild("lecture");
      },
      onAddExercise: (lessonFolder: CurriculumFolder) => {
        if (lessonFolder.target.type === "node") {
          onSelectNode(lessonFolder.target.id);
        }
        onCreateChild("exercise");
      },
      onAddResource: (lessonFolder: CurriculumFolder) => {
        if (lessonFolder.target.type === "node") {
          onSelectNode(lessonFolder.target.id);
        }
        onCreateChild("resource");
      },
      onEditFolder: (folder: CurriculumFolder) => {
        if (folder.target.type === "node") {
          const node = selectedSubject ? findNode(selectedSubject.tree, folder.target.id) : undefined;
          if (node) {
            onEditNodeSelection(node);
            return;
          }
        }
        if (folder.target.type === "resource") {
          onEditResource(folder.target.id);
          return;
        }
        if (folder.target.type === "subject") {
          onEditSubject();
        }
      },
      onDeleteFolder: (folder: CurriculumFolder) => {
        if (folder.target.type === "node") {
          const node = selectedSubject ? findNode(selectedSubject.tree, folder.target.id) : undefined;
          if (node) {
            onDeleteNodeSelection(node);
            return;
          }
        }
        // Bài học tạo từ KCT là tài nguyên, không phải nút taxonomy: xoá bằng API tài nguyên.
        if (folder.target.type === "resource") {
          onDeleteResource({ id: folder.target.id, title: folder.title });
          return;
        }
        if (folder.target.type === "subject") {
          onDeleteSubject();
        }
      },
    }),
    [
      onCreateChild,
      onCreateRoot,
      onCreateTopic,
      onDeleteNodeSelection,
      onDeleteResource,
      onDeleteSubject,
      onEditNodeSelection,
      onEditResource,
      onEditSubject,
      onOpenTeachingPlan,
      onSelectNode,
      selectedSubject,
    ],
  );
}
