import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { CampaignComposeScreen } from "./campaign-compose-screen";

let search: Record<string, unknown> = {};
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => search }));
vi.mock("../api/campaign-query", () => ({
  useCampaign: (id?: string) => ({ data: id ? { status: "DRAFT", title: "Bản nháp cũ", body: "Nội dung cũ" } : undefined, error: null }),
}));
vi.mock("./campaign-compose-form", () => ({
  CampaignComposeForm: ({ initial }: { initial?: { title?: string; audience?: unknown } }) => (
    <p data-testid="form">{JSON.stringify(initial ?? null)}</p>
  ),
}));

afterEach(() => {
  vi.useRealTimers();
  search = {};
});

const initial = (campaignId?: string) => {
  render(<CampaignComposeScreen campaignId={campaignId} portalKind="admin" />);
  return JSON.parse(screen.getByTestId("form").textContent!);
};

it("prefills title and body, and no recipients, for the New Year greeting", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 30) });
  search = { greeting: "new-year" };
  const draft = initial();
  expect(Object.keys(draft)).toEqual(["title", "body"]);
  expect(draft.title).toBe("Chúc mừng năm mới 2027");
  expect(draft.title.length).toBeLessThanOrEqual(120);
});

it("opens the empty form for an unknown greeting, never reading text from the URL", () => {
  search = { greeting: "xin chao", title: "x", body: "y" };
  expect(initial()).toBeNull();
});

it("ignores the greeting while editing an existing campaign", () => {
  search = { greeting: "new-year" };
  expect(initial("c1").title).toBe("Bản nháp cũ");
});
