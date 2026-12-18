import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ buyPetEgg: vi.fn(), incubatePetEgg: vi.fn(), openPetEgg: vi.fn(), releaseRestingPet: vi.fn(), swapPets: vi.fn() }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({ ...api, studentPetKeys: { mine: (id: string) => ["pet", id] } }));
vi.mock("@/features/elearning/student-pet/api/student-wallet-api", () => ({ studentWalletKeys: { mine: (id: string) => ["wallet", id] } }));

import type { PetEgg, StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import type { StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetEggShelf } from "./pet-egg-shelf";

const egg = (id: string, more: Partial<PetEgg> = {}): PetEgg => ({ id, element: "nuoc", rarity: "B", warmth: 0, need: 45, incubating: false, ...more });
const base: StudentPet = {
  warmth: 12, hatchWarmth: 30, firstPick: true, paused: false, hatched: false, hatchedAt: null, species: null, name: null, growth: 0, stage: 1, stageFrom: 0, nextStageAt: 200,
  bonusPct: 0, seeds: 0, fullness: 0, sad: false, hatchStats: null, recent: [], streak: 0, streakDays: [], hungryDays: 0, leftPet: null,
  eggElement: null, eggRarity: null, eggs: [], restingPet: null, weeklyEggElement: "lua", weeklyEggDaysLeft: 4,
};
const companion: Partial<StudentPet> = { hatched: true, species: "cu", name: "Bông", fullness: 80 };
const wallet: StudentWallet = { coins: 340, gems: 2, earnedToday: 0, dailyCap: 100, owned: [], worn: [], recent: [] };

const show = (pet: Partial<StudentPet>) => render(
  <QueryClientProvider client={new QueryClient()}>
    <PetEggShelf accountId="s1" pet={{ ...base, ...pet }} wallet={wallet} actionOf={(o) => (o.gems > wallet.gems || o.coins > wallet.coins ? { kind: "short", text: "Thiếu" } : { kind: "buy" })} />
  </QueryClientProvider>,
);

describe("PetEggShelf", () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it("counts the first egg as a slot and buys a random egg after the confirm", async () => {
    api.buyPetEgg.mockResolvedValue(egg("e1"));
    show({});
    expect(screen.getByText("Ô trứng của bạn: 1 / 3")).toBeInTheDocument();
    expect(screen.getByText("Đang ấp · 12 / 30 câu đúng")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "150 xu" })[0]);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("190 xu")).toBeInTheDocument();
    expect(within(dialog).getByText("2 / 3")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Mua · 150 xu" }));
    await waitFor(() => expect(screen.getByText("Bạn nhận được trứng Hiếm!")).toBeInTheDocument());
    expect(api.buyPetEgg.mock.calls[0][0]).toBe("egg_random");
    // The first egg is still being hatched, so the new one waits.
    expect(screen.queryByRole("button", { name: "Bắt đầu ấp" })).not.toBeInTheDocument();
  });

  it("locks every sale when the three slots are full", () => {
    show({ ...companion, eggs: [egg("a"), egg("b"), egg("c")] });
    expect(screen.getByText("Ô trứng của bạn: 3 / 3")).toBeInTheDocument();
    screen.getAllByRole("button", { name: "Hết ô trứng" }).forEach((button) => expect(button).toBeDisabled());
    expect(screen.queryByRole("button", { name: "150 xu" })).not.toBeInTheDocument();
  });

  it("starts another egg and opens a full one only with a free PET place", async () => {
    api.incubatePetEgg.mockResolvedValue({ ...base, ...companion });
    const { unmount } = show({ ...companion, eggs: [egg("a"), egg("b", { warmth: 45, incubating: true })] });
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu ấp" }));
    await waitFor(() => expect(api.incubatePetEgg.mock.calls[0]?.[0]).toBe("a"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Mở trứng" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Mở trứng" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Trứng nở rồi!");
    unmount();
    show({ ...companion, eggs: [egg("b", { warmth: 45 })], restingPet: { species: "soi", name: null, growth: 0, stage: 1 } });
    expect(screen.queryByRole("button", { name: "Mở trứng" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cho đi cùng" })).toBeInTheDocument();
  });
});
