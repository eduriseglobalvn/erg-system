import { describe, expect, it } from "vitest";

import { FIRST_STEP, MAX_PHOTO_BYTES, nextStep, resizeImage } from "./resize-image";

describe("nextStep", () => {
  it("stops when the encode already fits", () => {
    expect(nextStep(FIRST_STEP, MAX_PHOTO_BYTES, MAX_PHOTO_BYTES)).toBeNull();
  });

  it("lowers quality first, then shrinks the scale", () => {
    const lower = nextStep(FIRST_STEP, MAX_PHOTO_BYTES + 1, MAX_PHOTO_BYTES);
    expect(lower).toEqual({ quality: 0.65, scale: 1 });
    const smaller = nextStep({ quality: 0.5, scale: 1 }, MAX_PHOTO_BYTES + 1, MAX_PHOTO_BYTES);
    expect(smaller).toEqual({ quality: 0.7, scale: 0.75 });
  });
});

describe("resizeImage", () => {
  it("returns a small file as is", async () => {
    const file = new File([new Uint8Array(1000)], "a.jpg", { type: "image/jpeg" });
    expect(await resizeImage(file)).toBe(file);
  });
});
