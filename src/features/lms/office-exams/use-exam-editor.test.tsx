import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/lms/office-exams/office-exam-api";
import type { ExamDraft } from "@/features/lms/office-exams/office-exam-types";
import { useExamEditor } from "@/features/lms/office-exams/use-exam-editor";
import { ApiClientError } from "@/lib/api-client";

vi.mock("@/features/lms/office-exams/office-exam-api", async (load) => ({ ...(await load<typeof api>()), loadOfficeExam: vi.fn(), saveOfficeExam: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const base = {
  id: "d1", examId: "mos-1", title: "Đề 1", app: "word", course: "Word 2019", minutes: 50, passScore: 700, state: "draft", version: 1, contentVersion: 1, trial: null,
  projects: [{ id: "p1", title: "Một", starter: { id: "f1", name: "a.docx", size: 9 }, answer: null, extras: [], tasks: [], suggestions: [] }],
} as unknown as ExamDraft;
const conflict = () => Object.assign(Object.create(ApiClientError.prototype) as ApiClientError, { message: "conflict", status: 409 });
const rename = (title: string) => (all: Array<{ id: string; title: string; tasks: [] }>) => all.map((item) => ({ ...item, title }));

async function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = renderHook(() => useExamEditor("d1", false), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await waitFor(() => expect(view.result.current.draft).toBeDefined());
  return view.result;
}

describe("useExamEditor", () => {
  beforeEach(() => {
    vi.mocked(api.loadOfficeExam).mockReset().mockResolvedValue(base);
    vi.mocked(api.saveOfficeExam).mockReset().mockImplementation(async (_, body) => ({ ...base, version: body.version + 1, projects: base.projects.map((project, index) => ({ ...project, ...body.projects[index] })) }));
  });

  it("saves typed text before an upload, and the upload sees the new version", async () => {
    const editor = await open();
    act(() => editor.current.change(rename("Mới") as never));
    expect(editor.current.projects[0].starter?.name).toBe("a.docx");
    const upload = vi.fn(async () => ({ ...base, version: 3 }));
    await act(async () => { await editor.current.run(upload, "lỗi"); });
    expect(vi.mocked(api.saveOfficeExam).mock.calls[0][1]).toMatchObject({ version: 1, projects: [{ id: "p1", title: "Mới" }] });
    expect(upload).toHaveBeenCalledOnce();
    expect(editor.current.dirty).toBe(false);
    expect(editor.current.draft?.version).toBe(3);
  });

  it("keeps words typed while a save is running", async () => {
    const editor = await open();
    let finish = (_: ExamDraft) => {};
    vi.mocked(api.saveOfficeExam).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    act(() => editor.current.change(rename("A") as never));
    let saving = Promise.resolve() as Promise<void>;
    act(() => { saving = editor.current.flush(); });
    await waitFor(() => expect(api.saveOfficeExam).toHaveBeenCalledOnce());
    act(() => editor.current.change(rename("AB") as never));
    await act(async () => { finish({ ...base, version: 2 }); await saving; });
    expect(editor.current.projects[0].title).toBe("AB");
    expect(editor.current.dirty).toBe(true);
  });

  it("sends the save again when only a trial result moved the version", async () => {
    const editor = await open();
    vi.mocked(api.saveOfficeExam).mockRejectedValueOnce(conflict());
    vi.mocked(api.loadOfficeExam).mockResolvedValue({ ...base, version: 2 });
    act(() => editor.current.change(rename("Mới") as never));
    await act(() => editor.current.flush());
    expect(vi.mocked(api.saveOfficeExam).mock.calls[1][1].version).toBe(2);
    expect(editor.current.conflict).toBe(false);
  });

  it("stops and keeps the text when somebody else changed the exam", async () => {
    const editor = await open();
    vi.mocked(api.saveOfficeExam).mockRejectedValueOnce(conflict());
    vi.mocked(api.loadOfficeExam).mockResolvedValue({ ...base, contentVersion: 2, version: 2 });
    act(() => editor.current.change(rename("Mới") as never));
    await act(async () => { await editor.current.flush().catch(() => undefined); });
    expect(api.saveOfficeExam).toHaveBeenCalledOnce();
    expect(editor.current.conflict).toBe(true);
    expect(editor.current.projects[0].title).toBe("Mới");
  });
});
