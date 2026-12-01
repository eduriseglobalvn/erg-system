import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { QuizEditorDraftDocument } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-api";
import { useDiscardUntouchedQuestion } from "@/features/lcms/quiz/quiz-editor/hooks/use-discard-untouched-question";
import { useQuizEditorState } from "@/features/lcms/quiz/quiz-editor/hooks/use-quiz-editor-state";
import type { QuizEditorSlide } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";

const slide = (id: string) => ({ id, title: id, kind: "multiple-choice", status: "draft" }) as unknown as QuizEditorSlide;
const draft = { tree: [{ id: "g1", title: "g1", rule: "all", randomCount: 0, slides: [slide("a"), slide("b")] }] } as unknown as QuizEditorDraftDocument;

function setup() {
  const view = renderHook(({ editorOpen }) => {
    const state = useQuizEditorState(draft);
    const track = useDiscardUntouchedQuestion({ groups: state.groups, selectedSlideId: state.selectedSlide?.id ?? null, editorOpen, removeSlides: state.removeSlides });
    return { state, add: () => track(state.addQuestion("multiple-choice", state.selectedSlide?.id)) };
  }, { initialProps: { editorOpen: true } });
  const ids = () => view.result.current.state.groups[0].slides.map((item) => item.id);
  return { ...view, ids };
}

describe("useDiscardUntouchedQuestion (Thêm câu then leaving)", () => {
  it("takes an untouched new question out when another question is selected, and keeps that selection", () => {
    const { result, ids } = setup();
    act(() => result.current.add());
    expect(ids()).toHaveLength(3);
    act(() => result.current.state.markAllAsSavedDraft()); // an autosave only changes the status
    act(() => result.current.state.selectSlide("g1", "b"));
    expect(ids()).toEqual(["a", "b"]);
    expect(result.current.state.selectedSlide?.id).toBe("b");
  });

  it("takes it out when the editor closes", () => {
    const { result, rerender, ids } = setup();
    act(() => result.current.add());
    rerender({ editorOpen: false });
    expect(ids()).toEqual(["a", "b"]);
  });

  it("keeps a new question the user typed into", () => {
    const { result, rerender, ids } = setup();
    act(() => result.current.add());
    const added = ids()[1];
    act(() => result.current.state.replaceSelectedSlide((current) => ({ ...current, title: "Thủ đô?" })));
    act(() => result.current.state.selectSlide("g1", "b"));
    rerender({ editorOpen: false });
    expect(ids()).toEqual(["a", added, "b"]);
  });

  it("adding again from an untouched new question replaces it instead of piling up blanks", () => {
    const { result, ids } = setup();
    act(() => result.current.add());
    act(() => result.current.add());
    expect(ids()).toHaveLength(3);
    expect(result.current.state.selectedSlide?.id).toBe(ids()[1]);
  });
});
