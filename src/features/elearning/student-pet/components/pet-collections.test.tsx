import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PetCollection } from "./pet-collections";

describe("collection", () => {
  it("shows every species by rarity with what is owned, and opens one up close with its levels", () => {
    render(<PetCollection collected={["sutu", "cu", "not-a-species"]} mine={{ species: "sutu", stage: 2 }} worn={[]} />);
    expect(screen.getByText("Đã có 2 / 37")).toBeInTheDocument();
    expect(screen.getByText("0 / 9")).toBeInTheDocument();
    expect(screen.getByText("Chỉ có trong trứng ngẫu nhiên")).toBeInTheDocument();
    expect(screen.getByText("Đang nuôi")).toBeInTheDocument();
    expect(screen.getAllByText("Chưa có")).toHaveLength(30);

    fireEvent.click(screen.getByRole("button", { name: "Xem Cửu Vĩ Thiên Hồ, Huyền thoại, chưa có" }));
    expect(screen.getByText("0,25%")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Nhảy múa" })).toBeInTheDocument();
    // A species not being raised opens at its last level, with a legendary's own unlock.
    expect(screen.getByText("Cấp 6 · từ 1.800 EXP · +15% XP · Hiệu ứng bùng nổ khi vui")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Cấp 1" }));
    expect(screen.getByText("Cấp 1 · từ 0 EXP · +3% XP · Vòng sáng dưới chân")).toBeInTheDocument();
  });
});
