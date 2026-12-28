import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, render, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { timekeepingKeys } from "@/features/timekeeping/api/timekeeping-query";
import { PushFloatingHost } from "./push-floating-host";
import { PUSH_MESSAGE_TYPE } from "./push-floating-model";

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { dismiss: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }) }));

async function setup() {
  const serviceWorker = new EventTarget();
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: serviceWorker });
  const fetchToday = vi.fn(async () => ({}));
  function Today() {
    useQuery({ queryKey: timekeepingKeys.today, queryFn: fetchToday, staleTime: Number.POSITIVE_INFINITY });
    return null;
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PushFloatingHost />
      <Today />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(fetchToday).toHaveBeenCalledTimes(1));
  const push = (eventType?: string) =>
    act(async () => {
      serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: PUSH_MESSAGE_TYPE, payload: { title: "Tin", eventType } } }));
    });
  return { fetchToday, push };
}

test.each(["TIMEKEEPING_PUNCH_OUT_REMINDER", undefined])("a push of type %s asks for today at once", async (eventType) => {
  const { fetchToday, push } = await setup();
  await push(eventType);
  await waitFor(() => expect(fetchToday).toHaveBeenCalledTimes(2));
});

test("a push about something else does not", async () => {
  const { fetchToday, push } = await setup();
  await push("ASSIGNMENT_PUBLISHED");
  expect(fetchToday).toHaveBeenCalledTimes(1);
});
