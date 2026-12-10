import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

  const commands = () => ({ create: vi.fn().mockResolvedValue("t9"), rename: vi.fn().mockResolvedValue(undefined), remove: vi.fn().mockResolvedValue(undefined) });

  it("adds a topic from the rail and opens it", async () => {
    const onSelect = vi.fn();
    const cmd = commands();
    render(<TopicRail allCount={0} commands={cmd} onSelect={onSelect} rows={[]} selectedTopicId="all" />);
    fireEvent.click(screen.getByRole("button", { name: "Thêm chủ đề" }));
    fireEvent.change(screen.getByLabelText("Tên chủ đề"), { target: { value: "  GS6 LV3 Part 1 EN " } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo chủ đề" }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "t9", label: "GS6 LV3 Part 1 EN", quizId: null })));
    expect(cmd.create).toHaveBeenCalledWith("GS6 LV3 Part 1 EN");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("renames or deletes only topics with no questions", async () => {
    const onSelect = vi.fn();
    const cmd = commands();
    render(<TopicRail allCount={3} commands={cmd} onSelect={onSelect} rows={rows} selectedTopicId="t2" />);
    expect(screen.queryByRole("button", { name: "Sửa chủ đề Phân số" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sửa chủ đề Hình học" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Đổi tên" }));
    fireEvent.change(screen.getByLabelText("Tên chủ đề"), { target: { value: "Hình phẳng" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(cmd.rename).toHaveBeenCalledWith("t2", "Hình phẳng"));

    // The rail is aria-hidden until the closing dialog's transition ends.
    fireEvent.click(await screen.findByRole("button", { name: "Sửa chủ đề Hình học" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Xoá" }));
    fireEvent.click(screen.getByRole("button", { name: "Xoá chủ đề" }));
    await waitFor(() => expect(cmd.remove).toHaveBeenCalledWith("t2"));
    // The deleted topic was open: fall back to "Tất cả".
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(null));
  });

  it("keeps the dialog open when the server refuses", async () => {
    const cmd = { ...commands(), remove: vi.fn().mockRejectedValue(new Error("CURRICULUM_HARD_DELETE_REJECTED")) };
    render(<TopicRail allCount={3} commands={cmd} onSelect={vi.fn()} rows={rows} selectedTopicId="all" />);
    fireEvent.click(screen.getByRole("button", { name: "Sửa chủ đề Hình học" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Xoá" }));
    fireEvent.click(screen.getByRole("button", { name: "Xoá chủ đề" }));
    await waitFor(() => expect(cmd.remove).toHaveBeenCalled());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
