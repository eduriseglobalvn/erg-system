import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const petApi = vi.hoisted(() => ({ feedPet: vi.fn(), raisePet: vi.fn(), showPet: vi.fn() }));
const walletApi = vi.hoisted(() => ({ buyPetItem: vi.fn(), loadMyWallet: vi.fn(), loadMyWalletHistory: vi.fn(), wearPetItems: vi.fn() }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({ ...petApi, studentPetKeys: { mine: (id: string) => ["pet", id] } }));
vi.mock("@/features/elearning/student-pet/api/student-wallet-api", () => ({ ...walletApi, studentWalletKeys: { mine: (id: string) => ["wallet", id], history: (id: string) => ["wallet", id, "history"] } }));

import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import type { StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import PetShopPage from "./pet-shop-page";

const pet: StudentPet = {
  warmth: 30, hatchWarmth: 30, firstPick: false, paused: false, hatched: true, hatchedAt: null, species: "cu", name: "Bông", growth: 60, stage: 2, stageFrom: 50, nextStageAt: 150,
  bonusPct: 5, seeds: 0, fullness: 40, sad: false, hatchStats: null, recent: [], streak: 0, streakDays: [], hungryDays: 0, leftPet: null,
  eggElement: null, eggRarity: null, eggs: [], shown: true, kept: [], answerBank: 0, collected: ["cu"],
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

  it("tells the student which day took the fullness and why", async () => {
    const event = { assignmentId: null, assignmentTitle: null, warmthDelta: 0, growthDelta: 0, seedsDelta: 0, bonusPct: 0, streak: null };
    await show({ recent: [
      { ...event, id: "h", kind: "HUNGER", at: "2026-12-26T23:59:59+07:00" },
      { ...event, id: "f", kind: "FEED", seedsDelta: -1, at: "2026-12-26T21:40:00+07:00" },
    ] });
    expect(screen.getByText("26/12 · Hết ngày còn bài chưa nộp").nextSibling).toHaveTextContent("−20% no bụng");
    expect(screen.getByText("26/12 · Cho ăn 1 hạt").nextSibling).toHaveTextContent("+25% no bụng");
    expect(screen.getByText(/Nộp hết bài thì không giảm/)).toBeInTheDocument();
  });

  it("sends which PET to hide", async () => {
    petApi.showPet.mockResolvedValue({ ...pet, shown: false });
    await show({ kept: [{ id: "k1", species: "meo", name: null, growth: 0, stage: 1, shown: true }] });
    fireEvent.click(screen.getByRole("tab", { name: "Bộ sưu tập" }));
    fireEvent.click(screen.getByRole("button", { name: "Ẩn Mèo mướp" }));
    await waitFor(() => expect(petApi.showPet.mock.calls[0]?.[0]).toEqual({ petId: "k1", shown: false }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Ẩn Bông" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Ẩn Bông" }));
    await waitFor(() => expect(petApi.showPet.mock.calls[1]?.[0]).toEqual({ petId: null, shown: false }));
  });

  it("shows no food to an egg", async () => {
    await show({ hatched: false, species: null, warmth: 12 });
    expect(screen.queryByRole("button", { name: /10 xu/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Làm bài để ấp trứng" })).toBeInTheDocument();
  });

  it("opens on the shelf it was asked for", async () => {
    render(<QueryClientProvider client={new QueryClient()}><PetShopPage accountId="s1" pet={pet} mobile firstShelf="pets" onDoAssignments={vi.fn()} /></QueryClientProvider>);
    expect(await screen.findByRole("tab", { name: "Bộ sưu tập", selected: true })).toBeInTheDocument();
  });

  it("offers food for coins to a starving PET without seeds, and warns before a feeding that is partly lost", async () => {
    await show({ fullness: 0, hungryDays: 1 });
    expect(screen.getByRole("alert")).toHaveTextContent("Mua thức ăn 10 xu ngay bên dưới");
    cleanup();
    await show({ fullness: 90 });
    expect(screen.getByText(/chỉ thêm 10%, không đủ 25%/)).toBeInTheDocument();
  });
});
