import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { hatchSummary, PetChooseDialog } from "./pet-choose-dialog";

vi.mock("@/features/elearning/student-pet/components/pet-art", () => ({ PetFigure: () => null }));

const pet = { name: null, growth: 0, stage: 1, hatchWarmth: 20, hatchStats: { onTime: 0, averageScore: null, early: 0 } } as unknown as StudentPet;

it("offers only the four first species, none picked until the student taps one", () => {
  const onChoose = vi.fn();
  render(<PetChooseDialog open pet={pet} saving={false} onClose={vi.fn()} onChoose={onChoose} />);
  expect(screen.getAllByRole("radio")).toHaveLength(4);
  expect(screen.queryAllByRole("radio", { checked: true })).toHaveLength(0);
  expect(screen.getByRole("button", { name: "Chọn 1 thú ở trên" })).toBeDisabled();

  fireEvent.click(screen.getByRole("radio", { name: "Sư tử" }));
  fireEvent.click(screen.getByRole("button", { name: /Xem sư tử lớn lên/ }));
  expect(screen.getByRole("tab", { name: "Cấp 6" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Chọn sư tử", hidden: true }));
  expect(onChoose).toHaveBeenCalledWith("sutu", null);
});

it("does not count hand-ins for an egg hatched by self-study alone", () => {
  expect(hatchSummary(pet)).toBe("Bạn đã ấp đủ 20° nhờ Tự ôn.");
  expect(hatchSummary({ ...pet, hatchStats: { onTime: 3, averageScore: 8.5, early: 1 } })).toBe("Bạn đã nộp đúng hạn 3 bài, điểm trung bình 8,5, 1 bài nộp sớm.");
});
