import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const loadMyPet = vi.fn();
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({
  loadMyPet: () => loadMyPet(),
  studentPetKeys: { mine: (id: string) => ["pet", id] },
}));
vi.mock("@/features/elearning/student-pet/api/student-wallet-api", () => ({
  loadMyWallet: async () => ({ coins: 42 }),
  studentWalletKeys: { mine: (id: string) => ["wallet", id] },
}));

import { useMyPetShop } from "./use-my-pet-shop";

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}

describe("useMyPetShop", () => {
  it("gives the PET and xu while PET is on", async () => {
    loadMyPet.mockResolvedValue({ paused: false, species: "cat" });
    const onGone = vi.fn();
    const { result } = renderHook(() => useMyPetShop("s1", true, onGone), { wrapper });
    await waitFor(() => expect(result.current.coins).toBe(42));
    expect(result.current.pet).toBeDefined();
    expect(onGone).not.toHaveBeenCalled();
  });

  it("hides the shop and leaves the shop page when admin paused PET", async () => {
    loadMyPet.mockResolvedValue({ paused: true, species: "cat" });
    const onGone = vi.fn();
    const { result } = renderHook(() => useMyPetShop("s1", true, onGone), { wrapper });
    await waitFor(() => expect(onGone).toHaveBeenCalled());
    expect(result.current.pet).toBeUndefined();
    expect(result.current.coins).toBeUndefined();
  });

  it("leaves the shop page when PET is off (query fails)", async () => {
    loadMyPet.mockRejectedValue(new Error("PET off"));
    const onGone = vi.fn();
    renderHook(() => useMyPetShop("s1", true, onGone), { wrapper });
    await waitFor(() => expect(onGone).toHaveBeenCalled());
  });
});
