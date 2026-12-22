import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import type { StudentWallet, WalletEvent } from "@/features/elearning/student-pet/api/student-wallet-api";
import { WalletHistoryDialog } from "./pet-shop-dialogs";

const load = vi.hoisted(() => vi.fn());
vi.mock("@/features/elearning/student-pet/api/student-wallet-api", () => ({ loadMyWalletHistory: load, studentWalletKeys: { history: (id: string) => ["wallet", id, "history"] } }));

const row = (id: string, kind: string, coinsDelta: number): WalletEvent => ({ id, kind, assignmentTitle: "Chủ đề " + id, item: null, coinsDelta, gemsDelta: 0, at: "2026-12-11T08:50:00Z" });
const wallet: StudentWallet = { coins: 10, gems: 0, earnedToday: 0, dailyCap: 100, owned: [], worn: [], recent: [row("1", "EARN", 7)] };
const show = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <WalletHistoryDialog open accountId="a" wallet={wallet} onClose={() => {}} />
  </QueryClientProvider>,
);

beforeEach(() => { load.mockReset(); });

it("lists the whole history and names the refunds", async () => {
  load.mockResolvedValue([row("1", "EARN", 7), row("2", "RUSHFIX", 15), row("3", "PRACFIX", 20)]);
  show();
  expect(await screen.findByText("11/12 · Chủ đề 2 · bù xu nộp vội")).toBeVisible();
  expect(screen.getByText("11/12 · Chủ đề 3 · bù xu Tự ôn")).toBeVisible();
});

it("keeps the newest rows and says so when the history fails to load", async () => {
  load.mockRejectedValue(new Error("down"));
  show();
  expect(await screen.findByText(/Chưa tải được toàn bộ lịch sử/)).toBeVisible();
  expect(screen.getByText("11/12 · Chủ đề 1")).toBeVisible();
});
