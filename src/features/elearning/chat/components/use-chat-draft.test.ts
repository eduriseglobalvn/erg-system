import { act } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import { renderWithClient } from "@/test/fake-realtime";

import { useChatDraft } from "./use-chat-draft";

it("keeps the idempotency key only while the same draft is retried", async () => {
  const deliver = vi.fn(async (_payload: { idempotencyKey: string }) => "ok");
  const { result } = renderWithClient(() => useChatDraft("lms", deliver, () => {}), undefined);
  const send = async (times: number) => {
    act(() => result.current.submit());
    await vi.waitFor(() => expect(deliver).toHaveBeenCalledTimes(times));
    await vi.waitFor(() => expect(result.current.pending).toBe(false));
    return deliver.mock.calls[times - 1]![0].idempotencyKey;
  };

  const first = await send(1);
  deliver.mockRejectedValueOnce(new Error("lost"));
  const failed = await send(2);
  expect(failed).not.toBe(first); // a successful send starts a new message
  expect(await send(3)).toBe(failed); // retry of the same draft

  deliver.mockRejectedValueOnce(new Error("lost"));
  const beforeEdit = await send(4);
  act(() => result.current.setText("khác"));
  expect(await send(5)).not.toBe(beforeEdit);
});

it("tells a student which refusal is about their words, though the error text itself is reworded there", async () => {
  const refusal = new ApiClientError("CHAT_BANNED_WORD", "GRAPHQL_ERROR", 200);
  refusal.message = "Có lỗi xảy ra. Vui lòng thử lại.";
  const { result } = renderWithClient(() => useChatDraft("elearning", vi.fn().mockRejectedValue(refusal), () => {}), undefined);
  act(() => result.current.setText("x"));
  act(() => result.current.submit());
  await vi.waitFor(() => expect(result.current.errorText).toBe("Tin có từ không phù hợp, em sửa lại nhé."));
});
