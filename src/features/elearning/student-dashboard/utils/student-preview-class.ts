import { teacherPath } from "@/platform/workspaces/workspace-paths";

/** Search param that keeps the class a teacher previews the student portal as (survives reload). */
export const PREVIEW_CLASS_PARAM = "previewClass";

export function readPreviewClassId(search: string): string {
  return new URLSearchParams(search).get(PREVIEW_CLASS_PARAM)?.trim() ?? "";
}

/** The previewed class only if the teacher still teaches it; a stale or foreign id in the URL picks nothing. */
export function resolvePreviewClass<T extends { id: string }>(classes: readonly T[] | undefined, requestedId: string): T | null {
  return (requestedId && classes?.find((item) => item.id === requestedId)) || null;
}

/** Same search with the preview class set (or removed when empty); other params such as `tab` are kept. */
export function withPreviewClass(search: string, classId: string): string {
  const params = new URLSearchParams(search);
  if (classId) params.set(PREVIEW_CLASS_PARAM, classId);
  else params.delete(PREVIEW_CLASS_PARAM);
  const next = params.toString();
  return next ? `?${next}` : "";
}

export function studentPreviewHref(classId: string): string {
  return `/student${withPreviewClass("", classId)}`;
}

/** Teacher progress page opened on one assignment of the class: where the submissions are reviewed. */
export function previewSubmissionHref(classId: string, assignmentId: string): string {
  return `${teacherPath("/homework/progress")}?${new URLSearchParams({ classId, assignmentId }).toString()}`;
}
