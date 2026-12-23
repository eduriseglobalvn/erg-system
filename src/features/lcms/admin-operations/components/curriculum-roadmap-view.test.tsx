import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import {
  CurriculumRoadmapView,
  type CurriculumRoadmapActions,
} from "./curriculum-roadmap-view";
import type { CurriculumRoadmapStage } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";

const mockActions: CurriculumRoadmapActions = {
  onCreateLevel: vi.fn(),
  onOpenTeachingPlan: vi.fn(),
  onCreateTopic: vi.fn(),
  onCreateLesson: vi.fn(),
  onEditFolder: vi.fn(),
  onDeleteFolder: vi.fn(),
};

describe("CurriculumRoadmapView", () => {
  it("renders empty state with prominent create level button when there are no stages", () => {
    render(
      <CurriculumRoadmapView
        stages={[]}
        subjectTitle="Địa Lý"
        query=""
        selectedTarget={null}
        onOpenFolder={vi.fn()}
        actions={mockActions}
      />,
    );

    expect(screen.getByText("Chưa có module nào trong Địa Lý")).toBeInTheDocument();
    const createBtn = screen.getByRole("button", { name: /Tạo module đầu tiên cho Địa Lý/i });
    expect(createBtn).toBeInTheDocument();

    fireEvent.click(createBtn);
    expect(mockActions.onCreateLevel).toHaveBeenCalledTimes(1);
  });

  it("renders pure curriculum roadmap with Level, Topic, Lesson and structural action buttons", () => {
    const stages: CurriculumRoadmapStage[] = [
      {
        level: {
          id: "group-category-lvl1",
          title: "Level 1: Địa lý đại cương",
          description: "Nền tảng kiến thức tự nhiên",
          role: "level",
          status: "published",
          summary: { levels: 1, topics: 1, lectures: 0, documents: 0, exercises: 0, totalContent: 0, published: 0, draft: 0, hidden: 0 },
          pathLabels: ["Địa Lý", "Level 1: Địa lý đại cương"],
          target: { type: "node", id: "group-category-lvl1" },
        },
        topics: [
          {
            id: "topic-1",
            title: "Chủ đề 1: Vũ trụ và Trái Đất",
            lessons: [
              {
                folder: {
                  id: "lesson-sec-1",
                  title: "Bài 1: Khái niệm bản đồ",
                  role: "topic",
                  summary: { levels: 0, topics: 0, lectures: 0, documents: 0, exercises: 0, totalContent: 0, published: 0, draft: 0, hidden: 0 },
                  pathLabels: ["Địa Lý", "Level 1", "Chủ đề 1"],
                  target: { type: "node", id: "lesson-sec-1" },
                },
                content: [],
              },
            ],
          },
        ],
      },
    ];

    render(
      <CurriculumRoadmapView
        stages={stages}
        subjectTitle="Địa Lý"
        query=""
        selectedTarget={null}
        onOpenFolder={vi.fn()}
        actions={mockActions}
      />,
    );

    // Verify roadmap headers and structural hierarchy
    expect(screen.getByText("Bản đồ cấu trúc môn học")).toBeInTheDocument();
    expect(screen.getByText("Level 1: Địa lý đại cương")).toBeInTheDocument();
    expect(screen.getByText("Chủ đề 1: Vũ trụ và Trái Đất")).toBeInTheDocument();
    expect(screen.getByText("Bài 1: Khái niệm bản đồ")).toBeInTheDocument();

    // Verify pure structure buttons: + Chủ đề, + Bài học
    const addTopicButtons = screen.getAllByRole("button", { name: /Chủ đề/i });
    expect(addTopicButtons.length).toBeGreaterThan(0);
    const addLessonButtons = screen.getAllByRole("button", { name: /Bài học/i });
    expect(addLessonButtons.length).toBeGreaterThan(0);

    // Verify no lecture/file/quiz attachment buttons
    expect(screen.queryByRole("button", { name: /Bài giảng/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tài liệu/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bài tập/i })).not.toBeInTheDocument();

    // Verify clicking add topic calls onCreateTopic with the level folder
    fireEvent.click(addTopicButtons[0]);
    expect(mockActions.onCreateTopic).toHaveBeenCalledWith(stages[0].level);

    // Mỗi module có nút KCT riêng: không cần "chọn" module trước.
    fireEvent.click(screen.getByRole("button", { name: /Khung chương trình của/ }));
    expect(mockActions.onOpenTeachingPlan).toHaveBeenCalledWith(stages[0].level);
  });

  it("renders quick-add action buttons for exercises and resources when provided in actions", () => {
    const onAddExercise = vi.fn();
    const onAddResource = vi.fn();

    const stages: CurriculumRoadmapStage[] = [
      {
        level: {
          id: "group-category-lvl1",
          title: "Level 1: Địa lý đại cương",
          role: "level",
          status: "published",
          summary: { levels: 1, topics: 1, lectures: 0, documents: 0, exercises: 0, totalContent: 0, published: 0, draft: 0, hidden: 0 },
          pathLabels: ["Địa Lý", "Level 1"],
          target: { type: "node", id: "group-category-lvl1" },
        },
        topics: [
          {
            id: "topic-1",
            title: "Chủ đề 1: Trái Đất",
            lessons: [
              {
                folder: {
                  id: "lesson-sec-1",
                  title: "Bài 1: Khái niệm bản đồ",
                  role: "topic",
                  summary: { levels: 0, topics: 0, lectures: 0, documents: 0, exercises: 0, totalContent: 0, published: 0, draft: 0, hidden: 0 },
                  pathLabels: ["Địa Lý", "Level 1", "Chủ đề 1"],
                  target: { type: "node", id: "lesson-sec-1" },
                },
                content: [],
              },
            ],
          },
        ],
      },
    ];

    render(
      <CurriculumRoadmapView
        stages={stages}
        subjectTitle="Địa Lý"
        query=""
        selectedTarget={null}
        onOpenFolder={vi.fn()}
        actions={{
          ...mockActions,
          onAddExercise,
          onAddResource,
        }}
      />,
    );

    const addExerciseBtn = screen.getByRole("button", { name: /Gắn bài tập cho bài học này/i });
    const addResourceBtn = screen.getByRole("button", { name: /Gắn tài liệu/i });

    expect(addExerciseBtn).toBeInTheDocument();
    expect(addResourceBtn).toBeInTheDocument();
    expect(screen.getByText("+ Bài tập")).toBeInTheDocument();
    expect(screen.getByText("+ Tài liệu")).toBeInTheDocument();

    fireEvent.click(addExerciseBtn);
    expect(onAddExercise).toHaveBeenCalledWith(stages[0].topics[0].lessons[0].folder);

    fireEvent.click(addResourceBtn);
    expect(onAddResource).toHaveBeenCalledWith(stages[0].topics[0].lessons[0].folder);
  });
});
