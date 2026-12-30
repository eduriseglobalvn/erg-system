import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ loadMyPet: vi.fn() }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({ ...api, studentPetKeys: { mine: (id: string) => ["pet", id] } }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getAuthScope: () => ({ portal: "elearning", accountId: "s1" }) }));

import { chosenPet } from "@/features/games/climb/student/chosen-pet";
import { ClimbHero } from "@/features/games/climb/student/climb-hero";

const KEPT_UNDER = `erg.climb.pet.${"s1"}`;
const show = (pet: object) => {
  api.loadMyPet.mockResolvedValue(pet);
  return render(<QueryClientProvider client={new QueryClient()}><ClimbHero /></QueryClientProvider>);
};
const two = { hatched: true, species: "shiba", name: "Mực", stage: 3, shown: true, kept: [{ id: "k", species: "soi", name: null, growth: 0, stage: 2, shown: false }] };

describe("ClimbHero", () => {
  beforeEach(() => localStorage.clear());

  it("offers the knight and each PET the student has, and keeps the choice", async () => {
    show(two);
    const mine = await screen.findByRole("button", { name: "PET Mực" });
    expect(screen.getByRole("button", { name: "Nhân vật mặc định" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(mine);
    expect(mine).toHaveAttribute("aria-pressed", "true");
    expect(chosenPet()).toBe("shiba:3");
    fireEvent.click(screen.getByRole("button", { name: "PET Sói xám" }));
    expect(chosenPet()).toBe("soi:2");
    fireEvent.click(screen.getByRole("button", { name: "Nhân vật mặc định" }));
    expect(chosenPet()).toBeUndefined();
  });

  it("shows no choice to a student whose egg has not hatched", async () => {
    show({ hatched: false, species: null, name: null, stage: 1, shown: true, kept: [] });
    await vi.waitFor(() => expect(api.loadMyPet).toHaveBeenCalled());
    expect(screen.queryByRole("group", { name: "Chọn nhân vật" })).toBeNull();
  });

  it("goes back to the knight when the kept PET is no longer the student's", async () => {
    localStorage.setItem(KEPT_UNDER, "kylan:6");
    show(two);
    await screen.findByRole("button", { name: "PET Mực" });
    await vi.waitFor(() => expect(chosenPet()).toBeUndefined());
    expect(screen.getByRole("button", { name: "Nhân vật mặc định" })).toHaveAttribute("aria-pressed", "true");
  });
});
