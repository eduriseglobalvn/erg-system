import { expect, it } from "vitest";

import { mapDirectorySchool, mapOperations } from "./mappers";

it("reads whether a listed school has a location", () => {
  expect(mapDirectorySchool({ id: "s1", name: "A", schoolType: "PRIMARY", status: "ACTIVE", version: 1, hasLocation: false } as never).hasLocation).toBe(false);
});

it("reads the school's location with its revision", () => {
  const location = { siteId: "x", lat: 10.5, lng: 106.5, radiusM: 100, revision: "r1" };
  const school = { id: "s1", name: "A", schoolType: "PRIMARY", status: "ACTIVE", version: 1, location };
  expect(mapOperations({ school, summary: {}, permissions: {}, academicYears: [], grades: [], classes: [], subjects: [] } as never).location).toEqual(location);
});

// The list swaps the selected school for its detail: the mark must survive that.
it.each([[null, false], [{ siteId: "x", lat: 10.5, lng: 106.5, radiusM: 100, revision: "r1" }, true]])("says on the detail whether there is a location", (location, has) => {
  const school = { id: "s1", name: "A", schoolType: "PRIMARY", status: "ACTIVE", version: 1, location };
  expect(mapOperations({ school, summary: {}, permissions: {}, academicYears: [], grades: [], classes: [], subjects: [] } as never).hasLocation).toBe(has);
});
