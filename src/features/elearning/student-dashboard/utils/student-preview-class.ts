/** Search param that keeps the class a teacher previews the student portal as (survives reload). */
export const PREVIEW_CLASS_PARAM = "previewClass";

export function readPreviewClassId(search: string): string {
  return new URLSearchParams(search).get(PREVIEW_CLASS_PARAM)?.trim() ?? "";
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
