import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { I18nProvider } from "@/platform/i18n";
import type { TopicRow } from "@/features/lcms/quiz/quiz-editor/model/topic-rail";
import type { QuizEditorSlide } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";
import { QuestionTable } from "./question-table";
import type { QuestionListRow } from "./question-table-row";

const choice = (id: string, label: string, correct = false) => ({ id, label, correct });
const ready: QuizEditorSlide = { id: "s1", title: "2 + 2 = ?", kind: "multiple-choice", status: "draft", choices: [choice("a", "4", true), choice("b", "5")] };
const missing: QuizEditorSlide = { id: "s2", title: "", kind: "matching", status: "unsaved" };
const topic = (id: string, label: string): TopicRow => ({ id, label, quizId: `q-${id}`, questionCount: 1, lifecycle: "draft", slides: [] });

const topicRows: QuestionListRow[] = [
  { slide: ready, number: 1, groupId: "g1", topic: null, onServer: true },
  { slide: missing, number: 2, groupId: "g1", topic: null, onServer: false },
];

function renderTable(props: Partial<Parameters<typeof QuestionTable>[0]> = {}) {
  const handlers = { onAdd: vi.fn(), onOpenRow: vi.fn() };
  render(
    <I18nProvider>
      <QuestionTable rows={topicRows} topicLabel="Phân số" {...handlers} {...props} />
    </I18nProvider>,
  );
  return handlers;
}

const bodyRows = () => screen.getAllByRole("row").slice(1);

