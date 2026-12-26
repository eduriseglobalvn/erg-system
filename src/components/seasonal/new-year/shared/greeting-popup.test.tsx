import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { GreetingPopup } from "./greeting-popup";

afterEach(() => vi.useRealTimers());

it("waits while someone is typing and leaves the focus in the field", async () => {
  vi.useFakeTimers();
  const onShown = vi.fn();
  const field = document.body.appendChild(document.createElement("textarea"));
  field.focus();
  render(<GreetingPopup onShown={onShown}>{({ close }) => close}</GreetingPopup>);
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(field);
  field.blur();
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(onShown).toHaveBeenCalledOnce();
  field.remove();
});
