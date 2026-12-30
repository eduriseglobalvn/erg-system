import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { eventEffect, RankSeasonSettings } from "./rank-season-settings";

const api = vi.hoisted(() => ({ load: vi.fn(), saveEvent: vi.fn(), saveReset: vi.fn() }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({
  ...(await original<object>()),
  loadRankSettings: api.load,
  saveRankEvent: api.saveEvent,
  saveRankReset: api.saveReset,
}));

beforeEach(() => {
  api.load.mockResolvedValue({
    resets: [{ startsOn: "2027-01-15", name: "HK2", announcement: "Chuẩn bị đấu xếp hạng" }],
    events: [{ id: "e1", title: "Tuần lễ chăm chỉ", note: null, startsAt: "2026-12-20T00:00:00+07:00", endsAt: "2026-12-27T00:00:00+07:00", multiplier: 1.5, kind: "XP", species: null }],
  });
  api.saveEvent.mockResolvedValue({});
});

describe("RankSeasonSettings (BUG-100)", () => {
  it("lists resets and events, and saves an event in Vietnam time", async () => {
    renderWithQuery(<RankSeasonSettings portal="lcms" />);
    expect(await screen.findByText("15/01/2027 · HK2")).toBeTruthy();
    expect(screen.getByText("Tuần lễ chăm chỉ · Nhân XP xếp hạng · ×1,5")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Tên sự kiện"), { target: { value: "Thi đua cuối kỳ" } });
    // The pickers show dd/MM/yyyy HH:mm; their hidden input takes the whole value at once.
    fireEvent.change(document.querySelector("input[name=startsAt]") as HTMLInputElement, { target: { value: "01/01/2027 08:00" } });
    fireEvent.change(document.querySelector("input[name=endsAt]") as HTMLInputElement, { target: { value: "08/01/2027 08:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu sự kiện" }));
    await waitFor(() => expect(api.saveEvent).toHaveBeenCalledWith("lcms", {
      title: "Thi đua cuối kỳ", note: null, startsAt: "2027-01-01T08:00:00+07:00", endsAt: "2027-01-08T08:00:00+07:00", multiplier: 1.5, kind: "XP", species: null,
    }));
  });

  it("saves a one-species egg event only once the species is chosen", async () => {
    renderWithQuery(<RankSeasonSettings portal="lcms" />);
    fireEvent.change(await screen.findByLabelText("Tên sự kiện"), { target: { value: "Tuần lễ Cửu Vĩ" } });
    fireEvent.change(document.querySelector("input[name=startsAt]") as HTMLInputElement, { target: { value: "01/01/2027 08:00" } });
    fireEvent.change(document.querySelector("input[name=endsAt]") as HTMLInputElement, { target: { value: "08/01/2027 08:00" } });
    fireEvent.change(document.querySelector("input[name=kind]") as HTMLInputElement, { target: { value: "EGG_SPECIES" } });
    const save = screen.getByRole("button", { name: "Lưu sự kiện" });
    expect(save).toBeDisabled();
    fireEvent.change(document.querySelector("input[name=species]") as HTMLInputElement, { target: { value: "cuuvi" } });
    fireEvent.click(save);
    await waitFor(() => expect(api.saveEvent).toHaveBeenCalledWith("lcms", expect.objectContaining({ kind: "EGG_SPECIES", species: "cuuvi" })));
  });

  it("shows the real rate of a factor and refuses one over 3", async () => {
    expect(eventEffect("EGG_LEGEND", 3, "")).toBe("Trứng ngẫu nhiên: Huyền thoại 2% → 6%, Thường 60% → 56%. Hiếm 28% và Sử thi 10% giữ nguyên.");
    expect(eventEffect("EGG_SPECIES", 3, "meo")).toBe("Trong trứng cùng độ hiếm: Mèo mướp 12,5% → 30%.");
    expect(eventEffect("EGG_SPECIES", 2, "cuuvi")).toContain("12,5% → 22,2%");
    expect(eventEffect("EGG_SPEED", 1.4, "")).toContain("chưa có tác dụng");
    expect(eventEffect("EGG_SPEED", 1.5, "")).toContain("2° thay vì 1°");
    renderWithQuery(<RankSeasonSettings portal="lcms" />);
    fireEvent.change(await screen.findByLabelText("Hệ số XP"), { target: { value: "4" } });
    expect(screen.getByText("Hệ số phải từ 1 đến 3.")).toBeTruthy();
  });
});
