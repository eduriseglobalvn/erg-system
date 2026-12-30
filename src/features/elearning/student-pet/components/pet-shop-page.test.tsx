import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const petApi = vi.hoisted(() => ({ feedPet: vi.fn() }));
const walletApi = vi.hoisted(() => ({ buyPetItem: vi.fn(), loadMyWallet: vi.fn(), loadMyWalletHistory: vi.fn(), wearPetItems: vi.fn() }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({ ...petApi, studentPetKeys: { mine: (id: string) => ["pet", id] } }));
vi.mock("@/features/elearning/student-pet/api/student-wallet-api", () => ({ ...walletApi, studentWalletKeys: { mine: (id: string) => ["wallet", id], history: (id: string) => ["wallet", id, "history"] } }));

import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import type { StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import PetShopPage from "./pet-shop-page";

const pet: StudentPet = {
  warmth: 30, hatchWarmth: 30, firstPick: false, paused: false, hatched: true, hatchedAt: null, species: "cu", name: "Bông", growth: 60, stage: 2, stageFrom: 50, nextStageAt: 150,
  bonusPct: 5, seeds: 0, fullness: 40, sad: false, hatchStats: null, recent: [], streak: 0, streakDays: [], hungryDays: 0, leftPet: null,
  eggElement: null, eggRarity: null, eggs: [], restingPet: null, answerBank: 0, collected: ["cu"],
};
const wallet: StudentWallet = { coins: 100, gems: 0, earnedToday: 0, dailyCap: 100, owned: ["len"], worn: ["len"], recent: [] };

const show = async (more: Partial<StudentPet> = {}) => {
  render(<QueryClientProvider client={new QueryClient()}><PetShopPage accountId="s1" pet={{ ...pet, ...more }} mobile onDoAssignments={vi.fn()} /></QueryClientProvider>);
  await screen.findByRole("tab", { name: "Đồ mặc" });
};

describe("PetShopPage", () => {
  beforeEach(() => {
    [...Object.values(petApi), ...Object.values(walletApi)].forEach((fn) => fn.mockReset());
    walletApi.loadMyWallet.mockResolvedValue(wallet);
  });

  it("tries an item on without buying it, then buys it from there", async () => {
    walletApi.buyPetItem.mockResolvedValue({ ...wallet, coins: 40, owned: ["len", "bow"] });
    await show();
    fireEvent.click(screen.getByRole("tab", { name: "Đồ mặc" }));
    fireEvent.click(screen.getByRole("button", { name: "Thử Nơ" }));
    expect(screen.getByText("Thường · Mũ")).toBeInTheDocument();
    expect(walletApi.wearPetItems).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "60 xu" })[0]);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Mua" }));
    await waitFor(() => expect(walletApi.buyPetItem.mock.calls[0]?.[0]).toBe("bow"));
    expect(await screen.findByText("Bạn đã có Nơ!")).toBeInTheDocument();
  });

  it("keeps the price of an item the wallet cannot pay, with what is missing", async () => {
    await show();
    fireEvent.click(screen.getByRole("tab", { name: "Đồ mặc" }));
    expect(screen.getByRole("button", { name: /180 xu.*Thiếu 80 xu/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cởi ra" })).toBeEnabled();
  });

  it("sells food on the PET's own shelf", async () => {
    await show();
    expect(screen.getByRole("button", { name: "Cho ăn 1 hạt" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "10 xu" })).toBeEnabled();
  });

  it("shows no food to an egg", async () => {
    await show({ hatched: false, species: null, warmth: 12 });
    expect(screen.queryByRole("button", { name: /10 xu/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Làm bài để ấp trứng" })).toBeInTheDocument();
  });
});
