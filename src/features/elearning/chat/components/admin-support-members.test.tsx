import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { loadSupportMembers, setSupportMember } from "../api/chat-api";
import { AdminSupportMembers } from "./admin-support-members";

vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadSupportMembers: vi.fn(), setSupportMember: vi.fn() }));

const show = () => render(<QueryClientProvider client={new QueryClient()}><AdminSupportMembers /></QueryClientProvider>);
const toggle = (name: string) => screen.findByRole("switch", { name: `Hiện trong IT hỗ trợ: ${name}` });

beforeEach(() => { vi.clearAllMocks(); vi.mocked(setSupportMember).mockResolvedValue(true); });
afterEach(cleanup);

it("takes one person off the list and reloads it; the last one stays", async () => {
  vi.mocked(loadSupportMembers)
    .mockResolvedValueOnce([{ userId: "u1", displayName: "Anh IT", listed: true }, { userId: "u2", displayName: "Chị Hai", listed: true }])
    .mockResolvedValue([{ userId: "u1", displayName: "Anh IT", listed: true }, { userId: "u2", displayName: "Chị Hai", listed: false }]);
  show();
  fireEvent.click(await toggle("Chị Hai"));
  await waitFor(() => expect(setSupportMember).toHaveBeenCalledWith("lcms", "u2", false));
  await waitFor(async () => expect(await toggle("Chị Hai")).not.toBeChecked());
  expect(await toggle("Chị Hai")).toBeEnabled();
  expect(await toggle("Anh IT")).toBeDisabled();
});