describe("QuestionTable", () => {
  it("shows #, question, type, readiness and the cloud, with no topic column or checkboxes", () => {
    renderTable();
    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["#", "Câu hỏi", "Dạng", "Mức sẵn sàng", "Máy chủ"]);
    const [first, second] = bodyRows();
    expect(within(first!).getByText("2 + 2 = ?")).toBeInTheDocument();
    expect(within(first!).getByText("Một đáp án")).toBeInTheDocument();
    expect(within(first!).getByText("Sẵn sàng")).toBeInTheDocument();
    expect(within(first!).getByTitle("Đã lên máy chủ")).toBeInTheDocument();
    expect(within(second!).getByText("Ghép cặp")).toBeInTheDocument();
    expect(within(second!).getByText(/^Chưa có đề bài/)).toBeInTheDocument();
    expect(within(second!).getByTitle("Chưa lên máy chủ")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("filters to the questions still missing something, and by title", () => {
    renderTable();
    fireEvent.click(screen.getByRole("button", { name: "Còn thiếu" }));
    expect(bodyRows()).toHaveLength(1);
    expect(within(bodyRows()[0]!).getByText("Ghép cặp")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tất cả" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Tìm câu hỏi" }), { target: { value: "2 + 2" } });
    expect(bodyRows()).toHaveLength(1);
    expect(within(bodyRows()[0]!).getByText("2 + 2 = ?")).toBeInTheDocument();
  });

  it("names the topic on the add button and opens the editor from a row", () => {
    const { onAdd, onOpenRow } = renderTable();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi vào “Phân số”" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("2 + 2 = ?"));
    expect(onOpenRow).toHaveBeenCalledWith(topicRows[0]);
    // A focusable row says what Enter does.
    expect(screen.getByRole("row", { name: "Mở câu 2: (Chưa có đề bài)" })).toHaveAttribute("tabindex", "0");
  });

  it("in Tất cả shows each row's own topic, and adding still works", () => {
    const rows: QuestionListRow[] = [
      { slide: ready, number: 1, groupId: null, topic: topic("t1", "Phân số"), onServer: true },
      { slide: { ...ready, id: "s9", title: "Tam giác" }, number: 2, groupId: null, topic: topic("t2", "Hình học"), onServer: true },
    ];
    const { onOpenRow, onAdd } = renderTable({ rows, topicLabel: null });
    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["#", "Câu hỏi", "Chủ đề", "Dạng", "Mức sẵn sàng", "Máy chủ"]);
    expect(within(bodyRows()[1]!).getByText("Hình học")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Tam giác"));
    expect(onOpenRow).toHaveBeenCalledWith(rows[1]);
  });

  it("in Tất cả, a question with no topic yet picks one from its topic cell, without opening the editor", () => {
    const onAssignTopic = vi.fn();
    const rows: QuestionListRow[] = [{ slide: ready, number: 1, groupId: "g1", topic: null, onServer: false }];
    const topics = [{ id: "t1", label: "Phân số" }, { id: "t2", label: "Hình học" }];
    const { onOpenRow } = renderTable({ rows, topicLabel: null, topics, onAssignTopic, highlightSlideId: "s1" });
    fireEvent.click(screen.getByRole("button", { name: "Chọn chủ đề cho câu 1" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Hình học" }));
    expect(onAssignTopic).toHaveBeenCalledWith("s1", topics[1]);
    expect(onOpenRow).not.toHaveBeenCalled();
  });

  it("in Tất cả, two quizzes may hold the same slide id: both rows show, with no key clash", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const rows: QuestionListRow[] = [
      { slide: ready, number: 1, groupId: null, topic: topic("t1", "Phân số"), onServer: true },
      { slide: { ...ready, title: "Tam giác" }, number: 1, groupId: null, topic: topic("t2", "Hình học"), onServer: true },
    ];
    renderTable({ rows, topicLabel: null });
    expect(bodyRows()).toHaveLength(2);
    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/same key/);
    errors.mockRestore();
  });

  it("a topic with no quiz yet: empty table, still with the add button", () => {
    renderTable({ rows: [], topicLabel: "Hình học" });
    expect(bodyRows()).toHaveLength(0);
    expect(screen.getByText("Chưa có câu hỏi nào.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thêm câu hỏi vào “Hình học”" })).toBeInTheDocument();
  });

  it("shows Đã dùng per row when usage is given: packages, or — when none", () => {
    const usage = new Map([[topicRows[0]!, { question: {} as never, packages: 2 }], [topicRows[1]!, null]]);
    renderTable({ usage });
    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toContain("Đã dùng");
    const [first, second] = bodyRows();
    expect(within(first!).getByText("2 bài tập")).toBeInTheDocument();
    expect(within(second!).getByText("—")).toBeInTheDocument();
  });

  it("the selection bar counts the checked rows, moves them, makes a package and clears", () => {
    const onMove = vi.fn();
    const onCreatePackage = vi.fn();
    renderTable({ onMove, onCreatePackage });
    fireEvent.click(screen.getByRole("checkbox", { name: "Chọn câu 1" }));
    expect(screen.getByText("Đã chọn 1 câu")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Chuyển chủ đề" }));
    expect(onMove).toHaveBeenCalledWith(["s1"]);
    fireEvent.click(screen.getByRole("button", { name: "Tạo bài tập từ câu đã chọn" }));
    expect(onCreatePackage.mock.calls[0]![0]).toEqual([topicRows[0]]);
    fireEvent.click(screen.getByRole("button", { name: "Bỏ chọn" }));
    expect(screen.queryByText(/Đã chọn/)).toBeNull();
  });

  it("deletes the checked rows only after the confirm (C2)", async () => {
    const onDelete = vi.fn();
    renderTable({ onDelete });
    fireEvent.click(screen.getByRole("checkbox", { name: "Chọn câu 1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Chọn câu 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Xoá" }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Xoá 2 câu" }));
    expect(onDelete).toHaveBeenCalledWith(topicRows);
    expect(screen.queryByText(/Đã chọn/)).toBeNull();
  });

  it("in Tất cả, rows of different topics can be deleted together", async () => {
    const rows: QuestionListRow[] = [
      { slide: ready, number: 1, groupId: "g1", topic: null, onServer: true },
      { slide: { ...ready, id: "s9" }, number: 2, groupId: null, topic: topic("t2", "Hình học"), onServer: true },
    ];
    const onDelete = vi.fn();
    renderTable({ rows, topicLabel: null, onDelete });
    fireEvent.click(screen.getByRole("checkbox", { name: "Chọn tất cả câu đang hiện" }));
    fireEvent.click(screen.getByRole("button", { name: "Xoá" }));
    fireEvent.click(await screen.findByRole("button", { name: "Xoá 2 câu" }));
    expect(onDelete).toHaveBeenCalledWith(rows);
  });

  it("in Tất cả, rows can be checked for a package but not moved", () => {
    const rows: QuestionListRow[] = [{ slide: ready, number: 1, groupId: null, topic: topic("t1", "Phân số"), onServer: true }];
    renderTable({ rows, topicLabel: null, onMove: vi.fn(), onCreatePackage: vi.fn() });
    fireEvent.click(screen.getByRole("checkbox", { name: "Chọn câu 1" }));
    expect(screen.getByRole("button", { name: "Tạo bài tập từ câu đã chọn" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chuyển chủ đề" })).toBeNull();
  });

  it("Bốc ngẫu nhiên ticks ready rows only by default", () => {
    renderTable({ onCreatePackage: vi.fn() });
    fireEvent.click(screen.getByRole("button", { name: "Bốc ngẫu nhiên…" }));
    fireEvent.change(screen.getByLabelText("Số câu"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Bốc 1 câu" }));
    expect(screen.getByText("Đã chọn 1 câu")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Chọn câu 1" })).toBeChecked();
  });
});
