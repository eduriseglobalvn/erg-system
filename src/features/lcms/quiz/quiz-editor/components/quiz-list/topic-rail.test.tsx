import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TopicRow } from "@/features/lcms/quiz/quiz-editor/model/topic-rail";
import { TopicRail } from "./topic-rail";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

const row = (over: Partial<TopicRow>): TopicRow => ({ id: "t1", label: "Phân số", quizId: "q1", questionCount: 3, lifecycle: "draft", slides: [], ...over });
const rows = [
  row({ id: "t1", label: "Phân số", questionCount: 3, lifecycle: "changed" }),
  row({ id: "t2", label: "Hình học", quizId: null, questionCount: 0, lifecycle: "none" }),
];

describe("TopicRail", () => {
  it("lists Tất cả first, then each topic with its count and status label", () => {
    render(<TopicRail allCount={5} onSelect={vi.fn()} rows={rows} selectedTopicId="all" />);
    const items = screen.getAllByRole("button");
    expect(items.map((item) => item.textContent)).toEqual(["Tất cả5 câu", "Phân số3 câuCó sửa chưa xuất bản", "Hình học0 câuChưa có bài"]);
    expect(items[0]).toHaveAttribute("aria-current", "true");
  });

  it("marks the selected topic and passes the clicked row, or null for Tất cả", () => {
    const onSelect = vi.fn();
    render(<TopicRail allCount={3} onSelect={onSelect} rows={rows} selectedTopicId="t2" />);
    const hinh = screen.getByRole("button", { name: /Hình học/ });
    expect(hinh).toHaveAttribute("aria-current", "true");
    expect(within(hinh).getByText("Chưa có bài")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Phân số/ }));
    expect(onSelect).toHaveBeenLastCalledWith(rows[0]);
    fireEvent.click(screen.getByRole("button", { name: /Tất cả/ }));
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it("while the Level's quiz list loads, topics cannot be picked yet (a click would start a second quiz)", () => {
    const onSelect = vi.fn();
    render(<TopicRail allCount={3} loading onSelect={onSelect} rows={rows} selectedTopicId="all" />);
    const hinh = screen.getByRole("button", { name: /Hình học/ });
    expect(hinh).toBeDisabled();
    expect(within(hinh).queryByText("Chưa có bài")).toBeNull();
    fireEvent.click(hinh);
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Tất cả/ }));
    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it("guides to the course structure when the Level has no topics, with no add-topic button", () => {
    render(<TopicRail allCount={3} onSelect={vi.fn()} rows={[]} selectedTopicId="all" />);
    expect(screen.getByText(/Level này chưa có chủ đề\. Thêm chủ đề ở/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cấu trúc môn học" })).toHaveAttribute("href", "/admin/content/structure");
    expect(screen.queryByRole("button", { name: /Thêm chủ đề/ })).toBeNull();
  });
});
