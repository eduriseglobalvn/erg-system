import { renderHook } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import type { CurriculumFolder } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { useRoadmapActions } from "./use-roadmap-actions";

test("the lesson row's edit and delete buttons act on the lesson resource", () => {
  const onDeleteResource = vi.fn();
  const onEditResource = vi.fn();
  const noop = vi.fn();
  const { result } = renderHook(() =>
    useRoadmapActions({
      onCreateChild: noop, onCreateRoot: noop, onCreateTopic: noop, onDeleteNodeSelection: noop, onDeleteResource,
      onDeleteSubject: noop, onEditNodeSelection: noop, onEditResource, onEditSubject: noop, onOpenTeachingPlan: noop, onSelectNode: noop,
    }),
  );

  result.current.onEditFolder({ id: "x", title: "Bài 1", target: { type: "resource", id: "res-1" } } as CurriculumFolder);
  expect(onEditResource).toHaveBeenCalledWith("res-1");

  result.current.onDeleteFolder({ id: "x", title: "Bài 1", target: { type: "resource", id: "res-1" } } as CurriculumFolder);

  expect(onDeleteResource).toHaveBeenCalledWith({ id: "res-1", title: "Bài 1" });
  expect(noop).not.toHaveBeenCalled();
});
