import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { MyPet } from "@/features/elearning/student-pet/pet-model";
import { PetCollection } from "./pet-collections";

const raised: MyPet = { id: null, species: "sutu", name: null, stage: 2, shown: true };
const kept = (id: string, species: string, shown: boolean): MyPet => ({ id, species, name: null, stage: 1, shown });
const show = (pets: MyPet[], collected: string[]) => {
  const calls = { onShow: vi.fn(), onRaise: vi.fn() };
  render(<PetCollection collected={collected} pets={pets} worn={[]} busy={false} {...calls} />);
  return calls;
};

describe("collection", () => {
  it("shows every species by rarity with what is owned, and opens one up close with its levels", () => {
    show([raised], ["sutu", "cu", "not-a-species"]);
    expect(screen.getByText("Đã có 2 / 37")).toBeInTheDocument();
    expect(screen.getByText("0 / 9")).toBeInTheDocument();
    expect(screen.getByText("Chỉ có trong trứng ngẫu nhiên")).toBeInTheDocument();
    expect(screen.getAllByText("Đang nuôi")).toHaveLength(2);
    expect(screen.getAllByText("Chưa có")).toHaveLength(30);

    fireEvent.click(screen.getByRole("button", { name: "Xem Cửu Vĩ Thiên Hồ, Huyền thoại, chưa có" }));
    expect(screen.getByText("0,25%")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Nhảy múa" })).toBeInTheDocument();
    // A species not being raised opens at its last level, with a legendary's own unlock.
    expect(screen.getByText("Cấp 6 · từ 1.800 EXP · +15% XP · Hiệu ứng bùng nổ khi vui")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Cấp 1" }));
    expect(screen.getByText("Cấp 1 · từ 0 EXP · +3% XP · Vòng sáng dưới chân")).toBeInTheDocument();
  });

  it("hides a PET on screen, and shows another only while fewer than two are", () => {
    const calls = show([raised, kept("a", "cu", true), kept("b", "meo", false)], ["sutu", "cu", "meo"]);
    expect(screen.getByText("Đang hiện 2 / 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hiện Mèo mướp" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Ẩn Sư tử" }));
    expect(calls.onShow).toHaveBeenLastCalledWith(null, false);
  });

  it("makes another PET the one being raised", () => {
    const calls = show([{ ...raised, shown: false }, kept("a", "cu", true), kept("b", "meo", false)], ["sutu", "cu", "meo"]);
    fireEvent.click(screen.getByRole("button", { name: "Hiện Mèo mướp" }));
    expect(calls.onShow).toHaveBeenLastCalledWith("b", true);
    fireEvent.click(screen.getByRole("button", { name: "Xem Mèo mướp của bạn" }));
    fireEvent.click(screen.getByRole("button", { name: "Nuôi con này" }));
    expect(calls.onRaise).toHaveBeenLastCalledWith("b");
  });
});
