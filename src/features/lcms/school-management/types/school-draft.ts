import type { LocationErrors, LocationForm } from "@/features/timekeeping/site/location-model";
import { BLANK_LOCATION, coordinate, locationSignature, RADIUS_ERROR, SWAPPED, validateLocation } from "@/features/timekeeping/site/location-model";
import { ApiClientError } from "@/lib/api-client";
import type { PartnerSchool, SchoolDraft } from "./school-management-types";

export const emptySchoolDraft: SchoolDraft = { ...BLANK_LOCATION, name: "", district: "", principal: "", contactPhone: "", contactEmail: "", academicYear: "2026–2027", schoolType: "primary", status: "active" };

export function toSchoolDraft(school: PartnerSchool): SchoolDraft {
  const { location } = school;
  return {
    name: school.name, address: school.address, district: school.district, principal: school.principal, contactPhone: school.contactPhone,
    contactEmail: school.contactEmail, academicYear: school.academicYear, schoolType: school.schoolType, status: school.status,
    lat: location ? String(location.lat) : "", lng: location ? String(location.lng) : "", radiusM: location ? String(location.radiusM) : BLANK_LOCATION.radiusM,
  };
}

export function draftSignature({ name, address, lat, lng, radiusM, ...rest }: SchoolDraft) {
  return JSON.stringify([name.trim(), locationSignature({ address, lat, lng, radiusM }), rest]);
}

export const isDraftIncomplete = (draft: SchoolDraft) => draft.name.trim() === "" || Object.keys(validateLocation(draft)).length > 0;

const point = (f: LocationForm) => ({ lat: coordinate(f.lat), lng: coordinate(f.lng), radiusM: Number(f.radiusM) });

/** The `location` to send, with the revision it was read at; nothing when none was entered. */
export function locationToSend(draft: SchoolDraft, school?: PartnerSchool) {
  const next = point(draft);
  if (!Number.isFinite(next.lat) || !Number.isFinite(next.lng)) return undefined;
  const revision = school?.location?.revision;
  return revision ? { ...next, revision } : next;
}

/** The server puts its own code in `details`; otherwise the general one says what happened. */
const errorCode = (error: ApiClientError) => (typeof error.details === "string" ? error.details : error.code);

export const NAME_TAKEN = "SCHOOL_NAME_TAKEN";
export const isNameTaken = (error: unknown) => error instanceof ApiClientError && error.code === NAME_TAKEN;

const SERVER_CODES: Record<string, LocationErrors> = {
  ADDRESS_REQUIRED: { address: "Nhập địa chỉ" },
  ADDRESS_TOO_LONG: { address: "Địa chỉ quá 500 ký tự" },
  LOCATION_SWAPPED: { lat: SWAPPED },
  INVALID_LOCATION: { lat: "Vĩ độ chưa đúng", lng: "Kinh độ chưa đúng" },
  INVALID_RADIUS: { radiusM: RADIUS_ERROR },
};

/** The server names a code, not a field: this puts its refusal at the field it is about. */
export function serverLocationErrors(error: unknown): LocationErrors {
  return error instanceof ApiClientError ? SERVER_CODES[errorCode(error)] ?? {} : {};
}

/** A version or revision conflict: someone saved this school meanwhile, here or in the punch settings. */
export const isStaleSchool = (error: unknown) => {
  if (!(error instanceof ApiClientError) || error.status !== 409) return false;
  const code = errorCode(error);
  // CONFLICT is also the code of the server's own rules (school type, academic year): there only the sentence tells.
  return code === "STALE_WRITE" || code === "SCHOOL_LOCATION_CHANGED" || (code === "CONFLICT" && error.message === "School profile has been updated by another request.");
};
