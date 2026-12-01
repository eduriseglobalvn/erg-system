import { useEffect, useRef } from "react";

import type { QuizEditorGroup, QuizEditorSlide } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";

// The save status flips on every autosave and says nothing about what the user typed.
const content = (slide: QuizEditorSlide) => JSON.stringify({ ...slide, status: undefined });

/**
 * A question added with "Thêm câu" in the editor and left exactly as it was made (the user moved to another question
 * or closed the editor) is taken back out, so no blank "(Chưa có đề bài)" question stays behind. Any edit keeps it.
 */
export function useDiscardUntouchedQuestion({ groups, selectedSlideId, editorOpen, removeSlides }: {
  groups: QuizEditorGroup[];
  selectedSlideId: string | null;
  editorOpen: boolean;
  removeSlides: (slideIds: readonly string[]) => void;
}) {
  // Added id → the slide as first seen after adding it (null until then).
  const pending = useRef(new Map<string, string | null>());

  useEffect(() => {
    const untouched: string[] = [];
    for (const [id, first] of pending.current) {
      const slide = groups.flatMap((group) => group.slides).find((item) => item.id === id);
      if (!slide) {
        pending.current.delete(id);
        continue;
      }
      const now = content(slide);
      if (first === null) pending.current.set(id, now);
      if (editorOpen && selectedSlideId === id) continue;
      pending.current.delete(id);
      if (first === null || first === now) untouched.push(id);
    }
    if (untouched.length) removeSlides(untouched);
  }, [groups, selectedSlideId, editorOpen, removeSlides]);

  return (slideId: string) => {
    pending.current.set(slideId, null);
  };
}
