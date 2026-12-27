import { afterEach, expect, it, vi } from "vitest";

import { saveBlob } from "./save-blob";

afterEach(() => vi.useRealTimers());

it("clicks a download link and releases the URL only later, so the browser keeps the download", () => {
  vi.useFakeTimers();
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  saveBlob(new Blob(["a"]), "a.xlsx");
  expect(click).toHaveBeenCalledOnce();
  expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1_000);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:x");
});
