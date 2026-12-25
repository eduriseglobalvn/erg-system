import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const loadMyPet = vi.hoisted(() => vi.fn());
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({ loadMyPet, studentPetKeys: { mine: (id: string) => ["pet", id] } }));

import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { QuizPetResult } from "./pet-growth";

const START = "2026-12-24T01:00:00Z";
const event = (assignmentId: string, at: string, growthDelta: number): StudentPet["recent"][number] =>
  ({ id: `${assignmentId}-${at}`, kind: "SUBMIT", assignmentId, assignmentTitle: "Bài 1", warmthDelta: 0, growthDelta, seedsDelta: 1, bonusPct: 0, at, streak: null });
const pet: StudentPet = {
  warmth: 30, hatchWarmth: 30, firstPick: false, paused: false, hatched: true, hatchedAt: START, species: "cu", name: "Bông", growth: 30, stage: 1, stageFrom: 0, nextStageAt: 50,
  bonusPct: 3, seeds: 0, fullness: 80, sad: false, hatchStats: null, recent: [], streak: 0, streakDays: [], hungryDays: 0, leftPet: null,
  eggElement: null, eggRarity: null, eggs: [], restingPet: null, weeklyEggElement: "lua", weeklyEggDaysLeft: 4, answerBank: 0, collected: [],
};

const show = (data: Partial<StudentPet>, assignmentId: string | null) => {
  loadMyPet.mockResolvedValue({ ...pet, ...data });
  render(<QueryClientProvider client={new QueryClient()}><QuizPetResult accountId="s1" assignmentId={assignmentId} startedAt={START} /></QueryClientProvider>);
};

describe("QuizPetResult", () => {
  it("shows the EXP of this hand-in, not of another assignment or an earlier attempt, and what is left to the next level and what it gives", async () => {
    show({ recent: [event("a2", "2026-12-24T01:10:00Z", 14), event("a1", "2026-12-23T01:10:00Z", 12), event("a1", "2026-12-24T01:20:00Z", 18)] }, "a1");
    expect(await screen.findByText("+18 EXP")).toBeInTheDocument();
    expect(screen.getByText("30 / 50 EXP")).toBeInTheDocument();
    expect(screen.getByText("Còn 20 EXP, khoảng 1 bài điểm 10")).toBeInTheDocument();
    expect(screen.getByText("Lên cấp 2")).toBeInTheDocument();
    expect(screen.getByText("Cấp 2: +5% XP · Tự đi dạo quanh màn hình")).toBeInTheDocument();
  });

  it("says why a redo shows no EXP, and the daily cap on a self-practice run", async () => {
    show({ recent: [event("a1", "2026-12-23T01:10:00Z", 12)] }, "a1");
    expect(await screen.findByText(/PET chỉ nhận EXP ở lần nộp đầu/)).toBeInTheDocument();
    show({}, null);
    expect(await screen.findByText("Tự ôn: mỗi câu đúng +1 EXP cho PET, tối đa 10 EXP mỗi ngày.")).toBeInTheDocument();
  });

  it("shows the egg's answers before the hatch", async () => {
    show({ hatched: false, species: null, warmth: 12 }, "a1");
    expect(await screen.findByText("12/30 câu đúng")).toBeInTheDocument();
  });
});
