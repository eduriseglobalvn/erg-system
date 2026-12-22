import { expect, it } from "vitest";

const sources = import.meta.glob<string>(
  ["/src/components/seasonal/*.tsx", "/src/features/elearning/student-dashboard/components/*.tsx", "/src/platform/auth/components/*.tsx"],
  { eager: true, import: "default", query: "?raw" },
);

// With `precedence` React holds the whole page until the stylesheet answers: a stalled Google Fonts kept sign-in blank for a minute.
it("never makes a page wait for the hand-lettered font", () => {
  const links = Object.entries(sources).flatMap(([file, code]) => (code.match(/<link [^>]*scriptHref[^>]*>/g) ?? []).map((link) => ({ file, link })));
  expect(links.length).toBeGreaterThan(0);
  expect(links.filter(({ link }) => link.includes("precedence"))).toEqual([]);
});
