import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ItemCollection, PetCollection } from "./pet-collections";

describe("collections", () => {
  it("shows the hatched species by name and the others as unknown with how to get them", () => {
    render(<PetCollection collected={["sutu", "cu", "not-a-species"]} />);
    expect(screen.getByText("Đã có 2 / 18")).toBeInTheDocument();
    expect(screen.getByText("Sư tử")).toBeInTheDocument();
    expect(screen.getByText("Cú mèo nâu")).toBeInTheDocument();
    expect(screen.queryByText("Thanh Long Thần")).not.toBeInTheDocument();
    expect(screen.getAllByText("???")).toHaveLength(16);
    expect(screen.getAllByText("Trứng ngẫu nhiên, 2%")).toHaveLength(6);
    expect(screen.getAllByText("Thú đầu tiên hoặc Trứng Sử thi")).toHaveLength(3);
  });

  it("lists every item with what is owned and the price of what is missing", () => {
    render(<ItemCollection owned={["bow", "crown"]} model={{ species: "cu", stage: 2 }} />);
    expect(screen.getByText("Đã có 2 / 8")).toBeInTheDocument();
    expect(screen.getAllByText("Đã có")).toHaveLength(2);
    expect(screen.getByText("Còn thiếu · 200 xu")).toBeInTheDocument();
  });
});
