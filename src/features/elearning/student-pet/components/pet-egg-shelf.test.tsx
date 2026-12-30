import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ buyPetEgg: vi.fn(), incubatePetEgg: vi.fn(), openPetEgg: vi.fn(), releaseRestingPet: vi.fn(), swapPets: vi.fn() }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({ ...api, studentPetKeys: { mine: (id: string) => ["pet", id] } }));
vi.mock("@/features/elearning/student-pet/api/student-wallet-api", () => ({ studentWalletKeys: { mine: (id: string) => ["wallet", id] } }));

import { markClimbsSeen, newClimb } from "@/features/elearning/student-pet/pet-model";
import type { PetEgg, StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import type { StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetEggShelf } from "./pet-egg-shelf";

const egg = (id: string, more: Partial<PetEgg> = {}): PetEgg => ({ id, element: "nuoc", rarity: "B", warmth: 0, need: 45, incubating: false, climbs: false, tet: false, ...more });
const base: StudentPet = {
  warmth: 12, hatchWarmth: 30, firstPick: true, paused: false, hatched: false, hatchedAt: null, species: null, name: null, growth: 0, stage: 1, stageFrom: 0, nextStageAt: 200,
  bonusPct: 0, seeds: 0, fullness: 0, sad: false, hatchStats: null, recent: [], streak: 0, streakDays: [], hungryDays: 0, leftPet: null,
  eggElement: null, eggRarity: null, eggs: [], restingPet: null, answerBank: 0, collected: [],
};
const companion: Partial<StudentPet> = { hatched: true, species: "cu", name: "Bông", fullness: 80 };
const wallet: StudentWallet = { coins: 640, gems: 2, earnedToday: 0, dailyCap: 100, owned: [], worn: [], recent: [] };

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
    expect(screen.getByText("Đang ấp · 12° / 30°")).toBeInTheDocument();
    // The common egg is cheaper than the random one (#331).
    expect(screen.getByRole("button", { name: "250 xu" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "400 xu" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("240 xu")).toBeInTheDocument();
    expect(within(dialog).getByText("2 / 3")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Mua · 400 xu" }));
    await waitFor(() => expect(screen.getByText("Bạn nhận được trứng Hiếm!")).toBeInTheDocument());
    expect(api.buyPetEgg.mock.calls[0][0]).toBe("egg_random");
    // The first egg is still being hatched, so the new one waits its turn by itself.
    expect(screen.getByText("Trứng tự ấp khi quả trước đủ ấm.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ấp quả này trước" })).not.toBeInTheDocument();
  });

  it("shows the egg that is filling, the paused one and the answers kept for the next egg", () => {
    show({ ...companion, answerBank: 12, eggs: [egg("a", { warmth: 10, incubating: true }), egg("b", { warmth: 7 }), egg("c")] });
    expect(screen.getByText("Đang ấp · 10° / 45°")).toBeInTheDocument();
    expect(screen.getByText("Tạm dừng · 7° / 45°")).toBeInTheDocument();
    expect(screen.getByText("Chờ ấp · 0° / 45°")).toBeInTheDocument();
    expect(screen.getByText("Bạn đang để dành 12° (tối đa 100°). Mua trứng là được cộng ngay.")).toBeInTheDocument();
  });

  it("tells only the step a climbing egg reached, until it is ready", () => {
    const eggs = [egg("a", { element: "", climbs: true, rarity: "C", need: 20, warmth: 5, incubating: true }), egg("b", { element: "", climbs: true, rarity: "B", need: 30, warmth: 22 }), egg("c", { element: "", climbs: true, rarity: "A", need: 40, warmth: 40 })];
    show({ ...companion, eggs });
    expect(screen.getByText("Chưa rõ hạng")).toBeInTheDocument();
    expect(screen.getByText("Đang ấp · 5° / 20°: nở hoặc lên hạng")).toBeInTheDocument();
    expect(screen.getByText("Từ Hiếm trở lên")).toBeInTheDocument();
    expect(screen.getByText("Đã đủ ấm, mở được rồi")).toBeInTheDocument();
    expect(screen.queryByText("Từ Sử thi trở lên")).not.toBeInTheDocument();
  });

  it("sells the Tết egg on its days only and marks the bought one", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 17, 12) });
    try {
      const { unmount } = show({ ...companion, eggs: [egg("t", { element: "", climbs: true, tet: true, rarity: "C", need: 20 })] });
      expect(screen.queryByRole("button", { name: "600 xu" })).not.toBeInTheDocument();
      expect(screen.getByText("Tết · Chưa rõ hạng")).toBeInTheDocument();
      unmount();
      vi.setSystemTime(new Date(2027, 0, 18, 0, 5));
      api.buyPetEgg.mockResolvedValue(egg("e1", { element: "", climbs: true, tet: true, rarity: "C", need: 20 }));
      show(companion);
      fireEvent.click(screen.getByRole("button", { name: "600 xu" }));
      fireEvent.click(screen.getByRole("button", { name: "Mua · 600 xu" }));
      await waitFor(() => expect(screen.getByText("Bạn nhận được trứng Tết!")).toBeInTheDocument());
      expect(api.buyPetEgg.mock.calls[0][0]).toBe("egg_tet");
    } finally {
      vi.useRealTimers();
    }
  });

  it("tells a climb once a step", () => {
    const at = (rarity: string) => [egg("climb", { element: "", climbs: true, rarity })];
    expect(newClimb("s9", at("C"))).toBeNull();
    expect(newClimb("s9", at("B"))?.id).toBe("climb");
    markClimbsSeen("s9", at("B"));
    expect(newClimb("s9", at("B"))).toBeNull();
    expect(newClimb("s9", at("A"))?.id).toBe("climb");
  });

  it("locks every sale when the three slots are full", () => {
    show({ ...companion, eggs: [egg("a"), egg("b"), egg("c")] });
    expect(screen.getByText("Ô trứng của bạn: 3 / 3")).toBeInTheDocument();
    screen.getAllByRole("button", { name: "Hết ô trứng" }).forEach((button) => expect(button).toBeDisabled());
    expect(screen.queryByRole("button", { name: "400 xu" })).not.toBeInTheDocument();
  });

  it("starts another egg and opens a full one only with a free PET place", async () => {
    api.incubatePetEgg.mockResolvedValue({ ...base, ...companion });
    const { unmount } = show({ ...companion, eggs: [egg("a"), egg("b", { warmth: 45, incubating: true })] });
    fireEvent.click(screen.getByRole("button", { name: "Ấp quả này trước" }));
    await waitFor(() => expect(api.incubatePetEgg.mock.calls[0]?.[0]).toBe("a"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Mở trứng" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Mở trứng" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Trứng nở rồi!");
    unmount();
    show({ ...companion, eggs: [egg("b", { warmth: 45 })], restingPet: { species: "soi", name: null, growth: 0, stage: 1 } });
    // Both PET places taken: the full egg says what it waits for and offers the only way to open it.
    expect(screen.queryByRole("button", { name: "Mở trứng" })).not.toBeInTheDocument();
    expect(screen.getByText("Đã đủ ấm, chờ ô nuôi trống")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thả PET đang nghỉ để mở" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cho đi cùng" })).toBeInTheDocument();
  });
});
