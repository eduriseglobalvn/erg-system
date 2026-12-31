import type { LocationErrors, LocationForm } from "@/features/timekeeping/site/location-model";
import { BLANK_LOCATION, coordinate } from "@/features/timekeeping/site/location-model";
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

const point = (f: LocationForm) => ({ lat: coordinate(f.lat), lng: coordinate(f.lng), radiusM: Number(f.radiusM) });

/**
 * The `location` to send: nothing when it was not entered or not changed, so saving a phone number never
 * writes over a point that was moved in the punch settings meanwhile.
 */
export function locationToSend(draft: SchoolDraft, school?: PartnerSchool) {
  const next = point(draft);
  if (!Number.isFinite(next.lat) || !Number.isFinite(next.lng)) return undefined;
  const saved = school?.location;
  return saved && saved.lat === next.lat && saved.lng === next.lng && saved.radiusM === next.radiusM ? undefined : next;
}

const SERVER_CODES: Record<string, LocationErrors> = {
  ADDRESS_REQUIRED: { address: "Nhập địa chỉ" },
  ADDRESS_TOO_LONG: { address: "Địa chỉ quá 500 ký tự" },
  LOCATION_SWAPPED: { lat: "Có thể bạn nhập ngược vĩ độ và kinh độ." },
  INVALID_LOCATION: { lat: "Vĩ độ chưa đúng", lng: "Kinh độ chưa đúng" },
  INVALID_RADIUS: { radiusM: "Bán kính từ 50 đến 500 m" },
};

/** The server names a code, not a field: this puts its refusal at the field it is about. */
export function serverLocationErrors(error: unknown): LocationErrors {
  if (!(error instanceof ApiClientError)) return {};
  return SERVER_CODES[typeof error.details === "string" ? error.details : error.code] ?? {};
}

/** 409 other than a taken name: someone saved this school meanwhile, here or in the punch settings. */
export const isStaleSchool = (error: unknown) =>
  error instanceof ApiClientError && error.status === 409 && ["CONFLICT", "STALE_WRITE"].includes(typeof error.details === "string" ? error.details : error.code);
