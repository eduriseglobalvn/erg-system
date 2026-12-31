import type { SiteCommand, SiteConfig } from "../../api/timekeeping-types";
import { BLANK_LOCATION, coordinate, validateLocation, type LocationForm } from "../../site/location-model";

export type SiteForm = LocationForm & { name: string };
export type SiteErrors = Partial<Record<keyof SiteForm, string>>;

export const BLANK_SITE: SiteForm = { name: "", ...BLANK_LOCATION };

export const siteToForm = (s?: SiteConfig): SiteForm =>
  s ? { name: s.name ?? "", address: s.address ?? "", lat: String(s.lat ?? ""), lng: String(s.lng ?? ""), radiusM: String(s.radiusM ?? "") } : BLANK_SITE;

export function validateSite(f: SiteForm): SiteErrors {
  const errors: SiteErrors = validateLocation(f);
  if (!f.name.trim()) errors.name = "Nhập tên địa điểm";
  return errors;
}

export const formToSiteCommand = (f: SiteForm, schoolId: string): SiteCommand => ({
  schoolId,
  name: f.name.trim(),
  address: f.address.trim(),
  lat: coordinate(f.lat),
  lng: coordinate(f.lng),
  radiusM: Number(f.radiusM),
  active: true,
});

/** Compared instead of the raw text so "21.0" and "21" (or trailing spaces) after a save do not count as a change. */
export const siteSignature = (f: SiteForm) => JSON.stringify([f.name.trim(), f.address.trim(), coordinate(f.lat), coordinate(f.lng), Number(f.radiusM)]);
