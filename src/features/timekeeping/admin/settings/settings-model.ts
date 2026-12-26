import type { SiteCommand, SiteConfig } from "../../api/timekeeping-types";

export type SiteForm = { name: string; address: string; lat: string; lng: string; radiusM: string };
export type SiteErrors = Partial<Record<keyof SiteForm, string>>;

export const BLANK_SITE: SiteForm = { name: "", address: "", lat: "", lng: "", radiusM: "100" };
export const RADIUS_MIN = 50;
export const RADIUS_MAX = 500;

export const siteToForm = (s?: SiteConfig): SiteForm =>
  s ? { name: s.name ?? "", address: s.address ?? "", lat: String(s.lat ?? ""), lng: String(s.lng ?? ""), radiusM: String(s.radiusM ?? "") } : BLANK_SITE;

const coordinate = (text: string) => (text.trim() === "" ? Number.NaN : Number(text.trim().replace(",", ".")));

export function validateSite(f: SiteForm): SiteErrors {
  const errors: SiteErrors = {};
  const lat = coordinate(f.lat);
  const lng = coordinate(f.lng);
  const radius = Number(f.radiusM);
  if (!f.name.trim()) errors.name = "Nhập tên địa điểm";
  if (!(lat >= -90 && lat <= 90)) errors.lat = "Vĩ độ không hợp lệ";
  if (!(lng >= -180 && lng <= 180)) errors.lng = "Kinh độ không hợp lệ";
  if (f.radiusM.trim() === "" || !Number.isInteger(radius) || radius < RADIUS_MIN || radius > RADIUS_MAX) errors.radiusM = "Bán kính từ 50 đến 500 m";
  return errors;
}

export const formToSiteCommand = (f: SiteForm, schoolId: string): SiteCommand => ({
  schoolId,
  name: f.name.trim(),
  address: f.address.trim() || undefined,
  lat: coordinate(f.lat),
  lng: coordinate(f.lng),
  radiusM: Number(f.radiusM),
  active: true,
});

/** Compared instead of the raw text so "21.0" and "21" (or trailing spaces) after a save do not count as a change. */
export const siteSignature = (f: SiteForm) => JSON.stringify([f.name.trim(), f.address.trim(), coordinate(f.lat), coordinate(f.lng), Number(f.radiusM)]);

export const mapsUrl = (f: SiteForm) => `https://www.google.com/maps?q=${coordinate(f.lat)},${coordinate(f.lng)}`;
