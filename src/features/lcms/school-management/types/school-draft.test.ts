import { expect, it } from "vitest";

import { emptySchoolDraft, locationToSend, toSchoolDraft } from "./school-draft";
import type { PartnerSchool } from "./school-management-types";

const school = { address: "1 Lê Lợi", location: { siteId: "x", lat: 10.5, lng: 106.5, radiusM: 150 } } as PartnerSchool;

it("sends a location that was entered, as numbers", () => {
  expect(locationToSend({ ...emptySchoolDraft, lat: "10,5", lng: "106.5" })).toEqual({ lat: 10.5, lng: 106.5, radiusM: 100 });
});

it("sends none when there is none, or when it was not changed", () => {
  expect(locationToSend(emptySchoolDraft)).toBeUndefined();
  expect(locationToSend(toSchoolDraft(school), school)).toBeUndefined();
  expect(locationToSend({ ...toSchoolDraft(school), radiusM: "200" }, school)).toEqual({ lat: 10.5, lng: 106.5, radiusM: 200 });
});
