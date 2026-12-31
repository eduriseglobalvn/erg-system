import { expect, it } from "vitest";

import { ApiClientError } from "@/lib/api-client";
import { emptySchoolDraft, isStaleSchool, locationToSend, toSchoolDraft } from "./school-draft";
import type { PartnerSchool } from "./school-management-types";

const school = { address: "1 Lê Lợi", location: { siteId: "x", lat: 10.5, lng: 106.5, radiusM: 150 } } as PartnerSchool;

it("sends a location that was entered, as numbers", () => {
  expect(locationToSend({ ...emptySchoolDraft, lat: "10,5", lng: "106.5" })).toEqual({ lat: 10.5, lng: 106.5, radiusM: 100 });
});

it("sends none when none was entered", () => {
  expect(locationToSend(emptySchoolDraft)).toBeUndefined();
});

it("gives the saved location's revision back, changed or not, so the server can tell it was moved meanwhile", () => {
  const saved = { ...school, location: { ...school.location!, revision: "r1" } };
  expect(locationToSend(toSchoolDraft(saved), saved)).toEqual({ lat: 10.5, lng: 106.5, radiusM: 150, revision: "r1" });
  expect(locationToSend({ ...toSchoolDraft(saved), radiusM: "200" }, saved)).toEqual({ lat: 10.5, lng: 106.5, radiusM: 200, revision: "r1" });
});

it.each(["CONFLICT", "STALE_WRITE", "SCHOOL_LOCATION_CHANGED"])("reads %s as changed elsewhere", (code) => {
  expect(isStaleSchool(new ApiClientError("School profile has been updated by another request.", "CONFLICT", 409, code))).toBe(true);
});
