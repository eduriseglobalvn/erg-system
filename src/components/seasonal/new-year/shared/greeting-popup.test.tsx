import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { GreetingPopup } from "./greeting-popup";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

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

it("stays until answered without a countdown, and reports the close once it is gone", async () => {
  vi.useFakeTimers();
  const onClose = vi.fn();
  render(
    <GreetingPopup autoClose={false} onClose={onClose} onShown={vi.fn()}>
      {() => <button className="tet-close" type="button">Không</button>}
    </GreetingPopup>,
  );
  await act(() => vi.advanceTimersByTimeAsync(700));
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(screen.getByRole("dialog")).toBeTruthy();
  act(() => screen.getByRole("button", { name: "Không" }).click());
  expect(onClose).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(onClose).toHaveBeenCalledOnce();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("never opens once it is no longer wanted", async () => {
  vi.useFakeTimers();
  const onShown = vi.fn();
  render(<GreetingPopup onShown={onShown} stillWanted={() => false}>{({ close }) => close}</GreetingPopup>);
  await act(() => vi.advanceTimersByTimeAsync(700));
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onShown).not.toHaveBeenCalled();
});

it("sends Shift+Tab from outside the card to its last button", async () => {
  vi.useFakeTimers();
  render(
    <GreetingPopup autoClose={false} onShown={vi.fn()}>
      {() => ["Một", "Hai", "Ba"].map((name) => <button className="tet-close" key={name} type="button">{name}</button>)}
    </GreetingPopup>,
  );
  await act(() => vi.advanceTimersByTimeAsync(700));
  await act(() => vi.advanceTimersByTimeAsync(700));
  (document.activeElement as HTMLElement).blur();
  fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
  expect(document.activeElement?.textContent).toBe("Ba");
});
