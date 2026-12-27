import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { useScrollToNewest } from "./use-scroll-to-newest";

function List({ id }: { id: string }) {
  return <div data-testid="list" ref={useScrollToNewest(id)}><img alt="ảnh" /></div>;
}

/** jsdom has no layout: a 300 px window on a list of the given height, clamped like a browser. */
function layout(list: HTMLElement) {
  let height = 1000;
  let top = 0;
  Object.defineProperties(list, {
    clientHeight: { get: () => 300 },
    scrollHeight: { get: () => height },
    scrollTop: { get: () => top, set: (value: number) => { top = Math.max(0, Math.min(value, height - 300)); } },
  });
  return { grow: (by: number) => { height += by; } };
}

function open() {
  const view = render(<List id="m0" />);
  const list = screen.getByTestId("list");
  const box = layout(list);
  view.rerender(<List id="m1" />);
  expect(list.scrollTop).toBe(700);
  const loadPicture = () => { box.grow(240); fireEvent.load(screen.getByAltText("ảnh")); };
  return { ...view, list, loadPicture };
}

test("stays on the newest message while pictures load, also when the scroll event comes late", () => {
  const { list, loadPicture } = open();
  loadPicture();
  expect(list.scrollTop).toBe(940);
  fireEvent.scroll(list);
  loadPicture();
  expect(list.scrollTop).toBe(1180);
});

test("a picture does not pull back a reader who scrolled up, until a new message arrives", () => {
  const { list, loadPicture, rerender } = open();
  list.scrollTop = 200;
  fireEvent.scroll(list);
  loadPicture();
  expect(list.scrollTop).toBe(200);
  rerender(<List id="m2" />);
  expect(list.scrollTop).toBe(940);
});
