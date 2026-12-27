import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useTeachingSearch } from "./use-teaching-search";

const router = vi.hoisted(() => ({ search: {} as object, navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useSearch: () => router.search, useNavigate: () => router.navigate }));

const read = (search: object) => {
  router.search = search;
  return renderHook(() => useTeachingSearch()).result.current;
};

describe("useTeachingSearch teacherType", () => {
  it.each([["REGULAR", "REGULAR"], ["VISITING", "VISITING"], ["nonsense", undefined], [undefined, undefined]])("reads %s as %s", (raw, expected) => {
    expect(read({ teacherType: raw }).search.teacherType).toBe(expected);
  });

  it("keeps it in the URL", () => {
    read({ teacherType: "VISITING" }).update({ month: "2026-06" });
    expect(router.navigate).toHaveBeenCalledWith(expect.objectContaining({ href: expect.stringContaining("teacherType=VISITING") }));
  });
});
